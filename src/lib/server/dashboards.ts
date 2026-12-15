import {
  type AnyColumn,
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
  sql,
} from "drizzle-orm";
import { db } from "$lib/db";
import type {
  Dashboard,
  DashboardMemberRole,
  DashboardVisibilityMode,
  NewDashboard,
  PublicDashboard,
} from "$lib/db/schema";
import {
  dashboardFollowers,
  dashboardItems,
  dashboardMembers,
  dashboards as dashboardsTable,
  teamMembers,
  teams,
  users,
} from "$lib/db/schema";
import { mapTeamRoleToDashboardRole, maxDashboardRole } from "$lib/roles";
import { type DashboardSearchResult, SEARCH_LIMIT } from "$lib/search";
import { escapeLikePattern, generateShareToken } from "$lib/server/crypto";
import { refitDashboardItems } from "$lib/server/dashboard-items";
import { logEvent } from "$lib/server/events";
import { removeDashboardFollowers } from "$lib/server/followers";
import { logger } from "$lib/server/logger";
import {
  publicDashboardColumns,
  withoutShareToken,
} from "$lib/server/public-columns";

export type DashboardWithFollowerCount = PublicDashboard & {
  followerCount: number;
};

const publicDashboardVisibilityModes: DashboardVisibilityMode[] = ["public"];

type CreateDashboardInput = {
  title: string;
  description?: string | null;
  visibilityMode?: DashboardVisibilityMode;
  ownerId?: string | null;
  teamId?: string | null;
};

export async function createDashboard(
  input: CreateDashboardInput,
): Promise<Dashboard> {
  const visibilityMode = input.visibilityMode ?? "public";

  const newDashboard: NewDashboard = {
    title: input.title.trim(),
    description: input.description?.trim() || null,
    visibilityMode,
    shareToken: visibilityMode === "private" ? generateShareToken() : null,
    ownerId: input.ownerId ?? null,
    teamId: input.teamId ?? null,
  };

  const [dashboard] = await db
    .insert(dashboardsTable)
    .values(newDashboard)
    .returning();

  logger.info("Dashboard created", {
    id: dashboard.id,
    title: dashboard.title,
    visibilityMode: dashboard.visibilityMode,
  });

  logEvent({
    eventType: "dashboard_created",
    userId: dashboard.ownerId,
    entityId: dashboard.id,
    entityType: "dashboard",
    metadata: { dashboard_title: dashboard.title, user_name: null },
  });

  return dashboard;
}

export async function getDashboard(
  dashboardId: string,
): Promise<Dashboard | null> {
  const [dashboard] = await db
    .select()
    .from(dashboardsTable)
    // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
    .where(eq(dashboardsTable.id, dashboardId as any));
  return dashboard ?? null;
}

export async function updateDashboard(
  dashboardId: string,
  input: {
    title?: string;
    description?: string;
    visibilityMode?: DashboardVisibilityMode;
    gridColumns?: number;
  },
): Promise<Dashboard | null> {
  const set: Record<string, unknown> = { updatedAt: new Date() };

  if (input.title !== undefined) set.title = input.title.trim();
  if (input.description !== undefined)
    set.description = input.description.trim() || null;
  if (input.visibilityMode !== undefined) {
    set.visibilityMode = input.visibilityMode;

    // Entering private always mints a fresh token; staying private keeps it
    if (input.visibilityMode === "private") {
      const existing = await getDashboard(dashboardId);
      if (
        existing &&
        (!existing.shareToken || existing.visibilityMode !== "private")
      ) {
        set.shareToken = generateShareToken();
      }
    } else {
      // A stale token must not survive a public period
      set.shareToken = null;
    }
  }

  const { gridColumns } = input;
  if (gridColumns !== undefined) {
    return updateDashboardWithGridColumns(dashboardId, set, gridColumns);
  }

  const [updated] = await db
    .update(dashboardsTable)
    .set(set)
    // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
    .where(eq(dashboardsTable.id, dashboardId as any))
    .returning();

  if (updated) {
    logger.info("Dashboard updated", { id: dashboardId });
  }

  return updated ?? null;
}

async function updateDashboardWithGridColumns(
  dashboardId: string,
  set: Record<string, unknown>,
  gridColumns: number,
): Promise<Dashboard | null> {
  const result = await db.transaction(async (tx) => {
    const [current] = await tx
      .select({ gridColumns: dashboardsTable.gridColumns })
      .from(dashboardsTable)
      // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
      .where(eq(dashboardsTable.id, dashboardId as any))
      .for("update");
    if (!current) return null;

    const columnsChanged = current.gridColumns !== gridColumns;
    const [updated] = await tx
      .update(dashboardsTable)
      .set(columnsChanged ? { ...set, gridColumns } : set)
      // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
      .where(eq(dashboardsTable.id, dashboardId as any))
      .returning();

    const refitCount =
      updated && columnsChanged
        ? await refitDashboardItems(tx, dashboardId, gridColumns)
        : 0;

    return updated ? { updated, columnsChanged, refitCount } : null;
  });

  if (!result) return null;

  logger.info("Dashboard updated", {
    id: dashboardId,
    ...(result.columnsChanged && {
      gridColumns,
      refitItemCount: result.refitCount,
    }),
  });

  return result.updated;
}

export type RegenerateShareTokenResult =
  | { ok: true; shareToken: string; removedFollowers: number }
  | { ok: false; reason: "not_found" | "not_private" };

/**
 * Replace a private dashboard's share token and revoke every follower,
 * since followers keep access without the token.
 */
export async function regenerateDashboardShareToken(
  dashboardId: string,
): Promise<RegenerateShareTokenResult> {
  const shareToken = generateShareToken();

  const result = await db.transaction(
    async (tx): Promise<RegenerateShareTokenResult> => {
      const [existing] = await tx
        .select({ visibilityMode: dashboardsTable.visibilityMode })
        .from(dashboardsTable)
        // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
        .where(eq(dashboardsTable.id, dashboardId as any))
        .for("update");

      if (!existing) return { ok: false, reason: "not_found" };
      if (existing.visibilityMode !== "private") {
        return { ok: false, reason: "not_private" };
      }

      await tx
        .update(dashboardsTable)
        .set({ shareToken })
        // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
        .where(eq(dashboardsTable.id, dashboardId as any));

      const removedFollowers = await removeDashboardFollowers(dashboardId, tx);
      return { ok: true, shareToken, removedFollowers };
    },
  );

  if (result.ok) {
    logger.info("Dashboard share token regenerated", {
      id: dashboardId,
      removedFollowers: result.removedFollowers,
    });
  }

  return result;
}

export async function deleteDashboard(
  dashboardId: string,
  deletedByUserId?: string | null,
): Promise<boolean> {
  // Fetch before deleting so we can log metadata
  const [existing] = await db
    .select({ title: dashboardsTable.title, ownerId: dashboardsTable.ownerId })
    .from(dashboardsTable)
    // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
    .where(eq(dashboardsTable.id, dashboardId as any));

  const result = await db
    .delete(dashboardsTable)
    // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
    .where(eq(dashboardsTable.id, dashboardId as any))
    .returning();

  if (result.length > 0) {
    logger.info("Dashboard deleted", { id: dashboardId });
    logEvent({
      eventType: "dashboard_deleted",
      userId: deletedByUserId ?? null,
      entityId: dashboardId,
      entityType: "dashboard",
      metadata: {
        dashboard_title: existing?.title ?? null,
        owner_id: existing?.ownerId ?? null,
      },
    });
  }

  return result.length > 0;
}

export async function listPublicDashboards(
  limit = 12,
  query?: string,
  offset = 0,
): Promise<{ items: DashboardWithFollowerCount[]; total: number }> {
  const searchQuery = query?.trim();
  const whereClause = searchQuery
    ? and(
        inArray(dashboardsTable.visibilityMode, publicDashboardVisibilityModes),
        ilike(dashboardsTable.title, `%${escapeLikePattern(searchQuery)}%`),
      )
    : inArray(dashboardsTable.visibilityMode, publicDashboardVisibilityModes);

  const followerCountSubquery = db
    .select({
      dashboardId: dashboardFollowers.dashboardId,
      followerCount: countFn().as("follower_count"),
    })
    .from(dashboardFollowers)
    .groupBy(dashboardFollowers.dashboardId)
    .as("follower_counts");

  const [items, [{ total }]] = await Promise.all([
    db
      .select({
        id: dashboardsTable.id,
        title: dashboardsTable.title,
        description: dashboardsTable.description,
        visibilityMode: dashboardsTable.visibilityMode,
        ownerId: dashboardsTable.ownerId,
        teamId: dashboardsTable.teamId,
        gridColumns: dashboardsTable.gridColumns,
        createdAt: dashboardsTable.createdAt,
        updatedAt: dashboardsTable.updatedAt,
        followerCount: sql<number>`coalesce(${followerCountSubquery.followerCount}, 0)`,
      })
      .from(dashboardsTable)
      .leftJoin(
        followerCountSubquery,
        eq(dashboardsTable.id, followerCountSubquery.dashboardId),
      )
      .where(whereClause)
      .orderBy(
        desc(sql`coalesce(${followerCountSubquery.followerCount}, 0)`),
        desc(dashboardsTable.updatedAt),
      )
      .limit(limit)
      .offset(offset),
    db.select({ total: countFn() }).from(dashboardsTable).where(whereClause),
  ]);

  return {
    items: items.map((item) => ({
      ...item,
      followerCount: Number(item.followerCount),
    })),
    total: Number(total),
  };
}

export type UserDashboard = PublicDashboard & { teamName: string | null };

/** Team-owned dashboards are never personally owned, even by their creator. */
function personallyOwnedDashboard(userId: string) {
  return and(
    eq(dashboardsTable.ownerId, userId),
    isNull(dashboardsTable.teamId),
  );
}

// Unique indexes on (dashboardId, userId) and (teamId, userId) keep these joins at most one row per dashboard.
function directDashboardMemberJoin(userId: string) {
  return and(
    eq(dashboardMembers.dashboardId, dashboardsTable.id),
    eq(dashboardMembers.userId, userId),
  );
}

function dashboardTeamMemberJoin(userId: string) {
  return and(
    eq(teamMembers.teamId, dashboardsTable.teamId),
    eq(teamMembers.userId, userId),
  );
}

export async function searchDashboards(
  userId: string | null,
  query: string,
): Promise<DashboardSearchResult[]> {
  const accessible = userId
    ? sql<boolean>`coalesce(${or(
        personallyOwnedDashboard(userId),
        isNotNull(dashboardMembers.userId),
        isNotNull(teamMembers.userId),
      )}, false)`
    : sql<boolean>`false`;
  const pattern = `%${escapeLikePattern(query.trim())}%`;

  let searchQuery = db
    .select({
      id: dashboardsTable.id,
      title: dashboardsTable.title,
      description: dashboardsTable.description,
      isAccessible: accessible,
      counterCount: sql<number>`(
        select count(distinct ${dashboardItems.counterId})
        from ${dashboardItems}
        where ${dashboardItems.dashboardId} = ${dashboardsTable}."id"
      )`.mapWith(Number),
    })
    .from(dashboardsTable)
    .$dynamic();
  if (userId) {
    searchQuery = searchQuery
      .leftJoin(dashboardMembers, directDashboardMemberJoin(userId))
      .leftJoin(teamMembers, dashboardTeamMemberJoin(userId));
  }

  return searchQuery
    .where(
      and(
        or(
          accessible,
          inArray(dashboardsTable.visibilityMode, publicDashboardVisibilityModes),
        ),
        or(
          ilike(dashboardsTable.title, pattern),
          ilike(dashboardsTable.description, pattern),
        ),
      ),
    )
    .orderBy(
      ...(userId ? [desc(accessible)] : []),
      desc(dashboardsTable.updatedAt),
      asc(dashboardsTable.id),
    )
    .limit(SEARCH_LIMIT);
}

/**
 * Get all dashboards the user owns personally, is a direct member of, or can access through a team.
 * Personally owned dashboards come first.
 */
export async function getUserDashboards(
  userId: string,
  limit?: number,
  offset = 0,
): Promise<{ items: UserDashboard[]; total: number }> {
  const whereClause = or(
    personallyOwnedDashboard(userId),
    isNotNull(dashboardMembers.userId),
    isNotNull(teamMembers.userId),
  );

  const itemsQuery = db
    .select({ ...publicDashboardColumns, teamName: teams.name })
    .from(dashboardsTable)
    .leftJoin(dashboardMembers, directDashboardMemberJoin(userId))
    .leftJoin(teamMembers, dashboardTeamMemberJoin(userId))
    .leftJoin(teams, eq(teams.id, dashboardsTable.teamId))
    .where(whereClause)
    .orderBy(
      sql`CASE WHEN ${dashboardsTable.ownerId} = ${userId} AND ${dashboardsTable.teamId} IS NULL THEN 0 ELSE 1 END`,
      desc(dashboardsTable.updatedAt),
    )
    .$dynamic();

  const [items, [{ total }]] = await Promise.all([
    limit !== undefined ? itemsQuery.limit(limit).offset(offset) : itemsQuery,
    db
      .select({ total: countFn() })
      .from(dashboardsTable)
      .leftJoin(dashboardMembers, directDashboardMemberJoin(userId))
      .leftJoin(teamMembers, dashboardTeamMemberJoin(userId))
      .where(whereClause),
  ]);

  return { items, total: Number(total) };
}

export async function listAllDashboards(
  limit = 50,
  query?: string,
  offset = 0,
  sortBy?: string,
  sortOrder: "asc" | "desc" = "desc",
): Promise<{
  items: (PublicDashboard & { ownerName: string | null })[];
  total: number;
}> {
  const searchQuery = query?.trim();
  const whereClause = searchQuery
    ? or(
        ilike(dashboardsTable.title, `%${escapeLikePattern(searchQuery)}%`),
        ilike(
          dashboardsTable.description,
          `%${escapeLikePattern(searchQuery)}%`,
        ),
      )
    : undefined;

  const columnMap: Record<string, AnyColumn> = {
    title: dashboardsTable.title,
    visibility: dashboardsTable.visibilityMode,
    owner: users.username,
    createdAt: dashboardsTable.createdAt,
    updatedAt: dashboardsTable.updatedAt,
  };
  const sortColumn = sortBy && columnMap[sortBy];
  const orderByClause = sortColumn
    ? sortOrder === "asc"
      ? asc(sortColumn)
      : desc(sortColumn)
    : desc(dashboardsTable.updatedAt);

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        dashboard: dashboardsTable,
        ownerUsername: users.username,
      })
      .from(dashboardsTable)
      .leftJoin(users, eq(dashboardsTable.ownerId, users.id))
      .where(whereClause)
      .orderBy(orderByClause)
      .limit(limit)
      .offset(offset),
    db.select({ total: countFn() }).from(dashboardsTable).where(whereClause),
  ]);

  const items = rows.map((row) => ({
    ...withoutShareToken(row.dashboard),
    ownerName: row.ownerUsername ?? null,
  }));

  return { items, total: Number(total) };
}

/**
 * Get only dashboards owned personally by a user (excludes team dashboards).
 */
export async function getOwnedDashboards(
  userId: string,
  limit?: number,
  offset = 0,
): Promise<{ items: PublicDashboard[]; total: number }> {
  const whereClause = personallyOwnedDashboard(userId);

  const [rows, [{ total }]] = await Promise.all([
    db
      .select(publicDashboardColumns)
      .from(dashboardsTable)
      .where(whereClause)
      .orderBy(desc(dashboardsTable.updatedAt))
      .limit(limit ?? 1000)
      .offset(offset),
    db.select({ total: countFn() }).from(dashboardsTable).where(whereClause),
  ]);

  return { items: rows, total: Number(total) };
}

export type SharedDashboard = UserDashboard & {
  memberRole: DashboardMemberRole;
};

/**
 * Get dashboards the user can access via direct membership or a team, excluding personally owned ones.
 * memberRole is the effective role (highest of direct and team-derived role).
 */
export async function getSharedDashboards(
  userId: string,
  limit?: number,
  offset = 0,
): Promise<{ items: SharedDashboard[]; total: number }> {
  const baseCondition = and(
    or(isNotNull(dashboardMembers.userId), isNotNull(teamMembers.userId)),
    or(
      isNotNull(dashboardsTable.teamId),
      sql`${dashboardsTable.ownerId} IS DISTINCT FROM ${userId}`,
    ),
  );

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        ...publicDashboardColumns,
        teamName: teams.name,
        directRole: dashboardMembers.role,
        teamRole: teamMembers.role,
      })
      .from(dashboardsTable)
      .leftJoin(dashboardMembers, directDashboardMemberJoin(userId))
      .leftJoin(teamMembers, dashboardTeamMemberJoin(userId))
      .leftJoin(teams, eq(teams.id, dashboardsTable.teamId))
      .where(baseCondition)
      .orderBy(desc(dashboardsTable.updatedAt))
      .limit(limit ?? 1000)
      .offset(offset),
    db
      .select({ total: countFn() })
      .from(dashboardsTable)
      .leftJoin(dashboardMembers, directDashboardMemberJoin(userId))
      .leftJoin(teamMembers, dashboardTeamMemberJoin(userId))
      .where(baseCondition),
  ]);

  const items = rows.map(({ directRole, teamRole, ...dashboard }) => ({
    ...dashboard,
    memberRole:
      maxDashboardRole(
        directRole,
        teamRole ? mapTeamRoleToDashboardRole(teamRole) : null,
      ) ?? "viewer",
  }));

  return { items, total: Number(total) };
}
