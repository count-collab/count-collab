<script lang="ts">
  import HomeCollection from "$lib/components/home/HomeCollection.svelte";
  import HomeVisitor from "$lib/components/home/HomeVisitor.svelte";
  import MetaTags from "$lib/components/MetaTags.svelte";
  import type { PageData } from "./$types";

  const { data }: { data: PageData } = $props();
</script>

<MetaTags
  title="Count Collab - Create and Share Counters"
  description="Create counters with unique links and share them to track anything in real-time."
  path="/home"
/>

{#if data.collection}
  <HomeCollection {...data.collection} />
{:else if data.visitor}
  <HomeVisitor data={data.visitor} />
{/if}
