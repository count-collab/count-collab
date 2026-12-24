import { invalidate, invalidateAll } from "$app/navigation";
import { navigating } from "$app/state";

/**
 * Reload data after a change that happened in the background. SvelteKit lets an
 * invalidation cancel a navigation in progress, which would swallow the user's tap,
 * so this waits for the navigation first.
 */
export async function refreshLive(dependency?: string): Promise<void> {
  await navigating.complete?.catch(() => {});
  await (dependency ? invalidate(dependency) : invalidateAll());
}
