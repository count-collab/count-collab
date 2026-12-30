<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";

  const {
    variant = "primary",
    type = "button",
    icon,
    children,
    disabled,
    loading = false,
    ...rest
  }: HTMLButtonAttributes & {
    variant?: "primary" | "secondary" | "ghost";
    icon?: string;
    children: Snippet;
    loading?: boolean;
  } = $props();
</script>

<button
  {...rest}
  {type}
  data-variant={variant}
  disabled={disabled || loading}
  aria-busy={loading || undefined}
>
  {#if loading}
    <span class="spinner" aria-hidden="true"></span>
  {:else if icon}
    <ion-icon name={icon} aria-hidden="true"></ion-icon>
  {/if}
  {@render children()}
</button>

<style>
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    padding: 0.5rem 1rem;
    min-height: 2.75rem;
    font: var(--cc-body-sm);
    font-weight: 600;
    border-radius: var(--cc-radius-md);
    color: var(--cc-on-primary);
    background: var(--cc-primary);
    box-shadow: var(--cc-shadow-xs);
  }
  [data-variant="secondary"] {
    background: var(--cc-surface);
    color: var(--cc-text-primary);
    border: 1px solid var(--cc-control-line);
  }
  [data-variant="ghost"] {
    color: var(--cc-text-secondary);
    background: transparent;
    box-shadow: none;
  }
  ion-icon {
    flex-shrink: 0;
    font-size: 1.25em;
  }
  button:enabled:hover {
    box-shadow: var(--cc-shadow-md);
  }
  [data-variant="ghost"]:enabled:hover {
    background: var(--cc-surface-muted);
    box-shadow: none;
  }
  button:disabled {
    cursor: not-allowed;
    opacity: 0.55;
  }
  button[aria-busy] {
    cursor: progress;
    opacity: 1;
  }
  .spinner {
    width: 1em;
    height: 1em;
    border-radius: 50%;
    border: 2px solid currentColor;
    border-right-color: transparent;
  }
  @media (prefers-reduced-motion: no-preference) {
    button {
      transition:
        transform 80ms,
        box-shadow var(--cc-fast);
    }
    button:enabled:active {
      transform: scale(0.97);
    }
    .spinner {
      animation: spin 800ms linear infinite;
    }
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
