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
  Counter,
  CounterMemberRole,
  CounterMode,
  CounterVisibilityMode,
  NewCounter,
  NewCounterHistory,
  PublicCounter,
  SparklinePoint,
} from "$lib/db/schema";
import {
  counterHistory as counterHistoryTable,
  counterMembers,
  counters as countersTable,
  teamMembers,
  teams,
  users,
} from "$lib/db/schema";
import { mapTeamRoleToCounterRole, maxCounterRole } from "$lib/roles";
import { type CounterSearchResult, SEARCH_LIMIT } from "$lib/search";
import { createCache } from "$lib/server/cache";
import {
  CounterOverflowError,
  INT4_MAX,
  INT4_MIN,
} from "$lib/server/counter-limits";
import { escapeLikePattern, generateShareToken } from "$lib/server/crypto";
import { logEvent } from "$lib/server/events";
import { removeCounterFollowers } from "$lib/server/followers";
import { logger } from "$lib/server/logger";
import {
  publicCounterColumns,
  withoutShareToken,
} from "$lib/server/public-columns";

export const sparklineCache = createCache<SparklinePoint[]>({
  ttlMs: 300_000,
  maxSize: 500,
});

const publicCounterVisibilityModes: CounterVisibilityMode[] = [
  "public",
  "public_readonly",
];

function deriveLegacyIsPublic(visibilityMode: CounterVisibilityMode): 0 | 1 {
  return visibilityMode === "private" ? 0 : 1;
}

function resolveCounterVisibility(input: {
  visibilityMode?: CounterVisibilityMode;
  isPublic?: boolean;
}): CounterVisibilityMode {
  if (input.visibilityMode !== undefined) {
    return input.visibilityMode;
  }

  return input.isPublic === false ? "private" : "public";
}

type CreateCounterInput = {
  title: string;
  description?: string | null;
  isPublic?: boolean;
  visibilityMode?: CounterVisibilityMode;
  counterMode?: CounterMode;
  ownerId?: string | null;
  teamId?: string | null;
};

export async function createCounter(
  input: CreateCounterInput,
): Promise<Counter> {
  const visibilityMode = resolveCounterVisibility(input);

  const newCounter: NewCounter = {
    title: input.title.trim(),
    description: input.description?.trim() || null,
    count: 0,
    isPublic: deriveLegacyIsPublic(visibilityMode),
    visibilityMode,
    counterMode: input.counterMode ?? "increment_only",
    shareToken: visibilityMode === "private" ? generateShareToken() : null,
    ownerId: input.ownerId ?? null,
    teamId: input.teamId ?? null,
  };

  const [counter] = await db
    .insert(countersTable)
    .values(newCounter)
    .returning();

  logger.info("Counter created", {
    id: counter.id,
    title: counter.title,
    isPublic: counter.isPublic,
    visibilityMode: counter.visibilityMode,
  });

  logEvent({
    eventType: "counter_created",
    userId: counter.ownerId,
    entityId: counter.id,
    entityType: "counter",
    metadata: { counter_title: counter.title, user_name: null },
  });

  return counter;
}

export type CounterSort = "popular" | "newest" | "updated";

export async function listPublicCounters(
  limit = 12,
  query?: string,
  offset = 0,
  sort: CounterSort = "popular",
): Promise<{ items: PublicCounter[]; total: number }> {
  const searchQuery = query?.trim();
  const whereClause = searchQuery
    ? and(
        inArray(countersTable.visibilityMode, publicCounterVisibilityModes),
        or(
          ilike(countersTable.title, `%${escapeLikePattern(searchQuery)}%`),
          ilike(
            countersTable.description,
            `%${escapeLikePattern(searchQuery)}%`,
          ),
        ),
      )
    : inArray(countersTable.visibilityMode, publicCounterVisibilityModes);

  const actionCountSq = db
    .select({
      counterId: counterHistoryTable.counterId,
      actionCount: countFn().as("action_count"),
    })
    .from(counterHistoryTable)
    .groupBy(counterHistoryTable.counterId)
    .as("action_counts");

  const [items, [{ total }]] = await Promise.all([
    db
      .select(publicCounterColumns)
      .from(countersTable)
      .leftJoin(actionCountSq, eq(countersTable.id, actionCountSq.counterId))
      .where(whereClause)
      .orderBy(
        ...(sort === "newest"
          ? [desc(countersTable.createdAt)]
          : sort === "updated"
            ? [desc(countersTable.updatedAt)]
            : [
                desc(sql`COALESCE(${actionCountSq.actionCount}, 0)`),
                desc(countersTable.updatedAt),
              ]),
      )
      .limit(limit)
      .offset(offset),
    db.select({ total: countFn() }).from(countersTable).where(whereClause),
  ]);

  return { items, total: Number(total) };
}

export async function listRecentlyCreatedCounters(
  limit = 6,
): Promise<PublicCounter[]> {
  return db
    .select(publicCounterColumns)
    .from(countersTable)
    .where(inArray(countersTable.visibilityMode, publicCounterVisibilityModes))
    .orderBy(desc(countersTable.createdAt))
    .limit(limit);
}

export async function listRecentlyUpdatedCounters(
  limit = 6,
): Promise<PublicCounter[]> {
  return db
    .select(publicCounterColumns)
    .from(countersTable)
    .where(inArray(countersTable.visibilityMode, publicCounterVisibilityModes))
    .orderBy(desc(countersTable.updatedAt))
    .limit(limit);
}

export async function listPublicCounterSitemapEntries(): Promise<
  { id: string; title: string; updatedAt: Date | null }[]
> {
  return db
    .select({
      id: countersTable.id,
      title: countersTable.title,
      updatedAt: countersTable.updatedAt,
    })
    .from(countersTable)
    .where(inArray(countersTable.visibilityMode, publicCounterVisibilityModes));
}

export async function getCounter(counterId: string): Promise<Counter | null> {
  const [counter] = await db
    .select()
    .from(countersTable)
    // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch with string
    .where(eq(countersTable.id, counterId as any));
  return counter ?? null;
}

export async function incrementCounter(
  counterId: string,
  delta = 1,
  userId?: string,
): Promise<Counter | null> {
  // Use transaction to ensure atomic increment
  return await db.transaction(async (tx) => {
    // Lock the row for update to prevent race conditions
    const [counter] = await tx
      .select()
      .from(countersTable)
      // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch with string
      .where(eq(countersTable.id, counterId as any))
      .for("update");

    if (!counter) return null;

    const nextValue = counter.count + delta;
    if (nextValue > INT4_MAX || nextValue < INT4_MIN) {
      throw new CounterOverflowError();
    }

    // Record history entry
    const historyEntry: NewCounterHistory = {
      counterId: counter.id,
      previousValue: counter.count,
      newValue: nextValue,
      changedBy: userId ?? null,
    };

    await tx.insert(counterHistoryTable).values(historyEntry);

    // Update counter
    const [updated] = await tx
      .update(countersTable)
      .set({
        count: nextValue,
        updatedAt: new Date(),
        lastActivityAt: new Date(),
      })
      .where(eq(countersTable.id, counter.id))
      .returning();

    logger.debug("Counter incremented", {
      id: counterId,
      from: counter.count,
      to: nextValue,
    });

    logEvent({
      eventType: "counter_action",
      userId: userId ?? null,
      entityId: counterId,
      entityType: "counter",
      metadata: {
        counter_title: counter.title,
        direction: delta > 0 ? "increment" : "decrement",
        amount: Math.abs(delta),
      },
    });

    sparklineCache.delete(counterId);

    return updated;
  });
}

export type CounterHistoryWithUser = {
  id: number;
  counterId: string;
  previousValue: number;
  newValue: number;
  changedBy: string | null;
  changedAt: Date;
  username: string | null;
};

export async function getCounterHistory(
  counterId: string,
  limit = 20,
): Promise<CounterHistoryWithUser[]> {
  const rows = await db
    .select({
      id: counterHistoryTable.id,
      counterId: counterHistoryTable.counterId,
      previousValue: counterHistoryTable.previousValue,
      newValue: counterHistoryTable.newValue,
      changedBy: counterHistoryTable.changedBy,
      changedAt: counterHistoryTable.changedAt,
      username: users.username,
    })
    .from(counterHistoryTable)
    .leftJoin(users, eq(counterHistoryTable.changedBy, users.id))
    // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch with string
    .where(eq(counterHistoryTable.counterId, counterId as any))
    .orderBy(desc(counterHistoryTable.changedAt))
    .limit(limit);
  return rows;
}

type UpdateCounterInput = {
  title?: string;
  description?: string | null;
  isPublic?: boolean;
  visibilityMode?: CounterVisibilityMode;
  counterMode?: CounterMode;
  cooldownEnabled?: boolean;
  cooldownSeconds?: number;
  goalsEnabled?: boolean;
  showAllReachedGoals?: boolean;
  scoreboardEnabled?: boolean;
};

export async function updateCounter(
  counterId: string,
  input: UpdateCounterInput,
): Promise<Counter | null> {
  const set: Record<string, unknown> = {
    updatedAt: new Date(),
    lastActivityAt: new Date(),
  };

  if (input.title !== undefined) set.title = input.title.trim();
  if (input.description !== undefined)
    set.description = input.description?.trim() || null;
  if (input.counterMode !== undefined) set.counterMode = input.counterMode;
  if (input.cooldownEnabled !== undefined)
    set.cooldownEnabled = input.cooldownEnabled;
  if (input.cooldownSeconds !== undefined)
    set.cooldownSeconds = input.cooldownSeconds;
  if (input.goalsEnabled !== undefined) set.goalsEnabled = input.goalsEnabled;
  if (input.showAllReachedGoals !== undefined)
    set.showAllReachedGoals = input.showAllReachedGoals;
  if (input.scoreboardEnabled !== undefined)
    set.scoreboardEnabled = input.scoreboardEnabled;
  if (input.isPublic !== undefined || input.visibilityMode !== undefined) {
    const visibilityMode = resolveCounterVisibility(input);

    set.isPublic = deriveLegacyIsPublic(visibilityMode);
    set.visibilityMode = visibilityMode;

    // Entering private always mints a fresh token; staying private keeps it
    if (visibilityMode === "private") {
      const existing = await getCounter(counterId);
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

  const [updated] = await db
    .update(countersTable)
    .set(set)
    // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch with string
    .where(eq(countersTable.id, counterId as any))
    .returning();

  if (updated) {
    logger.info("Counter updated", { id: counterId });
  }

  return updated ?? null;
}

export type RegenerateShareTokenResult =
  | { ok: true; shareToken: string; removedFollowers: number }
  | { ok: false; reason: "not_found" | "not_private" };

/**
 * Replace a private counter's share token and revoke every follower,
 * since followers keep access without the token.
 */
export async function regenerateCounterShareToken(
  counterId: string,
): Promise<RegenerateShareTokenResult> {
  const shareToken = generateShareToken();

  const result = await db.transaction(
    async (tx): Promise<RegenerateShareTokenResult> => {
      const [existing] = await tx
        .select({ visibilityMode: countersTable.visibilityMode })
        .from(countersTable)
        // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch with string
        .where(eq(countersTable.id, counterId as any))
        .for("update");

      if (!existing) return { ok: false, reason: "not_found" };
      if (existing.visibilityMode !== "private") {
        return { ok: false, reason: "not_private" };
      }

      await tx
        .update(countersTable)
        .set({ shareToken })
        // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch with string
        .where(eq(countersTable.id, counterId as any));

      const removedFollowers = await removeCounterFollowers(counterId, tx);
      return { ok: true, shareToken, removedFollowers };
    },
  );

  if (result.ok) {
    logger.info("Counter share token regenerated", {
      id: counterId,
      removedFollowers: result.removedFollowers,
    });
  }

  return result;
}

export async function transferCounterOwnership(
  counterId: string,
  newOwnerId: string | null,
): Promise<Counter | null> {
  const [updated] = await db
    .update(countersTable)
    .set({ ownerId: newOwnerId, updatedAt: new Date() })
    // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch
    .where(eq(countersTable.id, counterId as any))
    .returning();

  if (updated) {
    logger.info("Counter ownership transferred", {
      id: counterId,
      newOwnerId,
    });
  }

  return updated ?? null;
}

export async function deleteCounter(
  counterId: string,
  deletedByUserId?: string | null,
): Promise<boolean> {
  // Fetch before deleting so we can log metadata
  const [existing] = await db
    .select({ title: countersTable.title, ownerId: countersTable.ownerId })
    .from(countersTable)
    // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch with string
    .where(eq(countersTable.id, counterId as any));

  const result = await db
    .delete(countersTable)
    // biome-ignore lint/suspicious/noExplicitAny: UUID type mismatch with string
    .where(eq(countersTable.id, counterId as any))
    .returning();

  if (result.length > 0) {
    logger.info("Counter deleted", { id: counterId });
    logEvent({
      eventType: "counter_deleted",
      userId: deletedByUserId ?? null,
      entityId: counterId,
      entityType: "counter",
      metadata: {
        counter_title: existing?.title ?? null,
        owner_id: existing?.ownerId ?? null,
      },
    });
  }

  return result.length > 0;
}

export type UserCounter = PublicCounter & { teamName: string | null };

/** Team-owned counters are never personally owned, even by their creator. */
function personallyOwnedCounter(userId: string) {
  return and(eq(countersTable.ownerId, userId), isNull(countersTable.teamId));
}

// Unique indexes on (counterId, userId) and (teamId, userId) keep these joins at most one row per counter.
function directCounterMemberJoin(userId: string) {
  return and(
    eq(counterMembers.counterId, countersTable.id),
    eq(counterMembers.userId, userId),
  );
}

function counterTeamMemberJoin(userId: string) {
  return and(
    eq(teamMembers.teamId, countersTable.teamId),
    eq(teamMembers.userId, userId),
  );
}

export async function searchCounters(
  userId: string | null,
  query: string,
): Promise<CounterSearchResult[]> {
  const accessible = userId
    ? sql<boolean>`coalesce(${or(
        personallyOwnedCounter(userId),
        isNotNull(counterMembers.userId),
        isNotNull(teamMembers.userId),
      )}, false)`
    : sql<boolean>`false`;
  const pattern = `%${escapeLikePattern(query.trim())}%`;

  let searchQuery = db
    .select({
      id: countersTable.id,
      title: countersTable.title,
      description: countersTable.description,
      count: countersTable.count,
      isAccessible: accessible,
    })
    .from(countersTable)
    .$dynamic();
  if (userId) {
    searchQuery = searchQuery
      .leftJoin(counterMembers, directCounterMemberJoin(userId))
      .leftJoin(teamMembers, counterTeamMemberJoin(userId));
  }

  return searchQuery
    .where(
      and(
        or(
          accessible,
          inArray(countersTable.visibilityMode, publicCounterVisibilityModes),
        ),
        or(
          ilike(countersTable.title, pattern),
          ilike(countersTable.description, pattern),
        ),
      ),
    )
    .orderBy(
      ...(userId ? [desc(accessible)] : []),
      desc(countersTable.updatedAt),
      asc(countersTable.id),
    )
    .limit(SEARCH_LIMIT);
}

/**
 * Get all counters the user owns personally, is a direct member of, or can access through a team.
 * Personally owned counters come first.
 */
export async function getUserCounters(
  userId: string,
  limit?: number,
  offset = 0,
): Promise<{ items: UserCounter[]; total: number }> {
  const whereClause = or(
    personallyOwnedCounter(userId),
    isNotNull(counterMembers.userId),
    isNotNull(teamMembers.userId),
  );

  const itemsQuery = db
    .select({ ...publicCounterColumns, teamName: teams.name })
    .from(countersTable)
    .leftJoin(counterMembers, directCounterMemberJoin(userId))
    .leftJoin(teamMembers, counterTeamMemberJoin(userId))
    .leftJoin(teams, eq(teams.id, countersTable.teamId))
    .where(whereClause)
    .orderBy(
      sql`CASE WHEN ${countersTable.ownerId} = ${userId} AND ${countersTable.teamId} IS NULL THEN 0 ELSE 1 END`,
      desc(countersTable.updatedAt),
    )
    .$dynamic();

  const [items, [{ total }]] = await Promise.all([
    limit !== undefined ? itemsQuery.limit(limit).offset(offset) : itemsQuery,
    db
      .select({ total: countFn() })
      .from(countersTable)
      .leftJoin(counterMembers, directCounterMemberJoin(userId))
      .leftJoin(teamMembers, counterTeamMemberJoin(userId))
      .where(whereClause),
  ]);

  return { items, total: Number(total) };
}

/**
 * List all counters (for admin dashboard).
 */
export async function listAllCounters(
  limit = 50,
  query?: string,
  offset = 0,
  sortBy?: string,
  sortOrder: "asc" | "desc" = "desc",
): Promise<{
  items: (PublicCounter & {
    ownerName: string | null;
    actionCount: number;
  })[];
  total: number;
}> {
  const searchQuery = query?.trim();
  const whereClause = searchQuery
    ? or(
        ilike(countersTable.title, `%${escapeLikePattern(searchQuery)}%`),
        ilike(countersTable.description, `%${escapeLikePattern(searchQuery)}%`),
      )
    : undefined;

  const actionCount =
    sql<number>`(SELECT count(*) FROM counter_history WHERE counter_id = "counters"."id")`.as(
      "action_count",
    );

  const columnMap: Record<string, AnyColumn> = {
    title: countersTable.title,
    count: countersTable.count,
    visibility: countersTable.visibilityMode,
    owner: users.username,
    createdAt: countersTable.createdAt,
    updatedAt: countersTable.updatedAt,
    actions:
      sql`(SELECT count(*) FROM counter_history WHERE counter_id = "counters"."id")` as unknown as AnyColumn,
  };
  const sortColumn = sortBy && columnMap[sortBy];
  const orderByClause = sortColumn
    ? sortOrder === "asc"
      ? asc(sortColumn)
      : desc(sortColumn)
    : desc(countersTable.updatedAt);

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        counter: countersTable,
        ownerUsername: users.username,
        actionCount,
      })
      .from(countersTable)
      .leftJoin(users, eq(countersTable.ownerId, users.id))
      .where(whereClause)
      .orderBy(orderByClause)
      .limit(limit)
      .offset(offset),
    db.select({ total: countFn() }).from(countersTable).where(whereClause),
  ]);

  const items = rows.map((row) => ({
    ...withoutShareToken(row.counter),
    ownerName: row.ownerUsername ?? null,
    actionCount: Number(row.actionCount),
  }));

  return { items, total: Number(total) };
}

export async function getCounterSparkline(
  counterId: string,
): Promise<SparklinePoint[]> {
  const cached = sparklineCache.get(counterId);
  if (cached) return cached;

  const rows = await db.execute<{ day: string; value: number }>(sql`
    WITH counter_info AS (
      SELECT created_at, count
      FROM counters
      WHERE id = ${counterId}::uuid
    ),
    days AS (
      SELECT d::date AS day
      FROM counter_info,
           generate_series(
             (SELECT created_at::date FROM counter_info),
             CURRENT_DATE,
             '1 day'::interval
           ) AS d
    ),
    daily_values AS (
      SELECT
        d.day,
        (
          SELECT h.new_value
          FROM counter_history h
          WHERE h.counter_id = ${counterId}::uuid
            AND h.changed_at < (d.day + '1 day'::interval)
          ORDER BY h.changed_at DESC
          LIMIT 1
        ) AS value
      FROM days d
    )
    SELECT
      day::text,
      COALESCE(value, 0) AS value
    FROM daily_values
    ORDER BY day
  `);

  if (rows.length === 0) return [];

  const points: SparklinePoint[] = rows.map((r) => ({
    value: Number(r.value),
    timestamp: new Date(`${r.day}T00:00:00.000Z`).toISOString(),
  }));

  sparklineCache.set(counterId, points);
  return points;
}

export async function getGlobalActionCount(): Promise<number> {
  const [row] = await db
    .select({ total: sql<string>`COUNT(*)` })
    .from(counterHistoryTable);
  return Number(row.total);
}

export async function getUserActionCount(userId: string): Promise<number> {
  const [row] = await db
    .select({ count: countFn() })
    .from(counterHistoryTable)
    .where(eq(counterHistoryTable.changedBy, userId));
  return Number(row?.count ?? 0);
}

export type DailyBreakdown = { date: string; actions: number };

export type CounterTimeStats = {
  thisWeek: number;
  thisMonth: number;
  thisQuarter: number;
  thisYear: number;
  total: number;
};

export type CounterUserStats = {
  totals: CounterTimeStats;
  dailyBreakdown: DailyBreakdown[];
};

export async function getCounterUserStats(
  counterId: string,
  userId: string,
): Promise<CounterUserStats> {
  const [totals] = await db.execute<{
    thisWeek: number;
    thisMonth: number;
    thisQuarter: number;
    thisYear: number;
    total: number;
  }>(sql`
    SELECT
      COUNT(*) FILTER (WHERE changed_at >= date_trunc('week', now())) AS "thisWeek",
      COUNT(*) FILTER (WHERE changed_at >= date_trunc('month', now())) AS "thisMonth",
      COUNT(*) FILTER (WHERE changed_at >= date_trunc('quarter', now())) AS "thisQuarter",
      COUNT(*) FILTER (WHERE changed_at >= date_trunc('year', now())) AS "thisYear",
      COUNT(*) AS total
    FROM counter_history
    WHERE counter_id = ${counterId}::uuid
      AND changed_by = ${userId}
  `);

  const dailyRows = await db.execute<{
    date: string;
    actions: number;
  }>(sql`
    SELECT
      date_trunc('day', changed_at)::text AS "date",
      COUNT(*) AS actions
    FROM counter_history
    WHERE counter_id = ${counterId}::uuid
      AND changed_by = ${userId}
    GROUP BY date_trunc('day', changed_at)
    ORDER BY "date" ASC
  `);

  return {
    totals: {
      thisWeek: Number(totals?.thisWeek ?? 0),
      thisMonth: Number(totals?.thisMonth ?? 0),
      thisQuarter: Number(totals?.thisQuarter ?? 0),
      thisYear: Number(totals?.thisYear ?? 0),
      total: Number(totals?.total ?? 0),
    },
    dailyBreakdown: dailyRows.map((r) => ({
      date: r.date,
      actions: Number(r.actions),
    })),
  };
}

type CounterActivityStats = CounterTimeStats & {
  dailyBreakdown: DailyBreakdown[];
};

export async function getCounterStats(
  counterId: string,
): Promise<CounterActivityStats> {
  const [totals] = await db.execute<{
    thisWeek: number;
    thisMonth: number;
    thisQuarter: number;
    thisYear: number;
    total: number;
  }>(sql`
    SELECT
      COUNT(*) FILTER (WHERE changed_at >= date_trunc('week', now())) AS "thisWeek",
      COUNT(*) FILTER (WHERE changed_at >= date_trunc('month', now())) AS "thisMonth",
      COUNT(*) FILTER (WHERE changed_at >= date_trunc('quarter', now())) AS "thisQuarter",
      COUNT(*) FILTER (WHERE changed_at >= date_trunc('year', now())) AS "thisYear",
      COUNT(*) AS total
    FROM counter_history
    WHERE counter_id = ${counterId}::uuid
  `);

  const dailyRows = await db.execute<{
    date: string;
    actions: number;
  }>(sql`
    SELECT
      date_trunc('day', changed_at)::text AS "date",
      COUNT(*) AS actions
    FROM counter_history
    WHERE counter_id = ${counterId}::uuid
    GROUP BY date_trunc('day', changed_at)
    ORDER BY "date" ASC
  `);

  return {
    thisWeek: Number(totals?.thisWeek ?? 0),
    thisMonth: Number(totals?.thisMonth ?? 0),
    thisQuarter: Number(totals?.thisQuarter ?? 0),
    thisYear: Number(totals?.thisYear ?? 0),
    total: Number(totals?.total ?? 0),
    dailyBreakdown: dailyRows.map((r) => ({
      date: r.date,
      actions: Number(r.actions),
    })),
  };
}

export async function getCounterCount(): Promise<number> {
  const [row] = await db
    .select({ count: sql<string>`COUNT(*)` })
    .from(countersTable);
  return Number(row.count);
}

/**
 * Count how many counters a user owns personally (excludes team counters).
 */
export async function getOwnedCounterCount(userId: string): Promise<number> {
  const [row] = await db
    .select({ count: countFn() })
    .from(countersTable)
    .where(personallyOwnedCounter(userId));
  return Number(row?.count ?? 0);
}

/**
 * Get only counters owned personally by a user (excludes team counters).
 */
export async function getOwnedCounters(
  userId: string,
  limit?: number,
  offset = 0,
): Promise<{ items: PublicCounter[]; total: number }> {
  const whereClause = personallyOwnedCounter(userId);

  const [rows, [{ total }]] = await Promise.all([
    db
      .select(publicCounterColumns)
      .from(countersTable)
      .where(whereClause)
      .orderBy(desc(countersTable.updatedAt))
      .limit(limit ?? 1000)
      .offset(offset),
    db.select({ total: countFn() }).from(countersTable).where(whereClause),
  ]);

  return { items: rows, total: Number(total) };
}

export type SharedCounter = UserCounter & { memberRole: CounterMemberRole };

/**
 * Get counters the user can access via direct membership or a team, excluding personally owned ones.
 * memberRole is the effective role (highest of direct and team-derived role).
 */
export async function getSharedCounters(
  userId: string,
  limit?: number,
  offset = 0,
): Promise<{ items: SharedCounter[]; total: number }> {
  const baseCondition = and(
    or(isNotNull(counterMembers.userId), isNotNull(teamMembers.userId)),
    or(
      isNotNull(countersTable.teamId),
      sql`${countersTable.ownerId} IS DISTINCT FROM ${userId}`,
    ),
  );

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        ...publicCounterColumns,
        teamName: teams.name,
        directRole: counterMembers.role,
        teamRole: teamMembers.role,
      })
      .from(countersTable)
      .leftJoin(counterMembers, directCounterMemberJoin(userId))
      .leftJoin(teamMembers, counterTeamMemberJoin(userId))
      .leftJoin(teams, eq(teams.id, countersTable.teamId))
      .where(baseCondition)
      .orderBy(desc(countersTable.updatedAt))
      .limit(limit ?? 1000)
      .offset(offset),
    db
      .select({ total: countFn() })
      .from(countersTable)
      .leftJoin(counterMembers, directCounterMemberJoin(userId))
      .leftJoin(teamMembers, counterTeamMemberJoin(userId))
      .where(baseCondition),
  ]);

  const items = rows.map(({ directRole, teamRole, ...counter }) => ({
    ...counter,
    memberRole:
      maxCounterRole(
        directRole,
        teamRole ? mapTeamRoleToCounterRole(teamRole) : null,
      ) ?? "viewer",
  }));

  return { items, total: Number(total) };
}

export type UserActivity = {
  id: number;
  counterId: string;
  counterTitle: string;
  previousValue: number;
  newValue: number;
  changedBy: string | null;
  changedByUsername: string | null;
  changedAt: Date;
  isOwnAction: boolean;
};

/**
 * Get recent counter activity for counters the user owns, is a member of,
 * or where the user performed the action.
 */
export async function getUserRecentActivity(
  userId: string,
  limit = 5,
): Promise<UserActivity[]> {
  const rows = await db.execute<{
    id: number;
    counter_id: string;
    counter_title: string;
    previous_value: number;
    new_value: number;
    changed_by: string | null;
    changed_by_username: string | null;
    changed_at: Date;
  }>(sql`
    SELECT
      h.id,
      h.counter_id,
      c.title AS counter_title,
      h.previous_value,
      h.new_value,
      h.changed_by,
      u.username AS changed_by_username,
      h.changed_at
    FROM counter_history h
    INNER JOIN counters c ON c.id = h.counter_id
    LEFT JOIN "user" u ON u.id = h.changed_by
    WHERE
      (c.owner_id = ${userId} AND c.team_id IS NULL)
      OR h.changed_by = ${userId}
      OR EXISTS (
        SELECT 1 FROM counter_members cm
        WHERE cm.counter_id = h.counter_id AND cm.user_id = ${userId}
      )
      OR EXISTS (
        SELECT 1 FROM team_members tm
        WHERE tm.team_id = c.team_id AND tm.user_id = ${userId}
      )
    ORDER BY h.changed_at DESC
    LIMIT ${limit}
  `);

  return rows.map((r) => ({
    id: r.id,
    counterId: r.counter_id,
    counterTitle: r.counter_title,
    previousValue: r.previous_value,
    newValue: r.new_value,
    changedBy: r.changed_by,
    changedByUsername: r.changed_by_username,
    changedAt: new Date(r.changed_at),
    isOwnAction: r.changed_by === userId,
  }));
}
