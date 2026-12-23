import {
  and,
  asc,
  count as countFn,
  desc,
  eq,
  ilike,
  inArray,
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
  type CounterVisibilityMode,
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
import { escapeLikePattern } from "$lib/server/crypto";
import { hasPermission } from "$lib/server/permissions";
import { getUserTeamRole } from "$lib/server/team-authorize";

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

/** Add whether the user may count to counters owned by one team. */
export async function withCountPermission<
  T extends { id: string; visibilityMode: CounterVisibilityMode },
>(
  userId: string,
  teamId: string,
  items: T[],
): Promise<(T & { canCount: boolean })[]> {
  if (items.length === 0) return [];

  // Membership, not the acting role: managing any team does not include counting
  const [teamRole, directRoles, saved, canEditAny] = await Promise.all([
    getUserTeamRole(userId, teamId),
    db
      .select({ id: counterMembers.counterId, role: counterMembers.role })
      .from(counterMembers)
      .innerJoin(counters, eq(counters.id, counterMembers.counterId))
      .where(
        and(
          eq(counterMembers.userId, userId),
          // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
          eq(counters.teamId, teamId as any),
        ),
      ),
    db
      .select({ id: counterFollowers.counterId })
      .from(counterFollowers)
      .where(eq(counterFollowers.userId, userId)),
    hasPermission(userId, "counter:edit_any"),
  ]);
  const directRoleById = new Map(directRoles.map((row) => [row.id, row.role]));
  const savedIds = new Set(saved.map((row) => row.id));

  return items.map((item) => ({
    ...item,
    canCount: canCountFromCollection({
      visibilityMode: item.visibilityMode,
      isOwned: false,
      role: maxCounterRole(
        directRoleById.get(item.id) ?? null,
        teamRole ? mapTeamRoleToCounterRole(teamRole) : null,
      ),
      isSaved: savedIds.has(item.id),
      canEditAny,
    }),
  }));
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

export type MovableItem = {
  id: string;
  title: string;
  description: string | null;
  isPrivate: boolean;
  /** A counter's value, or how many counters a dashboard has. */
  count: number;
  /** The user's own counters on a dashboard, which can move along. */
  counters: { id: string; title: string }[];
};

/** Personally owned resources the user can move into a team, latest update first. */
export async function listMovableResources(
  userId: string,
  type: "counters" | "dashboards",
  query: string,
  limit: number,
): Promise<{ items: MovableItem[]; total: number }> {
  const table = type === "counters" ? counters : dashboards;
  const pattern = `%${escapeLikePattern(query)}%`;
  const where = and(
    eq(table.ownerId, userId),
    isNull(table.teamId),
    query ? ilike(table.title, pattern) : undefined,
  );
  const count =
    type === "counters"
      ? sql<number>`${counters.count}`
      : sql<number>`(
          select count(distinct ${dashboardItems.counterId})
          from ${dashboardItems}
          where ${dashboardItems.dashboardId} = ${dashboards}."id"
        )`;

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: table.id,
        title: table.title,
        description: table.description,
        visibilityMode: table.visibilityMode,
        count: count.mapWith(Number),
      })
      .from(table)
      .where(where)
      .orderBy(desc(table.updatedAt), asc(table.id))
      .limit(limit),
    db.select({ total: countFn() }).from(table).where(where),
  ]);

  const onDashboards =
    type === "dashboards" && rows.length > 0
      ? await db
          .selectDistinct({
            dashboardId: dashboardItems.dashboardId,
            id: counters.id,
            title: counters.title,
          })
          .from(dashboardItems)
          .innerJoin(counters, eq(counters.id, dashboardItems.counterId))
          .where(
            and(
              inArray(
                dashboardItems.dashboardId,
                rows.map((row) => row.id),
              ),
              eq(counters.ownerId, userId),
              isNull(counters.teamId),
            ),
          )
          .orderBy(asc(counters.title))
      : [];

  return {
    items: rows.map(({ visibilityMode, ...row }) => ({
      ...row,
      isPrivate: visibilityMode === "private",
      counters: onDashboards
        .filter((counter) => counter.dashboardId === row.id)
        .map(({ id, title }) => ({ id, title })),
    })),
    total: Number(total),
  };
}
