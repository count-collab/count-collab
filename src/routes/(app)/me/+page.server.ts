import { redirect } from "@sveltejs/kit";
import {
  countCollectionCounters,
  countCollectionDashboards,
} from "$lib/server/collection";
import { getUserActionCount } from "$lib/server/counters";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  const session = await locals.auth();
  if (!session?.user?.id) {
    redirect(303, "/login?redirectTo=%2Fme");
  }

  const userId = session.user.id;
  const [actions, counters, dashboards, savedCounters, savedDashboards] =
    await Promise.all([
      getUserActionCount(userId),
      countCollectionCounters(userId, "owned"),
      countCollectionDashboards(userId, "owned"),
      countCollectionCounters(userId, "saved"),
      countCollectionDashboards(userId, "saved"),
    ]);

  return {
    stats: { actions, counters, dashboards, saved: savedCounters + savedDashboards },
  };
};
