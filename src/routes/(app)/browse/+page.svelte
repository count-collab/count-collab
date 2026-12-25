<script lang="ts">
  import { browser } from "$app/environment";
  import { goto } from "$app/navigation";
  import {
    BROWSE_TYPES,
    type BrowseType,
    browseHref,
    browseParams,
  } from "$lib/browse";
  import CounterTile from "$lib/components/CounterTile.svelte";
  import DashboardTile from "$lib/components/DashboardTile.svelte";
  import MetaTags from "$lib/components/MetaTags.svelte";
  import Pagination from "$lib/components/Pagination.svelte";
  import SaveCount from "$lib/components/SaveCount.svelte";
  import TileDescription from "$lib/components/TileDescription.svelte";
  import { onCounterCreated, onCounterUpdated } from "$lib/stores/counters";
  import {
    onDashboardCreated,
    onDashboardUpdated,
  } from "$lib/stores/dashboards";
  import { subscribeRoom } from "$lib/stores/socket";
  import { refreshLive } from "$lib/utils/live-refresh";
  import type { PageData } from "./$types";

  const { data }: { data: PageData } = $props();

  const typeLabels: Record<BrowseType, string> = {
    all: "All",
    counters: "Counters",
    dashboards: "Dashboards",
  };
  const sortOptions = [
    { value: "popular", label: "Popular" },
    { value: "newest", label: "Newest" },
    { value: "updated", label: "Recently updated" },
  ] as const;

  let search = $state("");
  const query = $derived(search.trim());

  // The query this field already asked for. Its results must not overwrite newer typing.
  let requested: string | null = null;

  $effect(() => {
    const loaded = data.query;
    if (loaded === requested) return;
    requested = loaded;
    search = loaded;
  });

  $effect(() => {
    const next = query;
    if (!browser || next === data.query) return;

    const timeoutId = setTimeout(() => {
      requested = next;
      goto(browseHref({ type: data.type, sort: data.sort, query: next }), {
        replaceState: true,
        noScroll: true,
        keepFocus: true,
      });
    }, 250);
    return () => clearTimeout(timeoutId);
  });

  $effect(() => {
    if (!browser) return;

    const leaveFeed = subscribeRoom("feed");
    const refreshCounters = () => {
      refreshLive("counters:list");
    };
    const refreshDashboards = () => {
      refreshLive("dashboards:list");
    };
    const unsubscribers = [
      onCounterUpdated(refreshCounters),
      onCounterCreated(refreshCounters),
      onDashboardUpdated(refreshDashboards),
      onDashboardCreated(refreshDashboards),
    ];
    return () => {
      for (const unsubscribe of unsubscribers) unsubscribe();
      leaveFeed();
    };
  });

  const isEmpty = $derived(
    data.counters.items.length === 0 && data.dashboards.items.length === 0,
  );
  const title = $derived(
    data.type === "all" ? "Browse" : `Browse ${typeLabels[data.type]}`,
  );
</script>

<MetaTags
  title="{title} | Count Collab"
  description="Explore public counters and dashboards in real time."
  path={browseHref({ type: data.type })}
/>

{#snippet sectionHeading(
  id: string,
  label: string,
  type: BrowseType,
  total: number,
)}
  <div class="mb-4 flex items-baseline justify-between gap-4">
    <h2
      {id}
      class="text-lg font-semibold text-slate-900 dark:text-slate-100"
    >
      {label}
    </h2>
    <a
      href={browseHref({ type, query: data.query })}
      class="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
      >See all {total}
      <span class="sr-only">{typeLabels[type].toLowerCase()}</span></a
    >
  </div>
{/snippet}

<div class="space-y-6">
  <header class="space-y-4">
    <div class="relative">
      <label for="browse-search" class="sr-only"
        >Search public counters and dashboards</label
      >
      <div
        class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3"
      >
        <ion-icon
          name="search-outline"
          style="font-size: 18px;"
          class="text-slate-400 dark:text-slate-500"
          aria-hidden="true"
        ></ion-icon>
      </div>
      <input
        id="browse-search"
        type="search"
        placeholder="Search by title or description"
        bind:value={search}
        class="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-400 dark:focus:ring-blue-800"
      />
    </div>

    <div class="flex flex-wrap items-center justify-between gap-3">
      <nav aria-label="Type" class="flex gap-2">
        {#each BROWSE_TYPES as type (type)}
          <a
            href={browseHref({ type, query, sort: data.sort })}
            data-sveltekit-noscroll
            aria-current={data.type === type ? "page" : undefined}
            class="inline-flex h-9 items-center rounded-full border px-4 text-sm font-medium transition-colors {data.type ===
            type
              ? 'border-blue-600 bg-blue-600 text-white'
              : 'border-slate-300 text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800'}"
          >
            {typeLabels[type]}
          </a>
        {/each}
      </nav>

      <!-- Keeps its space when hidden, so switching type moves nothing -->
      <nav
        aria-label="Sort counters"
        class="flex h-9 items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
        class:invisible={data.type !== "counters"}
      >
        {#each sortOptions as option (option.value)}
          <a
            href={browseHref({ type: "counters", query, sort: option.value })}
            data-sveltekit-noscroll
            aria-current={data.sort === option.value ? "true" : undefined}
            class="flex h-7 items-center whitespace-nowrap rounded-md px-2 text-sm font-medium transition sm:px-3 {data.sort ===
            option.value
              ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-100'
              : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'}"
          >
            {option.label}
          </a>
        {/each}
      </nav>
    </div>
  </header>

  {#if isEmpty}
    <div
      class="rounded-lg border border-dashed border-slate-300 p-8 text-center text-slate-600 dark:border-slate-600 dark:text-slate-400"
    >
      {#if data.query}
        Nothing public matches "<span class="font-semibold">{data.query}</span
        >".
        <a
          href={browseHref({ type: data.type, sort: data.sort })}
          class="text-blue-600 dark:text-blue-400">Clear search</a
        >
      {:else}
        Nothing public here yet.
        <a href="/create" class="text-blue-600 dark:text-blue-400"
          >Create something</a
        > to get started.
      {/if}
    </div>
  {/if}

  {#if data.counters.items.length > 0}
    <section
      aria-labelledby={data.type === "all" ? "browse-counters" : undefined}
      aria-label={data.type === "all" ? undefined : "Counters"}
    >
      {#if data.type === "all"}
        {@render sectionHeading(
          "browse-counters",
          data.query ? "Counters" : "Popular counters",
          "counters",
          data.counters.total,
        )}
      {/if}
      <div
        class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        {#each data.counters.items as counter (counter.id)}
          <CounterTile {counter} canCount={false} source="browse">
            {#snippet details()}
              <TileDescription description={counter.description} />
            {/snippet}
          </CounterTile>
        {/each}
      </div>
    </section>
  {/if}

  {#if data.dashboards.items.length > 0}
    <section
      aria-labelledby={data.type === "all" ? "browse-dashboards" : undefined}
      aria-label={data.type === "all" ? undefined : "Dashboards"}
      class={data.type === "all" ? "pt-4" : ""}
    >
      {#if data.type === "all"}
        {@render sectionHeading(
          "browse-dashboards",
          "Dashboards",
          "dashboards",
          data.dashboards.total,
        )}
      {/if}
      <div
        class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        {#each data.dashboards.items as dashboard (dashboard.id)}
          <DashboardTile {dashboard}>
            {#snippet details()}
              <div class="flex items-center gap-2">
                <SaveCount count={dashboard.followerCount} />
                <div class="min-w-0 flex-1">
                  <TileDescription description={dashboard.description} />
                </div>
              </div>
            {/snippet}
          </DashboardTile>
        {/each}
      </div>
    </section>
  {/if}

  <Pagination
    page={data.page}
    totalPages={data.totalPages}
    baseUrl="/browse"
    extraParams={browseParams({
      type: data.type,
      query: data.query,
      sort: data.sort,
    })}
  />
</div>
