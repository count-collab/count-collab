import { sql } from "drizzle-orm";
import { db } from "$lib/db";

export const ACTIVITY_DAYS = 30;
const ACTIVITY_LIMIT = 30;

export type ActivityGroup = {
  counterId: string;
  counterTitle: string;
  /** Null for guests, who form one group per counter and day. */
  userId: string | null;
  username: string | null;
  changes: number;
  lastChangedAt: Date;
};

/**
 * Changes by other people on counters the user owns or can access through a role,
 * grouped by counter, person and UTC day. Saved counters are left out.
 */
export async function getActivityByOthers(
  userId: string,
): Promise<ActivityGroup[]> {
  const rows = await db.execute<{
    counter_id: string;
    counter_title: string;
    user_id: string | null;
    username: string | null;
    changes: number;
    last_changed_at: string | Date;
  }>(sql`
    SELECT
      h.counter_id,
      c.title AS counter_title,
      h.changed_by AS user_id,
      u.username,
      count(*)::int AS changes,
      max(h.changed_at) AS last_changed_at
    FROM counters c
    INNER JOIN counter_history h ON h.counter_id = c.id
    LEFT JOIN "user" u ON u.id = h.changed_by
    WHERE
      h.changed_at > now() - make_interval(days => ${ACTIVITY_DAYS}::int)
      -- "<>" would also drop guest changes, which have no user
      AND h.changed_by IS DISTINCT FROM ${userId}
      AND c.id IN (
        SELECT id FROM counters WHERE owner_id = ${userId} AND team_id IS NULL
        UNION
        SELECT counter_id FROM counter_members WHERE user_id = ${userId}
        UNION
        SELECT tc.id FROM counters tc
        INNER JOIN team_members tm ON tm.team_id = tc.team_id
        WHERE tm.user_id = ${userId}
      )
    GROUP BY
      h.counter_id,
      c.title,
      h.changed_by,
      u.username,
      (h.changed_at AT TIME ZONE 'UTC')::date
    ORDER BY last_changed_at DESC
    LIMIT ${ACTIVITY_LIMIT}
  `);

  return rows.map((row) => ({
    counterId: row.counter_id,
    counterTitle: row.counter_title,
    userId: row.user_id,
    username: row.username,
    changes: Number(row.changes),
    lastChangedAt: new Date(row.last_changed_at),
  }));
}
