<script lang="ts">
  import type { CollectionCounter } from "$lib/collection";
  import CounterTile from "$lib/components/CounterTile.svelte";
  import ItemLabel from "./ItemLabel.svelte";

  const { counter }: { counter: CollectionCounter } = $props();
</script>

<li>
  <CounterTile {counter} canCount={counter.canCount} source="home">
    {#snippet details()}
      <ItemLabel
        label={counter.label}
        isPrivate={counter.visibilityMode === "private"}
      />
    {/snippet}
  </CounterTile>
</li>
