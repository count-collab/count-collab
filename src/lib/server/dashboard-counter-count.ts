import { sql } from "drizzle-orm";
import { dashboardItems, dashboards } from "$lib/db/schema";

/** Number of different counters on the dashboard of the selected row. */
export function dashboardCounterCount() {
  return sql<number>`(
    select count(distinct ${dashboardItems.counterId})
    from ${dashboardItems}
    where ${dashboardItems.dashboardId} = ${dashboards}."id"
  )`.mapWith(Number);
}
