<script lang="ts">
  import { signOut } from "@auth/sveltekit/client";
  import MetaTags from "$lib/components/MetaTags.svelte";
  import type { PageData } from "./$types";

  const { data }: { data: PageData } = $props();

  const user = $derived(data.session?.user);
  const stats = $derived([
    { label: "Times counted", value: data.stats.actions },
    { label: "Counters owned", value: data.stats.counters },
    { label: "Dashboards owned", value: data.stats.dashboards },
    { label: "Saved", value: data.stats.saved },
  ]);

  const rowClass =
    "flex min-h-12 w-full items-center gap-3 px-4 text-left text-sm font-medium transition-colors";
</script>

<MetaTags
  title="Me | Count Collab"
  description="Your profile, stats and settings."
  path="/me"
/>

<div class="mx-auto w-full max-w-3xl space-y-6">
  <header class="flex items-center gap-4">
    {#if user?.image}
      <img src={user.image} alt="" class="h-16 w-16 shrink-0 rounded-full" />
    {:else}
      <div
        class="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-blue-100 text-2xl font-bold uppercase text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
        aria-hidden="true"
      >
        {(user?.username ?? "?")[0]}
      </div>
    {/if}
    <h1
      class="min-w-0 flex-1 truncate text-2xl font-bold text-slate-900 dark:text-slate-100"
    >
      @{user?.username ?? "me"}
    </h1>
    <a
      href="/settings"
      aria-label="Settings"
      class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:text-slate-400 dark:hover:bg-slate-800"
    >
      <ion-icon
        name="settings-outline"
        style="font-size: 24px;"
        aria-hidden="true"
      ></ion-icon>
    </a>
  </header>

  <dl class="grid grid-cols-2 gap-3 sm:grid-cols-4">
    {#each stats as stat (stat.label)}
      <div
        class="flex flex-col-reverse rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800"
      >
        <dt class="text-xs text-slate-500 dark:text-slate-400">{stat.label}</dt>
        <dd
          class="text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100"
        >
          {stat.value.toLocaleString("en-US")}
        </dd>
      </div>
    {/each}
  </dl>

  <div
    class="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-700 dark:border-slate-700 dark:bg-slate-800"
  >
    {#if data.isAdmin}
      <a
        href="/admin"
        class="{rowClass} text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700"
      >
        <ion-icon
          name="shield-outline"
          style="font-size: 18px;"
          aria-hidden="true"
        ></ion-icon>
        Admin
      </a>
    {/if}
    <button
      type="button"
      onclick={() => signOut()}
      class="{rowClass} text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
    >
      <ion-icon
        name="log-out-outline"
        style="font-size: 18px;"
        aria-hidden="true"
      ></ion-icon>
      Sign out
    </button>
  </div>
</div>
