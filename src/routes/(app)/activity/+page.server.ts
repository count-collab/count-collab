import { redirect } from "@sveltejs/kit";
import { getActivityByOthers } from "$lib/server/activity";
import { getUserPendingInvitations } from "$lib/server/invitations";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals, depends }) => {
  depends("app:invitations");

  const session = await locals.auth();
  if (!session?.user?.id) {
    redirect(303, "/login?redirectTo=%2Factivity");
  }

  const [invitations, activity] = await Promise.all([
    getUserPendingInvitations(session.user.id),
    getActivityByOthers(session.user.id),
  ]);

  return { invitations, activity };
};
