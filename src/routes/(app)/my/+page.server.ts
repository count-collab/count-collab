import { redirect } from "@sveltejs/kit";
import {
  getOwnedCounters,
  getSharedCounters,
  getUserActionCount,
  getUserRecentActivity,
} from "$lib/server/counters";
import {
  getOwnedDashboards,
  getSharedDashboards,
} from "$lib/server/dashboards";
import {
  getFollowedCounters,
  getFollowedDashboards,
} from "$lib/server/followers";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  const session = await locals.auth();

  if (!session?.user?.id) {
    throw redirect(303, "/login");
  }

  const userId = session.user.id;

  const [
    ownedCounters,
    sharedCounters,
    ownedDashboards,
    sharedDashboards,
    followedCounters,
    followedDashboards,
    recentActivity,
    totalActions,
  ] = await Promise.all([
    getOwnedCounters(userId, 1),
    getSharedCounters(userId, 1),
    getOwnedDashboards(userId, 1),
    getSharedDashboards(userId, 1),
    getFollowedCounters(userId),
    getFollowedDashboards(userId),
    getUserRecentActivity(userId, 8),
    getUserActionCount(userId),
  ]);

  return {
    ownedCounters: { total: ownedCounters.total },
    sharedCounters: { total: sharedCounters.total },
    ownedDashboards: { total: ownedDashboards.total },
    sharedDashboards: { total: sharedDashboards.total },
    followedCounters,
    followedDashboards,
    recentActivity,
    totalActions,
  };
};
