import {
  and,
  asc,
  count as countFn,
  desc,
  eq,
  isNotNull,
  isNull,
  or,
  type SQL,
  sql,
} from "drizzle-orm";
import {
  type CollectionCounter,
  type CollectionDashboard,
  type CollectionFilter,
  canCountFromCollection,
  collectionLabel,
} from "$lib/collection";
import { db } from "$lib/db";
import {
  counterFollowers,
  counterMembers,
  counters,
  dashboardFollowers,
  dashboardItems,
  dashboardMembers,
  dashboards,
  teamMembers,
  teams,
  users,
} from "$lib/db/schema";
import { mapTeamRoleToCounterRole, maxCounterRole } from "$lib/roles";
import { hasPermission } from "$lib/server/permissions";

export const COLLECTION_PAGE_SIZE = 16;

export type CollectionPage<T> = {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
};

type AccessConditions = {
  owned: SQL | undefined;
  direct: SQL;
  team: SQL;
  saved: SQL;
};

function filterCondition(
  filter: CollectionFilter,
  { owned, direct, team, saved }: AccessConditions,
  teamIdMatches: (teamId: string) => SQL,
): SQL | undefined {
  switch (filter) {
    case "all":
      return or(owned, direct, team, saved);
    case "owned":
      return owned;
    case "shared":
      return and(direct, sql`not coalesce(${owned}, false)`);
    case "saved":
      return saved;
    default:
      // The membership join limits this to the user's own teams
      return and(team, teamIdMatches(filter));
  }
}

function paginate(total: number, requestedPage: number) {
  const totalPages = Math.max(1, Math.ceil(total / COLLECTION_PAGE_SIZE));
  const page = Math.min(Math.max(1, requestedPage), totalPages);
  return { page, totalPages, offset: (page - 1) * COLLECTION_PAGE_SIZE };
}

// Unique indexes on every (resource, user) and (team, user) pair keep these joins at one row per resource.
function counterJoins(userId: string) {
  return {
    direct: and(
      eq(counterMembers.counterId, counters.id),
      eq(counterMembers.userId, userId),
    ),
    team: and(
      eq(teamMembers.teamId, counters.teamId),
      eq(teamMembers.userId, userId),
    ),
    saved: and(
      eq(counterFollowers.counterId, counters.id),
      eq(counterFollowers.userId, userId),
    ),
  };
}

function counterCondition(userId: string, filter: CollectionFilter) {
  return filterCondition(
    filter,
    {
      owned: and(eq(counters.ownerId, userId), isNull(counters.teamId)),
      direct: isNotNull(counterMembers.userId),
      team: isNotNull(teamMembers.userId),
      saved: isNotNull(counterFollowers.userId),
    },
    // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
    (teamId) => eq(counters.teamId, teamId as any),
  );
}

export async function countCollectionCounters(
  userId: string,
  filter: CollectionFilter = "all",
): Promise<number> {
  const joins = counterJoins(userId);
  const [row] = await db
    .select({ total: countFn() })
    .from(counters)
    .leftJoin(counterMembers, joins.direct)
    .leftJoin(teamMembers, joins.team)
    .leftJoin(counterFollowers, joins.saved)
    .where(counterCondition(userId, filter));
  return Number(row?.total ?? 0);
}

/** Counters the user owns, can access directly or through a team, or saved; latest update first. */
export async function listCollectionCounters(
  userId: string,
  filter: CollectionFilter,
  requestedPage: number,
): Promise<CollectionPage<CollectionCounter>> {
  const joins = counterJoins(userId);
  const total = await countCollectionCounters(userId, filter);
  const { page, totalPages, offset } = paginate(total, requestedPage);

  const [rows, canEditAny] = await Promise.all([
    db
      .select({
        id: counters.id,
        title: counters.title,
        count: counters.count,
        visibilityMode: counters.visibilityMode,
        counterMode: counters.counterMode,
        ownerId: counters.ownerId,
        teamId: counters.teamId,
        teamName: teams.name,
        ownerUsername: users.username,
        directRole: counterMembers.role,
        teamRole: teamMembers.role,
        savedBy: counterFollowers.userId,
      })
      .from(counters)
      .leftJoin(counterMembers, joins.direct)
      .leftJoin(teamMembers, joins.team)
      .leftJoin(counterFollowers, joins.saved)
      .leftJoin(teams, eq(teams.id, counters.teamId))
      .leftJoin(users, eq(users.id, counters.ownerId))
      .where(counterCondition(userId, filter))
      .orderBy(desc(counters.updatedAt), asc(counters.id))
      .limit(COLLECTION_PAGE_SIZE)
      .offset(offset),
    hasPermission(userId, "counter:edit_any"),
  ]);

  const items = rows.map((row): CollectionCounter => {
    const isOwned = row.teamId === null && row.ownerId === userId;
    const role = maxCounterRole(
      row.directRole,
      row.teamRole ? mapTeamRoleToCounterRole(row.teamRole) : null,
    );
    return {
      id: row.id,
      title: row.title,
      count: row.count,
      visibilityMode: row.visibilityMode,
      counterMode: row.counterMode,
      label: collectionLabel({
        isOwned,
        hasRole: role !== null,
        teamName: row.teamName,
        ownerUsername: row.ownerUsername,
      }),
      canCount: canCountFromCollection({
        visibilityMode: row.visibilityMode,
        isOwned,
        role,
        isSaved: row.savedBy !== null,
        canEditAny,
      }),
    };
  });

  return { items, total, page, totalPages };
}

function dashboardJoins(userId: string) {
  return {
    direct: and(
      eq(dashboardMembers.dashboardId, dashboards.id),
      eq(dashboardMembers.userId, userId),
    ),
    team: and(
      eq(teamMembers.teamId, dashboards.teamId),
      eq(teamMembers.userId, userId),
    ),
    saved: and(
      eq(dashboardFollowers.dashboardId, dashboards.id),
      eq(dashboardFollowers.userId, userId),
    ),
  };
}

function dashboardCondition(userId: string, filter: CollectionFilter) {
  return filterCondition(
    filter,
    {
      owned: and(eq(dashboards.ownerId, userId), isNull(dashboards.teamId)),
      direct: isNotNull(dashboardMembers.userId),
      team: isNotNull(teamMembers.userId),
      saved: isNotNull(dashboardFollowers.userId),
    },
    // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
    (teamId) => eq(dashboards.teamId, teamId as any),
  );
}

export async function countCollectionDashboards(
  userId: string,
  filter: CollectionFilter = "all",
): Promise<number> {
  const joins = dashboardJoins(userId);
  const [row] = await db
    .select({ total: countFn() })
    .from(dashboards)
    .leftJoin(dashboardMembers, joins.direct)
    .leftJoin(teamMembers, joins.team)
    .leftJoin(dashboardFollowers, joins.saved)
    .where(dashboardCondition(userId, filter));
  return Number(row?.total ?? 0);
}

/** Dashboard counterpart of `listCollectionCounters`. */
export async function listCollectionDashboards(
  userId: string,
  filter: CollectionFilter,
  requestedPage: number,
): Promise<CollectionPage<CollectionDashboard>> {
  const joins = dashboardJoins(userId);
  const total = await countCollectionDashboards(userId, filter);
  const { page, totalPages, offset } = paginate(total, requestedPage);

  const rows = await db
    .select({
      id: dashboards.id,
      title: dashboards.title,
      visibilityMode: dashboards.visibilityMode,
      ownerId: dashboards.ownerId,
      teamId: dashboards.teamId,
      teamName: teams.name,
      ownerUsername: users.username,
      directRole: dashboardMembers.role,
      teamRole: teamMembers.role,
      counterCount: sql<number>`(
        select count(distinct ${dashboardItems.counterId})
        from ${dashboardItems}
        where ${dashboardItems.dashboardId} = ${dashboards}."id"
      )`.mapWith(Number),
    })
    .from(dashboards)
    .leftJoin(dashboardMembers, joins.direct)
    .leftJoin(teamMembers, joins.team)
    .leftJoin(dashboardFollowers, joins.saved)
    .leftJoin(teams, eq(teams.id, dashboards.teamId))
    .leftJoin(users, eq(users.id, dashboards.ownerId))
    .where(dashboardCondition(userId, filter))
    .orderBy(desc(dashboards.updatedAt), asc(dashboards.id))
    .limit(COLLECTION_PAGE_SIZE)
    .offset(offset);

  const items = rows.map(
    (row): CollectionDashboard => ({
      id: row.id,
      title: row.title,
      counterCount: row.counterCount,
      visibilityMode: row.visibilityMode,
      label: collectionLabel({
        isOwned: row.teamId === null && row.ownerId === userId,
        hasRole: row.directRole !== null || row.teamRole !== null,
        teamName: row.teamName,
        ownerUsername: row.ownerUsername,
      }),
    }),
  );

  return { items, total, page, totalPages };
}
