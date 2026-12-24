<script lang="ts">
  import { browser } from "$app/environment";
  import { browseHref } from "$lib/browse";
  import {
    COLLECTION_TABS,
    type CollectionCounter,
    type CollectionDashboard,
    type CollectionFilter,
    type CollectionTab,
    collectionHref,
    collectionParams,
  } from "$lib/collection";
  import CounterTile from "$lib/components/CounterTile.svelte";
  import Pagination from "$lib/components/Pagination.svelte";
  import TileDescription from "$lib/components/TileDescription.svelte";
  import type { PublicCounter } from "$lib/db/schema";
  import type { UserTeam } from "$lib/server/teams";
  import { onCounterCreated } from "$lib/stores/counters";
  import { onDashboardCreated, onDashboardUpdated } from "$lib/stores/dashboards";
  import { refreshLive } from "$lib/utils/live-refresh";
  import CounterItem from "./CounterItem.svelte";
  import DashboardItem from "./DashboardItem.svelte";
  import TeamList from "./TeamList.svelte";

  type Props = {
    tab: CollectionTab;
    filter: CollectionFilter;
    counters: CollectionCounter[];
    dashboards: CollectionDashboard[];
    teams: UserTeam[];
    hasShared: boolean;
    page: number;
    totalPages: number;
    /** Only filled when the user has nothing in their collection yet. */
    popularCounters: PublicCounter[];
    isNew: boolean;
  };

  const {
    tab,
    filter,
    counters,
    dashboards,
    teams,
    hasShared,
    page,
    totalPages,
    popularCounters,
    isNew,
  }: Props = $props();

  const tabInfo: Record<CollectionTab, { label: string; icon: string }> = {
    counters: { label: "Counters", icon: "pulse-outline" },
    dashboards: { label: "Dashboards", icon: "apps-outline" },
    teams: { label: "Teams", icon: "people-outline" },
  };

  const filters = $derived([
    { value: "all", label: "All" },
    { value: "owned", label: "Owned" },
    ...(hasShared || filter === "shared"
      ? [{ value: "shared", label: "Shared" }]
      : []),
    { value: "saved", label: "Saved" },
    ...teams.map((team) => ({ value: team.id, label: team.name })),
  ]);

  const isEmpty = $derived(
    tab === "counters" ? counters.length === 0 : dashboards.length === 0,
  );
  const singular = $derived(tab === "counters" ? "counter" : "dashboard");

  $effect(() => {
    if (!browser) return;

    const refresh = () => {
      refreshLive("home:collection");
    };
    const unsubscribers = [
      onCounterCreated(refresh),
      onDashboardCreated(refresh),
      onDashboardUpdated(refresh),
    ];
    return () => {
      for (const unsubscribe of unsubscribers) unsubscribe();
    };
  });
</script>

<h1 class="sr-only">Home</h1>

<nav
  aria-label="Your collection"
  class="mb-4 flex gap-1 border-b border-slate-200 dark:border-slate-700"
>
  {#each COLLECTION_TABS as value (value)}
    <a
      href={collectionHref(value)}
      data-sveltekit-noscroll
      aria-current={tab === value ? "page" : undefined}
      class="-mb-px inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 border-b-2 px-2 text-sm font-medium transition-colors sm:flex-none sm:px-4 {tab ===
      value
        ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
        : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'}"
    >
      <ion-icon
        name={tabInfo[value].icon}
        class="max-[359px]:hidden"
        style="font-size: 16px;"
        aria-hidden="true"
      ></ion-icon>
      {tabInfo[value].label}
    </a>
  {/each}
</nav>

{#if tab === "teams"}
  <TeamList {teams} />
{:else if isNew}
  <section
    class="rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-10 text-center dark:border-slate-600 dark:bg-slate-800/60"
  >
    <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100">
      Create your first counter
    </h2>
    <p class="mx-auto mt-2 max-w-md text-slate-600 dark:text-slate-400">
      Give it a name, share the link and count together. Your counters,
      dashboards and teams will appear here.
    </p>
    <a
      href="/create?type=counter"
      class="btn btn-primary mt-5"
    >
      Create counter
    </a>
  </section>

  {#if popularCounters.length > 0}
    <section aria-labelledby="popular-heading" class="mt-10">
      <h2
        id="popular-heading"
        class="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100"
      >
        Popular right now
      </h2>
      <div
        class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        {#each popularCounters as counter (counter.id)}
          <CounterTile {counter} canCount={false} source="home">
            {#snippet details()}
              <TileDescription description={counter.description} />
            {/snippet}
          </CounterTile>
        {/each}
      </div>
    </section>
  {/if}
{:else}
  <nav
    aria-label="Filter {tab}"
    class="filters -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0"
  >
    {#each filters as option (option.value)}
      <a
        href={collectionHref(tab, option.value)}
        data-sveltekit-noscroll
        aria-current={filter === option.value ? "true" : undefined}
        class="inline-flex h-9 max-w-48 shrink-0 items-center rounded-full border px-4 text-sm font-medium transition-colors {filter ===
        option.value
          ? 'border-blue-600 bg-blue-600 text-white'
          : 'border-slate-300 text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800'}"
      >
        <span class="truncate">{option.label}</span>
      </a>
    {/each}
  </nav>

  {#if isEmpty}
    <div
      class="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-600 dark:text-slate-400"
    >
      {#if filter === "saved"}
        <p>Save a {singular} to find it here again.</p>
        <a
          href={browseHref({ type: tab })}
          class="mt-2 inline-block font-medium text-blue-600 hover:underline dark:text-blue-400"
          >Browse public {tab}</a
        >
      {:else if filter === "all" || filter === "owned"}
        <p>No {tab} yet.</p>
        <a
          href="/create?type={singular}"
          class="mt-2 inline-block font-medium text-blue-600 hover:underline dark:text-blue-400"
          >Create a {singular}</a
        >
      {:else}
        <p>No {tab} here yet.</p>
      {/if}
    </div>
  {:else}
    <ul class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {#if tab === "counters"}
        {#each counters as counter (counter.id)}
          <CounterItem {counter} />
        {/each}
      {:else}
        {#each dashboards as dashboard (dashboard.id)}
          <DashboardItem {dashboard} />
        {/each}
      {/if}
    </ul>
    <div class="mt-6">
      <Pagination
        {page}
        {totalPages}
        baseUrl="/home"
        extraParams={collectionParams(tab, filter)}
      />
    </div>
  {/if}
{/if}

<style>
  .filters {
    scrollbar-width: none;
  }
  .filters::-webkit-scrollbar {
    display: none;
  }
</style>
