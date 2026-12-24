import { redirect } from "@sveltejs/kit";
import { collectionHref } from "$lib/collection";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ locals }) => {
  const target = collectionHref("dashboards");
  const session = await locals.auth();
  if (!session?.user) {
    redirect(303, `/login?redirectTo=${encodeURIComponent(target)}`);
  }

  redirect(307, target);
};
