<script lang="ts">
  import posthog from "posthog-js";
  import { invalidateAll } from "$app/navigation";
  import { addMessageToast } from "$lib/components/ToastContainer.svelte";
  import type { getUserPendingInvitations } from "$lib/server/invitations";
  import { relativeTime } from "$lib/utils/relative-time";

  type Invitation = Awaited<
    ReturnType<typeof getUserPendingInvitations>
  >[number];

  const { invitations }: { invitations: Invitation[] } = $props();

  // Counter, dashboard and team invitations have separate ID sequences
  const key = (invitation: Invitation) =>
    `${invitation.type}-${invitation.id}`;

  let loadingKeys = $state<string[]>([]);
  let errorMessage = $state<string | null>(null);

  async function respond(
    invitation: Invitation,
    method: "POST" | "DELETE",
  ) {
    const invitationKey = key(invitation);
    loadingKeys = [...loadingKeys, invitationKey];
    errorMessage = null;

    try {
      const response = await fetch(
        `/api/invitations/${invitation.type}/${invitation.resourceId}`,
        { method },
      );
      // The server discards invitations whose sender may no longer invite people
      if (response.status === 404) {
        addMessageToast("This invitation is no longer valid.");
        await invalidateAll();
        return;
      }
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        errorMessage =
          body.error ?? body.message ?? "Failed to update the invitation.";
        return;
      }

      posthog.capture(
        method === "POST" ? "invitation_accepted" : "invitation_declined",
        {
          resource_type: invitation.type,
          resource_id: invitation.resourceId,
          role: invitation.role,
        },
      );
      await invalidateAll();
    } catch {
      errorMessage = "Network error. Please try again.";
    } finally {
      loadingKeys = loadingKeys.filter((value) => value !== invitationKey);
    }
  }
</script>

<div aria-live="polite">
  {#if errorMessage}
    <p class="mb-3 text-sm text-red-600 dark:text-red-400">{errorMessage}</p>
  {/if}
</div>

<ul class="space-y-3">
  {#each invitations as invitation (key(invitation))}
    {@const isLoading = loadingKeys.includes(key(invitation))}
    <li
      class="flex flex-col sm:flex-row sm:items-center gap-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm transition hover:shadow-md"
    >
      <div class="flex items-start gap-3 flex-1 min-w-0">
        <div
          class="flex items-center justify-center w-10 h-10 rounded-lg shrink-0 {invitation.type ===
          'counter'
            ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
            : invitation.type === 'team'
              ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
              : 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400'}"
        >
          <ion-icon
            name={invitation.type === "counter"
              ? "trending-up-outline"
              : invitation.type === "team"
                ? "people-outline"
                : "grid-outline"}
            style="font-size: 20px;"
          ></ion-icon>
        </div>
        <div class="min-w-0 flex-1">
          <p
            class="font-semibold text-slate-900 dark:text-slate-100 truncate"
          >
            {invitation.title}
          </p>
          <div
            class="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-sm text-slate-500 dark:text-slate-400"
          >
            {#if invitation.inviterUsername}
              <span>Invited by @{invitation.inviterUsername}</span>
              <span class="text-slate-300 dark:text-slate-600">·</span>
            {/if}
            <span
              class="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-700 px-2 py-0.5 text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              as {invitation.role.charAt(0).toUpperCase() +
                invitation.role.slice(1)}
            </span>
            <span class="text-slate-300 dark:text-slate-600">·</span>
            <span>{relativeTime(invitation.createdAt)}</span>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-2 shrink-0 sm:ml-auto">
        <button
          type="button"
          disabled={isLoading}
          onclick={() => respond(invitation, "POST")}
          class="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ion-icon name="checkmark-outline" style="font-size: 16px;"
          ></ion-icon>
          Accept
        </button>
        <button
          type="button"
          disabled={isLoading}
          onclick={() => respond(invitation, "DELETE")}
          class="inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-800 px-4 py-1.5 text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ion-icon name="close-outline" style="font-size: 16px;"
          ></ion-icon>
          Decline
        </button>
      </div>
    </li>
  {/each}
</ul>
