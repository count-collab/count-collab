<script lang="ts">
  import type { CollectionLabel } from "$lib/collection";

  const { label, isPrivate }: { label: CollectionLabel; isPrivate: boolean } =
    $props();

  const icons: Partial<Record<CollectionLabel["kind"], string>> = {
    team: "people-outline",
    saved: "bookmark-outline",
  };
</script>

<span
  class="flex min-w-0 items-center gap-1 text-xs text-slate-500 dark:text-slate-400"
>
  {#if icons[label.kind]}
    <ion-icon name={icons[label.kind]} class="shrink-0" aria-hidden="true"
    ></ion-icon>
  {/if}
  <span class="truncate">{label.text}</span>
  {#if isPrivate}
    <ion-icon name="lock-closed-outline" class="shrink-0" aria-hidden="true"
    ></ion-icon>
    <span class="sr-only">Private</span>
  {/if}
</span>
