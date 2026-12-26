<script lang="ts">
  type ScoreboardEntry = {
    userId: string;
    username: string | null;
    image: string | null;
    actionCount: number;
    rank: number;
  };

  type Props = {
    scoreboard: ScoreboardEntry[];
    currentUserId?: string;
  };

  const { scoreboard, currentUserId }: Props = $props();

  const fmt = new Intl.NumberFormat();

  let expanded = $state(false);

  const INITIAL_COUNT = 5;
  const EXPANDED_COUNT = 10;

  /** The first `limit` entries, followed by your own if it is further down. */
  function topWithOwn(limit: number) {
    return scoreboard.filter(
      (entry, i) => i < limit || entry.userId === currentUserId,
    );
  }

  const collapsedEntries = $derived(topWithOwn(INITIAL_COUNT));
  const hasMore = $derived(scoreboard.length > collapsedEntries.length);
  const hasScrollable = $derived(scoreboard.length > EXPANDED_COUNT);
  const scrolling = $derived(expanded && hasScrollable);
  const visibleEntries = $derived(
    expanded ? scoreboard : collapsedEntries,
  );
  const showExpandToggle = $derived(
    hasMore && (!expanded || !hasScrollable),
  );

  const rankColor = (rank: number): string => {
    if (rank === 1) return "text-amber-500";
    if (rank === 2) return "text-slate-400";
    if (rank === 3) return "text-amber-700";
    return "text-slate-500 dark:text-slate-400";
  };
</script>

<div
  class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 backdrop-blur shadow-sm dark:shadow-slate-900/50 p-4"
>
  <h3
    class="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-3"
  >
    <ion-icon name="trophy-outline" style="font-size: 16px;"></ion-icon>
    Top Contributors
  </h3>

  {#if scoreboard.length === 0}
    <p class="text-sm text-slate-400 dark:text-slate-500">No activity yet</p>
  {:else}
    <ol
      class="space-y-0 {scrolling ? 'max-h-80 overflow-y-auto' : ''}"
      aria-label="Top contributors"
    >
      {#each visibleEntries as entry, i (entry.userId)}
        {@const isSelf = entry.userId === currentUserId}
        {@const afterGap = i > 0 && entry.rank > visibleEntries[i - 1].rank + 1}
        <li
          class={[
            "flex items-center gap-2 py-1.5 last:pb-0",
            isSelf && scrolling && "sticky inset-y-0 bg-white dark:bg-slate-900",
            afterGap && "border-t border-slate-200 dark:border-slate-700",
          ]}
          aria-current={isSelf ? "true" : undefined}
        >
          <span
            class="text-sm font-bold tabular-nums shrink-0 {rankColor(
              entry.rank,
            )}"
          >
            #{entry.rank}
          </span>
          <span
            class={[
              "text-sm truncate min-w-0 flex-1",
              isSelf
                ? "font-bold text-blue-600 dark:text-blue-400"
                : "font-medium text-slate-900 dark:text-slate-100",
            ]}
          >
            {entry.username ?? "Anonymous"}
            {#if isSelf}<span class="sr-only">(you)</span>{/if}
          </span>
          <span
            class="text-sm tabular-nums text-slate-500 dark:text-slate-400 shrink-0"
          >
            {fmt.format(entry.actionCount)}
          </span>
        </li>
      {/each}
    </ol>

    {#if showExpandToggle}
      <button
        type="button"
        onclick={() => (expanded = !expanded)}
        class="mt-2 text-xs text-slate-400 hover:text-slate-600 transition-colors dark:text-slate-500 dark:hover:text-slate-300"
        aria-label={expanded
          ? "Show fewer contributors"
          : "Show more contributors"}
      >
        {expanded ? "Show less" : "Show more"}
      </button>
    {/if}
  {/if}
</div>
