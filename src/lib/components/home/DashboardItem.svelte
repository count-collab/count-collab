<script lang="ts">
  import type { CollectionDashboard } from "$lib/collection";
  import DashboardTile from "$lib/components/DashboardTile.svelte";
  import ItemLabel from "./ItemLabel.svelte";

  const { dashboard }: { dashboard: CollectionDashboard } = $props();
</script>

<li>
  <DashboardTile {dashboard}>
    {#snippet details()}
      <ItemLabel
        label={dashboard.label}
        isPrivate={dashboard.visibilityMode === "private"}
      />
    {/snippet}
  </DashboardTile>
</li>
