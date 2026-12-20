<script lang="ts">
  import { untrack } from "svelte";
  import { goto } from "$app/navigation";
  import Modal from "$lib/components/Modal.svelte";
  import { counterUrl } from "$lib/counter";
  import {
    type CombinedSearchResponse,
    type CounterSearchResult,
    type DashboardSearchResult,
    SEARCH_QUERY_MAX,
    type SearchResponse,
  } from "$lib/search";

  let { open = $bindable() }: { open: boolean } = $props();
  const uid = $props.id();
  const listId = `${uid}-results`;
  let query = $state("");
  let results = $state<CombinedSearchResponse>({
    type: "all",
    counters: [],
    dashboards: [],
  });
  let loading = $state(false);
  let error = $state<string | null>(null);
  let activeIndex = $state(0);
  let input = $state<HTMLInputElement>();
  let content = $state<HTMLDivElement>();

  const groups = $derived([
    {
      label: "Your counters",
      items: results.counters.filter((item) => item.isAccessible),
    },
    {
      label: "Your dashboards",
      items: results.dashboards.filter((item) => item.isAccessible),
    },
    {
      label: "Public counters",
      items: results.counters.filter((item) => !item.isAccessible),
    },
    {
      label: "Public dashboards",
      items: results.dashboards.filter((item) => !item.isAccessible),
    },
  ]);
  const orderedItems = $derived(
    groups.flatMap<CounterSearchResult | DashboardSearchResult>(
      (group) => group.items,
    ),
  );
  const activeId = $derived(
    orderedItems[activeIndex] ? optionId(orderedItems[activeIndex]) : undefined,
  );

  $effect(() => {
    if (!open) return;
    untrack(() => {
      query = "";
      results = { type: "all", counters: [], dashboards: [] };
    });
  });

  $effect(() => {
    if (!open) return;
    const q = query.trim();
    const controller = new AbortController();
    let current = true;
    untrack(() => {
      loading = true;
      error = null;
      activeIndex = 0;
    });

    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ type: "all", q });
        const response = await fetch(`/api/search?${params}`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(
            response.status === 429
              ? "Too many searches. Wait a moment and try again."
              : "Search is unavailable. Please try again.",
          );
        }
        const data: SearchResponse = await response.json();
        if (!current) return;
        if (data.type !== "all") {
          throw new Error("Unexpected search response. Please try again.");
        }
        results = data;
      } catch (cause) {
        if (!current) return;
        error =
          cause instanceof Error
            ? cause.message
            : "Search failed. Please try again.";
      } finally {
        if (current) loading = false;
      }
    }, 250);

    return () => {
      current = false;
      clearTimeout(timer);
      controller.abort();
    };
  });

  function focusSearch(node: HTMLDivElement) {
    const previous = document.activeElement;
    queueMicrotask(() => {
      if (node.isConnected) input?.focus();
    });
    return {
      destroy() {
        if (previous instanceof HTMLElement && previous.isConnected)
          previous.focus();
      },
    };
  }

  function portal(node: HTMLDivElement) {
    // A backdrop-filtered navigation creates a containing block for fixed overlays.
    document.body.appendChild(node);
    return {
      destroy() {
        node.remove();
      },
    };
  }

  function href(item: CounterSearchResult | DashboardSearchResult) {
    return "count" in item ? counterUrl(item.id, item.title) : `/d/${item.id}`;
  }

  function optionId(item: CounterSearchResult | DashboardSearchResult) {
    return `${uid}-${"count" in item ? "counter" : "dashboard"}-${item.id}`;
  }

  async function select(item: CounterSearchResult | DashboardSearchResult) {
    try {
      await goto(href(item));
      open = false;
    } catch {
      error = "Unable to open this result. Please try again.";
    }
  }

  function handleKeydown(event: KeyboardEvent) {
    if (!open || event.defaultPrevented) return;
    if (event.key === "Tab") {
      const dialog = content?.closest('[role="dialog"]');
      const focusable = dialog?.querySelectorAll<HTMLElement>(
        "button:not([disabled]), input, a[href]",
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    if (event.target !== input || event.isComposing || !orderedItems.length)
      return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      activeIndex =
        (activeIndex + direction + orderedItems.length) % orderedItems.length;
      document
        .getElementById(optionId(orderedItems[activeIndex]))
        ?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter") {
      event.preventDefault();
      void select(orderedItems[activeIndex]);
    }
  }
</script>

<svelte:window onkeydowncapture={handleKeydown} />

<div use:portal>
  <Modal bind:open title="Search" maxWidth="max-w-xl">
    <div bind:this={content} use:focusSearch class="space-y-4">
      <label for={`${uid}-query`} class="sr-only"
        >Search counters and dashboards</label
      >
      <div class="relative">
        <input
          bind:this={input}
          bind:value={query}
          id={`${uid}-query`}
          type="search"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          maxlength={SEARCH_QUERY_MAX}
          autocomplete="off"
          placeholder="Search counters and dashboards"
          class="w-full rounded-lg border bg-white py-3 pl-4 pr-11 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-blue-900 {loading
            ? 'border-blue-400 dark:border-blue-500'
            : 'border-slate-300 dark:border-slate-600'}"
        />
        {#if loading}
          <span
            role="status"
            class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-blue-500 dark:text-blue-400"
          >
            <span
              aria-hidden="true"
              class="h-4 w-4 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin"
            ></span>
            <span class="sr-only">Searching...</span>
          </span>
        {/if}
      </div>
      {#if error}
        <p role="alert" class="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      {/if}
      <div
        id={listId}
        role="listbox"
        aria-label="Search results"
        aria-busy={loading}
        class="max-h-[45vh] overflow-y-auto"
      >
        {#if !orderedItems.length && !loading && !error}
          <p
            role="status"
            class="py-8 text-center text-sm text-slate-500 dark:text-slate-400"
          >
            No counters or dashboards found.
          </p>
        {:else if orderedItems.length}
          {#each groups as group (group.label)}
            {#if group.items.length}
              <div role="group" aria-label={group.label} class="mb-3">
                <p
                  aria-hidden="true"
                  class="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  {group.label}
                </p>
                {#each group.items as item (item.id)}
                  <a
                    id={optionId(item)}
                    href={href(item)}
                    role="option"
                    aria-selected={activeId === optionId(item)}
                    onclick={(event) => {
                      if (
                        event.metaKey ||
                        event.ctrlKey ||
                        event.shiftKey ||
                        event.altKey
                      )
                        return;
                      event.preventDefault();
                      void select(item);
                    }}
                    class="flex items-center gap-4 rounded-lg px-3 py-3 text-slate-900 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-100 dark:hover:bg-slate-800 {activeId ===
                    optionId(item)
                      ? 'bg-blue-50 dark:bg-blue-950/40'
                      : ''}"
                  >
                    <div class="min-w-0 flex-1">
                      <p class="truncate text-sm font-semibold">{item.title}</p>
                      {#if item.description}<p
                          class="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400"
                        >
                          {item.description}
                        </p>{/if}
                    </div>
                    <span
                      class="shrink-0 text-right font-mono text-lg font-semibold tabular-nums text-blue-600 dark:text-blue-400"
                    >
                      {#if "count" in item}
                        <span class="sr-only">Current value:</span>
                        {item.count.toLocaleString()}
                      {:else}
                        {item.counterCount.toLocaleString()}
                        <span
                          class="text-xs font-normal text-slate-500 dark:text-slate-400"
                          >{item.counterCount === 1
                            ? "counter"
                            : "counters"}</span
                        >
                      {/if}
                    </span>
                  </a>
                {/each}
              </div>
            {/if}
          {/each}
        {/if}
      </div>
      <p
        class="hidden border-t border-slate-100 pt-3 text-xs text-slate-400 sm:block dark:border-slate-800"
      >
        Arrow keys to choose / Enter to open / Esc to close
      </p>
    </div>
  </Modal>
</div>
