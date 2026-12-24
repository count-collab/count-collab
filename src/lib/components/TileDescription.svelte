<script lang="ts">
  const { description }: { description: string | null } = $props();
</script>

<!-- Keeps its line when empty, so tiles stay the same height -->
<p class="min-h-4 truncate text-xs text-slate-500 dark:text-slate-400">
  {description ?? ""}
</p>
