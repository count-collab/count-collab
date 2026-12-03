import { isTeamRoleAtLeast } from "$lib/roles";
import {
  ANONYMOUS_COUNTER_INACTIVITY_DAYS,
  ANONYMOUS_MAX_INCREMENT,
} from "$lib/server/counter-limits";
import { getRateLimitConfig } from "$lib/server/ratelimit";
import { listUserTeams } from "$lib/server/teams";
import type { PageServerLoad } from "./$types";

type PreselectedType = "counter" | "dashboard" | "team";

export const load: PageServerLoad = async ({ url, locals }) => {
  const type = url.searchParams.get("type");
  const session = await locals.auth();
  const userId = session?.user?.id;

  const teams = userId
    ? (await listUserTeams(userId))
        .filter((team) => isTeamRoleAtLeast(team.role, "editor"))
        .map(
          ({ id, name, role, memberCount, counterCount, dashboardCount }) => ({
            id,
            name,
            role,
            memberCount,
            counterCount,
            dashboardCount,
          }),
        )
    : [];

  let preselectedType: PreselectedType | null = null;
  if (type === "counter" || type === "dashboard") preselectedType = type;
  else if (type === "team" && userId) preselectedType = "team";

  const guestCounterLimits = userId
    ? null
    : {
        ...(await getRateLimitConfig(false)),
        maxChange: ANONYMOUS_MAX_INCREMENT,
        inactivityDays: ANONYMOUS_COUNTER_INACTIVITY_DAYS,
      };

  return { preselectedType, teams, guestCounterLimits };
};
