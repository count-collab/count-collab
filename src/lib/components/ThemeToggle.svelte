<script lang="ts">
  import {
    cycleTheme,
    getResolvedTheme,
    getThemePreference,
  } from "$lib/stores/theme.svelte";

  type Props = { class?: string; showLabel?: boolean };

  const {
    class: className = "btn btn-ghost btn-icon",
    showLabel = false,
  }: Props = $props();

  const iconName = $derived.by(() => {
    const pref = getThemePreference();
    if (pref === "light") return "sunny-outline";
    if (pref === "dark") return "moon-outline";
    return "desktop-outline";
  });

  const tooltipLabel = $derived.by(() => {
    const pref = getThemePreference();
    if (pref === "light") return "Theme: Light";
    if (pref === "dark") return "Theme: Dark";
    return "Theme: Auto";
  });

  // Ensure the dark class is in sync when this component mounts
  const _ = $derived(getResolvedTheme());
</script>

<button
  type="button"
  onclick={cycleTheme}
  class={className}
  title={showLabel ? undefined : tooltipLabel}
  aria-label={tooltipLabel}
>
  <ion-icon
    name={iconName}
    style={showLabel ? "font-size: 18px;" : undefined}
    aria-hidden="true"
  ></ion-icon>
  {#if showLabel}{tooltipLabel}{/if}
</button>
