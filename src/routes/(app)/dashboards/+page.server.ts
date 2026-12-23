import { redirect } from "@sveltejs/kit";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = ({ url }) => {
  const params = new URLSearchParams({ type: "dashboards" });
  for (const name of ["q", "sort", "page"]) {
    const value = url.searchParams.get(name);
    if (value) params.set(name, value);
  }
  redirect(301, `/browse?${params}`);
};
