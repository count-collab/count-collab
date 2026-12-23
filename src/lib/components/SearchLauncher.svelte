<script lang="ts">
  import { onMount } from "svelte";
  import SpotlightSearch from "$lib/components/SpotlightSearch.svelte";

  /** Also opened from the top bar, where small screens have their button. */
  let { open = $bindable(false) }: { open?: boolean } = $props();

  let isMac = $state(false);

  onMount(() => {
    isMac = /Mac|iPhone|iPad/.test(navigator.platform);
  });

  function handleKeydown(event: KeyboardEvent) {
    if (
      event.defaultPrevented ||
      event.repeat ||
      event.isComposing ||
      event.altKey ||
      event.shiftKey ||
      event.key.toLowerCase() !== "k" ||
      !(isMac
        ? event.metaKey && !event.ctrlKey
        : event.ctrlKey && !event.metaKey)
    )
      return;

    if (
      event.target instanceof HTMLElement &&
      event.target.closest(
        'input, textarea, select, [contenteditable]:not([contenteditable="false"])',
      )
    )
      return;
    if (document.querySelector('[role="dialog"]')) return;

    event.preventDefault();
    open = true;
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<button
  type="button"
  onclick={() => {
    open = true;
  }}
  aria-label="Search counters and dashboards"
  aria-haspopup="dialog"
  aria-keyshortcuts={isMac ? "Meta+K" : "Control+K"}
  aria-hidden={open ? "true" : undefined}
  tabindex={open ? -1 : undefined}
  style="bottom: max(1rem, env(safe-area-inset-bottom)); right: max(1rem, env(safe-area-inset-right));"
  class="group fixed z-40 hidden md:inline-flex h-12 w-12 items-center overflow-hidden rounded-full border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 shadow-lg shadow-slate-900/15 transition-[width,color,border-color,opacity] duration-200 hover:w-40 hover:border-blue-300 hover:text-blue-600 focus-visible:w-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 motion-reduce:transition-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:shadow-black/30 dark:hover:border-blue-500 dark:hover:text-blue-400 {open
    ? 'pointer-events-none opacity-0'
    : ''}"
>
  <ion-icon
    class="shrink-0"
    name="search-outline"
    style="font-size: 18px;"
    aria-hidden="true"
  ></ion-icon>
  <span
    aria-hidden="true"
    class="ml-0 flex max-w-0 items-center gap-2 overflow-hidden whitespace-nowrap opacity-0 transition-[max-width,margin,opacity] duration-200 group-hover:ml-2 group-hover:max-w-28 group-hover:opacity-100 group-focus-visible:ml-2 group-focus-visible:max-w-28 group-focus-visible:opacity-100 motion-reduce:transition-none"
  >
    <span>Search</span>
    <kbd
      class="rounded border border-slate-200 px-1 font-mono text-xs dark:border-slate-600"
      >{isMac ? "Cmd" : "Ctrl"} K</kbd
    >
  </span>
</button>

<SpotlightSearch bind:open />
