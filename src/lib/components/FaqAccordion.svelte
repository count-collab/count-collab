<script lang="ts">
  import type { FaqItem } from "$lib/data/faq";

  const { items }: { items: FaqItem[] } = $props();
  const accordionId = $props.id();
</script>

<div
  class="divide-y divide-slate-200 dark:divide-slate-700 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60"
>
  {#each items as item (item.question)}
    <details name={accordionId} class="group">
      <summary
        class="flex w-full list-none items-center justify-between gap-4 px-6 py-5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer [&::-webkit-details-marker]:hidden"
      >
        <span
          class="text-base font-semibold text-slate-900 dark:text-slate-100"
        >
          {item.question}
        </span>
        <svg
          class="h-5 w-5 shrink-0 text-slate-400 dark:text-slate-500 transition-transform duration-200 group-open:rotate-180"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2.5"
          aria-hidden="true"
        >
          <path d="M19 9l-7 7-7-7" />
        </svg>
      </summary>
      <div class="px-6 pb-5 text-slate-600 dark:text-slate-400 leading-relaxed">
        {item.answer}
      </div>
    </details>
  {/each}
</div>
