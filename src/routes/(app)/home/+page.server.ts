import { parseCollectionFilter, parseCollectionTab } from "$lib/collection";
import {
  countCollectionCounters,
  countCollectionDashboards,
  listCollectionCounters,
  listCollectionDashboards,
} from "$lib/server/collection";
import {
  getCounterCount,
  getGlobalActionCount,
  listPublicCounters,
  listRecentlyCreatedCounters,
  listRecentlyUpdatedCounters,
} from "$lib/server/counters";
import { listUserTeams } from "$lib/server/teams";
import type { PageServerLoad } from "./$types";

const NEW_USER_SUGGESTIONS = 8;

async function loadVisitor() {
  const [popular, recentlyCreated, recentlyUpdated, globalSum, counterCount] =
    await Promise.all([
      listPublicCounters(12),
      listRecentlyCreatedCounters(12),
      listRecentlyUpdatedCounters(12),
      getGlobalActionCount(),
      getCounterCount(),
    ]);

  return {
    popularCounters: popular.items,
    recentlyCreated,
    recentlyUpdated,
    globalSum,
    counterCount,
  };
}

async function loadCollection(userId: string, params: URLSearchParams) {
  const tab = parseCollectionTab(params.get("tab"));
  const requestedPage = Math.trunc(Number(params.get("page"))) || 1;
  const teams = await listUserTeams(userId);
  const filter = parseCollectionFilter(
    params.get("filter"),
    teams.map((team) => team.id),
  );

  const [counters, dashboards, sharedCount] = await Promise.all([
    tab === "counters"
      ? listCollectionCounters(userId, filter, requestedPage)
      : null,
    tab === "dashboards"
      ? listCollectionDashboards(userId, filter, requestedPage)
      : null,
    tab === "counters"
      ? countCollectionCounters(userId, "shared")
      : tab === "dashboards"
        ? countCollectionDashboards(userId, "shared")
        : 0,
  ]);

  const current = counters ?? dashboards;
  const isNew =
    teams.length === 0 &&
    !current?.total &&
    (await countCollectionCounters(userId)) === 0 &&
    (await countCollectionDashboards(userId)) === 0;

  return {
    tab,
    filter,
    counters: counters?.items ?? [],
    dashboards: dashboards?.items ?? [],
    teams,
    hasShared: sharedCount > 0,
    page: current?.page ?? 1,
    totalPages: current?.totalPages ?? 1,
    isNew,
    popularCounters: isNew
      ? (await listPublicCounters(NEW_USER_SUGGESTIONS)).items
      : [],
  };
}

export const load: PageServerLoad = async ({ depends, parent, url }) => {
  const { session } = await parent();
  const userId = session?.user?.id;

  if (userId) {
    depends("home:collection");
    return {
      collection: await loadCollection(userId, url.searchParams),
      visitor: null,
    };
  }

  depends("counters:list");
  return { collection: null, visitor: await loadVisitor() };
};
