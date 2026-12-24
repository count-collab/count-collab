<script lang="ts">
  import { browser } from "$app/environment";
  import CounterTile from "$lib/components/CounterTile.svelte";
  import RollingNumber from "$lib/components/RollingNumber.svelte";
  import TileDescription from "$lib/components/TileDescription.svelte";
  import type { PublicCounter } from "$lib/db/schema";
  import {
    onCounterCreated,
    onCounterUpdated,
    onStatsUpdated,
  } from "$lib/stores/counters";
  import { subscribeRoom } from "$lib/stores/socket";
  import { refreshLive } from "$lib/utils/live-refresh";

  type VisitorData = {
    popularCounters: PublicCounter[];
    recentlyCreated: PublicCounter[];
    recentlyUpdated: PublicCounter[];
    globalSum: number;
    counterCount: number;
  };

  const { data }: { data: VisitorData } = $props();

  const popularSlice = $derived(data.popularCounters.slice(0, 12));

  let scrollY = $state(0);
  let heroEl: HTMLElement | undefined = $state();
  let heroHeight = $state(600);

  // Scroll progress 0→1 as hero scrolls out of view
  const scrollProgress = $derived(Math.min(scrollY / heroHeight, 1));

  $effect(() => {
    if (!browser || !heroEl) return;
    heroHeight = heroEl.offsetHeight;
  });

  // Private-counter actions bump the total locally until the next load replaces it
  let liveActions = $state(0);
  const globalSum = $derived(data.globalSum + liveActions);
  $effect(() => {
    data.globalSum;
    liveActions = 0;
  });

  $effect(() => {
    if (!browser) return;

    const leaveFeed = subscribeRoom("feed");
    const unsubUpdate = onCounterUpdated(() => {
      refreshLive("counters:list");
    });

    const unsubCreated = onCounterCreated(() => {
      refreshLive("counters:list");
    });
    const unsubStats = onStatsUpdated(() => {
      liveActions += 1;
    });

    return () => {
      unsubUpdate();
      unsubCreated();
      unsubStats();
      leaveFeed();
    };
  });
</script>

<svelte:window bind:scrollY />

<div class="relative pb-16">
  <!-- Page-wide background orbs with ambient drift + scroll parallax -->
  <div
    class="pointer-events-none absolute top-0 left-0 h-[500px] w-[500px] rounded-full bg-blue-400/20 dark:bg-blue-500/10 blur-[120px] animate-orb-drift-1"
    style="translate: 0 {scrollY * 0.15}px"
    aria-hidden="true"
  ></div>
  <div
    class="pointer-events-none absolute top-[40%] right-0 h-[400px] w-[400px] rounded-full bg-indigo-400/15 dark:bg-indigo-500/10 blur-[120px] animate-orb-drift-2"
    style="translate: 0 {scrollY * -0.1}px"
    aria-hidden="true"
  ></div>

  <section
    bind:this={heroEl}
    class="full-bleed text-center flex flex-col items-center justify-center px-4 -mt-5 pt-14 md:-mt-8 md:pt-20 pb-12 lg:pt-22 lg:pb-14"
  >
    <div
      class="flex flex-col items-center"
      style="opacity: {1 -
        scrollProgress * 0.6}; transform: translateY({scrollY * 0.25}px)"
    >
      <h1
        class="hero-stagger text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 leading-tight"
        style="animation-delay: 50ms"
      >
        Count together,
        <span
          class="bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent"
        >
          in real time
        </span>
      </h1>
      <div
        class="hero-stagger mt-8 flex flex-col items-center gap-1"
        style="animation-delay: 100ms"
      >
        <p
          class="text-5xl sm:text-7xl font-extrabold text-blue-600 dark:text-blue-400"
        >
          <RollingNumber value={globalSum} />
        </p>
        <p
          class="text-base text-slate-500 dark:text-slate-400 text-center inline-flex items-center justify-center gap-1 w-full"
        >
          across <span class="font-semibold inline-flex items-center"
            ><RollingNumber value={data.counterCount} /></span
          > counters
        </p>
      </div>

      <div
        class="hero-stagger mt-8 flex flex-wrap gap-4 justify-center"
        style="animation-delay: 200ms"
      >
        <a
          href="/create?type=counter"
          class="group inline-flex items-center gap-2 rounded-xl bg-blue-600 px-7 py-3.5 text-white font-semibold shadow-lg shadow-blue-600/25 transition-all hover:bg-blue-700 hover:shadow-xl hover:shadow-blue-600/30 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          Create Counter
          <span
            class="inline-block transition-transform group-hover:translate-x-0.5"
            >&rarr;</span
          >
        </a>
        <a
          href="/browse?type=counters"
          class="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-7 py-3.5 font-semibold text-slate-700 dark:text-slate-300 shadow-sm transition-all hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
        >
          Browse Counters
        </a>
      </div>
    </div>
  </section>

  {#if data.popularCounters.length > 0}
    <section
      aria-labelledby="popular-counters-heading"
      class="relative z-10 mt-16 border-t border-slate-200 dark:border-slate-700 pt-10"
    >
      <div class="flex items-center gap-3 mb-6">
        <h2
          id="popular-counters-heading"
          class="text-lg font-semibold text-slate-600 dark:text-slate-400"
        >
          Popular Counters
        </h2>
        <a
          href="/browse?type=counters"
          class="group flex items-center gap-1 text-sm text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 transition"
        >
          Explore popular
          <span
            class="inline-block transition-transform group-hover:translate-x-0.5"
            >&rarr;</span
          >
        </a>
      </div>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {#each popularSlice as counter, i (counter.id)}
          <div class="animate-fade-up" style="animation-delay: {i * 60}ms">
            <CounterTile {counter} canCount={false} source="home">
              {#snippet details()}
                <TileDescription description={counter.description} />
              {/snippet}
            </CounterTile>
          </div>
        {/each}
      </div>
    </section>
  {:else}
    <section
      class="rounded-2xl border border-dashed border-slate-300 dark:border-slate-600 bg-white/60 dark:bg-slate-800/60 p-12 text-center"
    >
      <div
        class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900"
      >
        <ion-icon
          name="add-circle-outline"
          style="font-size: 32px; color: rgb(37 99 235);"
          aria-hidden="true"
        ></ion-icon>
      </div>
      <h3 class="text-lg font-semibold text-slate-900 dark:text-slate-100">
        No counters yet
      </h3>
      <p class="mt-1 text-slate-500 dark:text-slate-400">
        Be the first to create one and start counting together.
      </p>
      <a
        href="/create?type=counter"
        class="btn btn-primary mt-5"
      >
        Create Counter
      </a>
    </section>
  {/if}

  {#if data.recentlyCreated.length > 0}
    <section
      aria-labelledby="recently-created-heading"
      class="relative z-10 mt-16 border-t border-slate-200 dark:border-slate-700 pt-10"
    >
      <div class="flex items-center gap-3 mb-6">
        <h2
          id="recently-created-heading"
          class="text-lg font-semibold text-slate-600 dark:text-slate-400"
        >
          Recently Created
        </h2>
        <a
          href="/browse?type=counters&sort=newest"
          class="group flex items-center gap-1 text-sm text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 transition"
        >
          See newest
          <span
            class="inline-block transition-transform group-hover:translate-x-0.5"
            >&rarr;</span
          >
        </a>
      </div>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {#each data.recentlyCreated as counter, i (counter.id)}
          <div class="animate-fade-up" style="animation-delay: {i * 60}ms">
            <CounterTile {counter} canCount={false} source="home">
              {#snippet details()}
                <TileDescription description={counter.description} />
              {/snippet}
            </CounterTile>
          </div>
        {/each}
      </div>
    </section>
  {/if}

  {#if data.recentlyUpdated.length > 0}
    <section
      aria-labelledby="recently-updated-heading"
      class="relative z-10 mt-16 border-t border-slate-200 dark:border-slate-700 pt-10"
    >
      <div class="flex items-center gap-3 mb-6">
        <h2
          id="recently-updated-heading"
          class="text-lg font-semibold text-slate-600 dark:text-slate-400"
        >
          Recently Updated
        </h2>
        <a
          href="/browse?type=counters&sort=updated"
          class="group flex items-center gap-1 text-sm text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 transition"
        >
          See latest activity
          <span
            class="inline-block transition-transform group-hover:translate-x-0.5"
            >&rarr;</span
          >
        </a>
      </div>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {#each data.recentlyUpdated as counter, i (counter.id)}
          <div class="animate-fade-up" style="animation-delay: {i * 60}ms">
            <CounterTile {counter} canCount={false} source="home">
              {#snippet details()}
                <TileDescription description={counter.description} />
              {/snippet}
            </CounterTile>
          </div>
        {/each}
      </div>
    </section>
  {/if}
</div>
