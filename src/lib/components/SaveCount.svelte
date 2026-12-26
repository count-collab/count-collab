<script lang="ts">
  const { count }: { count: number } = $props();

  const label = $derived(
    `Saved by ${count} ${count === 1 ? "person" : "people"}`,
  );
</script>

{#if count > 0}
  <span
    title={label}
    class="text-xs text-slate-400 dark:text-slate-500 inline-flex items-center gap-1"
  >
    <ion-icon
      name="bookmark-outline"
      style="font-size: 14px;"
      aria-hidden="true"
    ></ion-icon>
    <span aria-hidden="true">{count}</span>
    <span class="sr-only">{label}</span>
  </span>
{/if}
