<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    dashboard: { id: string; title: string; counterCount: number };
    details?: Snippet;
  };

  const { dashboard, details }: Props = $props();
</script>

<div
  class="relative flex h-full flex-col justify-center rounded-xl border border-slate-200/80 bg-white/80 p-4 shadow-sm transition-colors hover:border-blue-300 focus-within:border-blue-300 dark:border-slate-700/80 dark:bg-slate-800/80 dark:hover:border-blue-500 dark:focus-within:border-blue-500"
>
  <p class="text-xs text-slate-500 dark:text-slate-400">
    {dashboard.counterCount}
    {dashboard.counterCount === 1 ? "counter" : "counters"}
  </p>
  <a
    href="/d/{dashboard.id}"
    title={dashboard.title}
    class="mt-1 block truncate font-semibold text-slate-900 after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-blue-500 dark:text-slate-100"
  >
    {dashboard.title}
  </a>
  {@render details?.()}
</div>
