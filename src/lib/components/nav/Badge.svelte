<script lang="ts">
  import { formatBadge } from "$lib/navigation";

  const { count }: { count: number } = $props();
</script>

{#if count > 0}
  <span
    aria-hidden="true"
    class="absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold leading-none text-white"
    >{formatBadge(count)}</span
  >
{/if}
