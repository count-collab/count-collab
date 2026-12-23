import { parseBrowseSort, parseBrowseType } from "$lib/browse";
import { listPublicCounters } from "$lib/server/counters";
import { listPublicDashboards } from "$lib/server/dashboards";
import type { PageServerLoad } from "./$types";

const PER_PAGE = 16;
const PER_SECTION = 8;

export const load: PageServerLoad = async ({ depends, url }) => {
  depends("counters:list");
  depends("dashboards:list");

  const type = parseBrowseType(url.searchParams.get("type"));
  const sort = parseBrowseSort(url.searchParams.get("sort"));
  const query = (url.searchParams.get("q") ?? "").trim().slice(0, 80);
  const page = Math.max(
    1,
    Math.trunc(Number(url.searchParams.get("page"))) || 1,
  );

  const limit = type === "all" ? PER_SECTION : PER_PAGE;
  const offset = type === "all" ? 0 : (page - 1) * PER_PAGE;
  const none = { items: [], total: 0 };

  const [counters, dashboards] = await Promise.all([
    type === "dashboards"
      ? none
      : listPublicCounters(
          limit,
          query,
          offset,
          type === "counters" ? sort : "popular",
        ),
    type === "counters" ? none : listPublicDashboards(limit, query, offset),
  ]);

  const total = type === "dashboards" ? dashboards.total : counters.total;

  return {
    type,
    sort,
    query,
    counters,
    dashboards,
    page,
    totalPages:
      type === "all" ? 1 : Math.max(1, Math.ceil(total / PER_PAGE)),
  };
};
