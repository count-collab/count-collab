<script lang="ts">
  import InvitationList from "$lib/components/InvitationList.svelte";
  import MetaTags from "$lib/components/MetaTags.svelte";
  import { counterUrl } from "$lib/counter";
  import type { ActivityGroup } from "$lib/server/activity";
  import { relativeTime } from "$lib/utils/relative-time";
  import type { PageData } from "./$types";

  const { data }: { data: PageData } = $props();

  function actor(group: ActivityGroup): string {
    if (group.userId === null) return group.changes === 1 ? "A guest" : "Guests";
    return group.username ? `@${group.username}` : "Someone";
  }
</script>

<MetaTags
  title="Activity | Count Collab"
  description="Your invitations and what others did on your counters."
  path="/activity"
/>

<div class="mx-auto w-full max-w-3xl space-y-8">
  <h1 class="text-3xl font-bold text-slate-900 dark:text-slate-100">
    Activity
  </h1>

  {#if data.invitations.length > 0}
    <section aria-labelledby="invitations-heading">
      <h2
        id="invitations-heading"
        class="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100"
      >
        Invitations
      </h2>
      <InvitationList invitations={data.invitations} />
    </section>
  {/if}

  {#if data.activity.length > 0}
    <section aria-labelledby="updates-heading">
      <h2
        id="updates-heading"
        class="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100"
      >
        On your counters
      </h2>
      <ul
        class="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white dark:divide-slate-700 dark:border-slate-700 dark:bg-slate-800"
      >
        {#each data.activity as group (`${group.counterId}-${group.userId}-${group.lastChangedAt.getTime()}`)}
          <li class="relative px-4 py-3 text-sm">
            <p class="text-slate-700 dark:text-slate-300">
              <span class="font-medium text-slate-900 dark:text-slate-100"
                >{actor(group)}</span
              >
              counted {group.changes === 1
                ? "once"
                : `${group.changes.toLocaleString("en-US")} times`} on
              <a
                href={counterUrl(group.counterId, group.counterTitle)}
                class="break-words font-medium text-blue-600 after:absolute after:inset-0 hover:underline dark:text-blue-400"
                >{group.counterTitle}</a
              >
            </p>
            <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {relativeTime(group.lastChangedAt)}
            </p>
          </li>
        {/each}
      </ul>
    </section>
  {:else if data.invitations.length === 0}
    <div
      class="rounded-xl border border-dashed border-slate-300 p-10 text-center dark:border-slate-600"
    >
      <ion-icon
        name="notifications-outline"
        style="font-size: 40px;"
        class="text-slate-300 dark:text-slate-600"
        aria-hidden="true"
      ></ion-icon>
      <p class="mt-3 font-medium text-slate-700 dark:text-slate-300">
        Nothing new yet
      </p>
      <p class="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
        Invitations appear here, along with what other people count on your
        counters.
      </p>
    </div>
  {/if}
</div>
