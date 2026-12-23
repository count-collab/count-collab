<script lang="ts">
  import { fade } from "svelte/transition";
  import { browser } from "$app/environment";
  import { counterUrl } from "$lib/counter";
  import type { PublicCounter } from "$lib/db/schema";
  import { onCounterUpdated } from "$lib/stores/counters";
  import { subscribeRoom } from "$lib/stores/socket";
  import RollingNumber from "./RollingNumber.svelte";
  import Sparkline from "./Sparkline.svelte";

  type Props = {
    counter: PublicCounter;
  };

  const { counter }: Props = $props();

  let activateTimeout = $state<ReturnType<typeof setTimeout> | null>(null);
  let isActive = $state(false);

  let lastAction = $state<{ username: string; amount: number } | null>(null);
  let lastActionTimeout = $state<ReturnType<typeof setTimeout> | null>(null);

  function showLastAction(username: string | null | undefined, amount = 1) {
    const displayName = username || "Anonymous";
    if (lastActionTimeout) clearTimeout(lastActionTimeout);
    lastAction = { username: displayName, amount };
    lastActionTimeout = setTimeout(() => {
      lastAction = null;
      lastActionTimeout = null;
    }, 350);
  }

  function activate() {
    if (isActive) return;
    activateTimeout = setTimeout(() => {
      isActive = true;
    }, 150);
  }

  function deactivate() {
    if (activateTimeout) {
      clearTimeout(activateTimeout);
      activateTimeout = null;
    }
    isActive = false;
  }

  $effect(() => {
    if (!browser) return;

    // Room membership is what delivers the incrementer name for this card
    const leaveRoom = subscribeRoom("counter", counter.id);
    const unsubscribe = onCounterUpdated((payload) => {
      if (payload.counterId !== counter.id) return;
      showLastAction(payload.username, payload.amount);
    });

    return () => {
      unsubscribe();
      leaveRoom();
    };
  });
</script>

<a
  href={counterUrl(counter.id, counter.title)}
  class="group relative flex flex-col overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm p-5 shadow-sm ring-1 ring-transparent transition-all duration-200 hover:border-blue-300 dark:hover:border-blue-500 hover:shadow-lg hover:ring-blue-100 dark:hover:ring-blue-900 hover:-translate-y-0.5 will-change-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
  onmouseenter={activate}
  onmouseleave={deactivate}
  onfocusin={activate}
  onfocusout={deactivate}
>
  <!-- Sparkline background overlay -->
  {#if isActive}
    <div
      class="absolute inset-x-0 bottom-0 h-3/5 pointer-events-none transition-opacity duration-300"
      transition:fade={{ duration: 400 }}
    >
      <Sparkline counterId={counter.id} />
    </div>
  {/if}

  <span
    class="relative text-3xl leading-none font-extrabold text-blue-600 dark:text-blue-400 mb-1"
  >
    <RollingNumber value={counter.count} />
  </span>
  <span
    class="relative font-semibold text-slate-900 dark:text-slate-100 truncate"
    >{counter.title}</span
  >
  <span class="relative mt-0.5 min-h-5">
    {#if lastAction}
      <span
        class="absolute inset-0 text-xs font-medium text-blue-500/80 dark:text-blue-400/70 truncate"
        transition:fade={{ duration: 150 }}
      >
        {lastAction.username} <span class="opacity-60">{lastAction.amount > 0 ? `+${lastAction.amount}` : lastAction.amount}</span>
      </span>
    {:else}
      <span
        class="text-sm text-slate-500 dark:text-slate-400 truncate block"
        in:fade={{ duration: 150 }}>{counter.description ?? ""}</span
      >
    {/if}
  </span>
</a>
