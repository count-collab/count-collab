<script lang="ts">
  const {
    label,
    detail,
    icon,
    selected,
    onclick,
    locked = false,
    disabled = false,
  }: {
    label: string;
    detail: string;
    icon: string;
    selected: boolean;
    onclick: () => void;
    locked?: boolean;
    disabled?: boolean;
  } = $props();
</script>

<button
  type="button"
  {onclick}
  class:locked
  disabled={locked || disabled}
  aria-pressed={selected}
>
  <span class="symbol"><ion-icon name={icon} aria-hidden="true"></ion-icon></span>
  <span class="min-w-0 flex-1">
    <span class="block font-semibold">{label}</span>
    <span class="detail block text-sm">{locked ? "Sign in to unlock" : detail}</span>
  </span>
  {#if locked || selected}
    <ion-icon
      class="text-xl"
      name={locked ? "lock-closed-outline" : "checkmark-circle"}
      aria-hidden="true"
    ></ion-icon>
  {:else}
    <span class="choice-empty" aria-hidden="true"></span>
  {/if}
</button>

<style>
  button {
    display: flex;
    align-items: center;
    gap: 0.875rem;
    padding: 1rem;
    border-radius: var(--cc-radius-lg);
    background: var(--cc-surface);
    color: var(--cc-text-primary);
    border: 1px solid var(--cc-border-default);
    box-shadow: var(--cc-shadow-xs);
    font: var(--cc-body);
    text-align: left;
    overflow-wrap: anywhere;
  }
  button:focus-visible {
    outline: 2px solid var(--cc-primary);
    outline-offset: 2px;
  }
  .detail {
    color: var(--cc-text-secondary);
  }
  .symbol {
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    background: var(--tint, var(--cc-counter-soft));
    color: var(--accent, var(--cc-primary));
    border-radius: var(--cc-radius-md);
    font-size: 1.375rem;
  }
  button > ion-icon {
    color: var(--cc-text-muted);
  }
  button:enabled:hover,
  button[aria-pressed="true"] {
    border-color: var(--accent, var(--cc-primary));
    box-shadow: var(--cc-shadow-sm);
  }
  button[aria-pressed="true"] > ion-icon {
    color: var(--accent, var(--cc-primary));
  }
  button:disabled {
    cursor: not-allowed;
  }
  button:disabled:not(.locked) {
    opacity: 0.5;
  }
  .locked {
    --tint: var(--cc-surface-muted);
    --accent: var(--cc-text-muted);
  }
  @media (max-width: 639px) {
    button {
      padding: 0.75rem;
      gap: 0.625rem;
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    button {
      transition:
        border-color var(--cc-fast),
        box-shadow var(--cc-fast);
    }
  }
</style>
