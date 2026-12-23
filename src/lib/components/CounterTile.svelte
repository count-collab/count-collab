<script lang="ts">
  import posthog from "posthog-js";
  import { onDestroy, type Snippet } from "svelte";
  import { browser } from "$app/environment";
  import RollingNumber from "$lib/components/RollingNumber.svelte";
  import { counterUrl, countWidthEm } from "$lib/counter";
  import type { CounterMode, CounterVisibilityMode } from "$lib/db/schema";
  import { onCounterUpdated } from "$lib/stores/counters";
  import { rateLimit } from "$lib/stores/ratelimit";
  import { subscribeRoom } from "$lib/stores/socket";

  type Props = {
    counter: {
      id: string;
      title: string;
      count: number;
      visibilityMode: CounterVisibilityMode;
      counterMode: CounterMode;
    };
    canCount: boolean;
    /** Where the tile is shown, for analytics only. */
    source: "home" | "dashboard" | "team";
    /** Offer − next to + on counters that go both ways. */
    bothDirections?: boolean;
    /** Allow a bigger number where the layout has room. */
    large?: boolean;
    /** Turns off the link and counting, e.g. while arranging a dashboard. */
    inactive?: boolean;
    details?: Snippet;
    controls?: Snippet;
  };

  const {
    counter,
    canCount,
    source,
    bothDirections = false,
    large = false,
    inactive = false,
    details,
    controls,
  }: Props = $props();

  // Overridden by live updates until the next load brings a new value
  let count = $derived(counter.count);
  let isCounting = $state(false);
  let lastDelta = $state(1);
  let errorMessage = $state<string | null>(null);
  let privateWait = $state(0);
  let privateTimer: ReturnType<typeof setInterval> | undefined;

  const isPrivate = $derived(counter.visibilityMode === "private");
  const directions = $derived.by(() => {
    if (counter.counterMode === "decrement_only") return [-1];
    return counter.counterMode === "both" && bothDirections ? [-1, 1] : [1];
  });
  const route = $derived(`/api/counters/${counter.id}`);

  // Public counters share one cooldown per network, private counters each have their own
  const isWaiting = $derived(isPrivate ? privateWait > 0 : $rateLimit.isLimited);
  const waitSeconds = $derived.by(() => {
    if (isPrivate) return privateWait;
    return $rateLimit.isLimited && $rateLimit.route === route
      ? $rateLimit.retryAfterSeconds
      : 0;
  });

  function startWait(seconds: number) {
    if (seconds <= 0) return;
    if (!isPrivate) {
      rateLimit.setLimit(route, seconds);
      return;
    }
    privateWait = seconds;
    clearInterval(privateTimer);
    privateTimer = setInterval(() => {
      privateWait -= 1;
      if (privateWait <= 0) clearInterval(privateTimer);
    }, 1000);
  }

  onDestroy(() => clearInterval(privateTimer));

  async function changeCount(delta: number) {
    if (isCounting || isWaiting) return;
    isCounting = true;
    errorMessage = null;
    lastDelta = delta;
    const previous = count;
    count = previous + delta;

    try {
      const response = await fetch(route, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: delta }),
      });
      const body = await response.json().catch(() => ({}));

      if (!response.ok) count = previous;
      if (response.status === 429) {
        startWait(body.retryAfterSeconds ?? 5);
        return;
      }
      if (!response.ok) {
        errorMessage = body.error ?? body.message ?? "Failed to count.";
        return;
      }

      count = body.count;
      startWait(body.cooldownSeconds ?? 0);
      posthog.capture("counter_incremented", {
        counter_id: counter.id,
        delta,
        new_count: body.count,
        source,
      });
    } catch {
      count = previous;
      errorMessage = "Network error. Please try again.";
    } finally {
      isCounting = false;
    }
  }

  $effect(() => {
    if (!browser) return;

    const { id } = counter;
    const leaveRoom = subscribeRoom("counter", id);
    const unsubscribe = onCounterUpdated((payload) => {
      if (payload.counterId === id) count = payload.count;
    });

    return () => {
      unsubscribe();
      leaveRoom();
    };
  });
</script>

<div
  class="root relative flex h-full flex-col justify-center rounded-xl border border-slate-200/80 bg-white/80 p-4 shadow-sm transition-colors dark:border-slate-700/80 dark:bg-slate-800/80 {inactive
    ? ''
    : 'hover:border-blue-300 focus-within:border-blue-300 dark:hover:border-blue-500 dark:focus-within:border-blue-500'}"
>
  <div class="tile flex items-center gap-3">
    <div class="text min-w-0 flex-1">
      <p
        class="count leading-none font-extrabold text-blue-600 dark:text-blue-400"
        class:large
        style="--count-width: {countWidthEm(count)}"
      >
        <RollingNumber value={count} />
      </p>
      <a
        href={counterUrl(counter.id, counter.title)}
        draggable={inactive ? "false" : undefined}
        title={counter.title}
        class="mt-1.5 block truncate font-semibold text-slate-900 after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-blue-500 dark:text-slate-100 {inactive
          ? 'pointer-events-none'
          : ''}"
      >
        {counter.title}
      </a>
      <div aria-live="polite">
        {#if errorMessage}
          <p class="text-xs text-red-600 dark:text-red-400">{errorMessage}</p>
        {/if}
      </div>
      {#if !errorMessage}
        {@render details?.()}
      {/if}
    </div>

    {#if canCount && !inactive}
      <div class="buttons relative z-10 flex shrink-0 gap-2">
        {#each directions as delta (delta)}
          <button
            type="button"
            onclick={() => changeCount(delta)}
            disabled={isCounting || isWaiting}
            aria-label={delta > 0
              ? `Add one to ${counter.title}`
              : `Subtract one from ${counter.title}`}
            class="inline-flex h-12 w-12 items-center justify-center rounded-full transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 {delta <
              0 && directions.length > 1
              ? 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-700/60 dark:text-slate-300 dark:hover:bg-slate-700'
              : 'bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400 dark:hover:bg-blue-900/60'}"
          >
            {#if waitSeconds > 0 && delta === lastDelta}
              <span class="text-sm font-semibold tabular-nums"
                >{waitSeconds}s</span
              >
            {:else}
              <ion-icon
                name={delta > 0 ? "add-outline" : "remove-outline"}
                style="font-size: 26px;"
                aria-hidden="true"
              ></ion-icon>
            {/if}
          </button>
        {/each}
      </div>
    {/if}
  </div>

  {@render controls?.()}
</div>

<style>
  .root,
  .text {
    container-type: inline-size;
  }
  .count {
    --count-size: 1.5rem;
    font-size: min(var(--count-size), calc(100cqi / var(--count-width)));
  }

  @media (min-width: 640px) {
    .large {
      --count-size: 2.75rem;
    }
  }

  /* Narrow dashboard columns: stack the buttons, then move them below the text */
  @container (max-width: 17rem) {
    .buttons {
      flex-direction: column-reverse;
    }
  }
  @container (max-width: 11rem) {
    .tile {
      flex-direction: column;
      align-items: stretch;
    }
    .text {
      flex: none;
    }
    .buttons {
      flex-direction: row;
      justify-content: flex-end;
    }
  }
</style>
