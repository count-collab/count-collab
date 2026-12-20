import { error, json } from "@sveltejs/kit";
import { z } from "zod";
import { SEARCH_QUERY_MAX } from "$lib/search";
import { searchCounters } from "$lib/server/counters";
import { searchDashboards } from "$lib/server/dashboards";
import { logger } from "$lib/server/logger";
import type { RequestHandler } from "./$types";

const searchSchema = z.object({
  type: z.enum(["all", "counters", "dashboards"]).default("counters"),
  q: z.string().trim().max(SEARCH_QUERY_MAX).default(""),
});

export const GET: RequestHandler = async ({ locals, url }) => {
  const session = await locals.auth();

  const validation = searchSchema.safeParse({
    type: url.searchParams.get("type") ?? undefined,
    q: url.searchParams.get("q") ?? undefined,
  });
  if (!validation.success) {
    logger.warn("Invalid search query", { issues: validation.error.issues });
    throw error(400, "Invalid search query");
  }

  const { type, q } = validation.data;
  const userId = session?.user?.id ?? null;
  const result =
    type === "all"
      ? await Promise.all([
          searchCounters(userId, q),
          searchDashboards(userId, q),
        ]).then(([counters, dashboards]) => ({ type, counters, dashboards }))
      : type === "counters"
        ? { type, items: await searchCounters(userId, q) }
        : { type, items: await searchDashboards(userId, q) };

  return json(result, {
    headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
  });
};
