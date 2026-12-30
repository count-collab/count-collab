<script lang="ts">
  const choices = [
    ["counter", "Counter", "Keep one shared total."],
    ["dashboard", "Dashboard", "See several counters at once."],
    ["team", "Team", "Give a group shared access."],
  ] as const;
  type Resource = (typeof choices)[number][0];
  const {
    onchoose,
    guest,
    selected,
  }: {
    onchoose: (resource: Resource) => void;
    guest: boolean;
    selected: Resource | null;
  } = $props();
</script>

<fieldset class="relative grid gap-4 sm:grid-cols-3">
  <legend class="sr-only">Resource type</legend>
  {#each choices as [kind, title, description] (kind)}
    {@const locked = guest && kind !== "counter"}
    <button
      type="button"
      disabled={locked}
      aria-pressed={selected === kind}
      onclick={() => onchoose(kind)}
      style:--accent={locked ? "var(--cc-text-muted)" : `var(--cc-${kind})`}
      style:--tint={locked
        ? "var(--cc-surface-muted)"
        : `var(--cc-${kind}-soft)`}
    >
      <span class="illustration" aria-hidden="true">
        {#if kind === "counter"}
          <span class="mini-count"
            >42 <ion-icon name="add-circle-outline"></ion-icon></span
          >
        {:else if kind === "dashboard"}
          <span class="mini-grid">
            {#each [6, 7, 69, 420] as count}<span>{count}</span>{/each}
          </span>
        {:else}
          <span class="flex pl-2">
            {#each ["MS", "AI", "KS"] as initials}<span class="member"
                >{initials}</span
              >{/each}
          </span>
        {/if}
      </span>
      <span class="flex items-center justify-between gap-2 font-semibold">
        {title}
        {#if locked || selected === kind}
          <ion-icon
            name={locked ? "lock-closed-outline" : "checkmark-circle"}
            aria-hidden="true"
          ></ion-icon>
        {:else}
          <span class="choice-empty" aria-hidden="true"></span>
        {/if}
      </span>
      <span class="mt-1 block text-sm"
        >{locked ? "Sign in to unlock" : description}</span
      >
    </button>
  {/each}
</fieldset>

<style>
  button {
    position: relative;
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding: 1rem;
    border: 1px solid var(--cc-border-default);
    background: var(--cc-surface);
    border-radius: var(--cc-radius-lg);
    cursor: pointer;
    text-align: left;
    box-shadow: var(--cc-shadow-xs);
    font: 600 1.125rem/1.3 var(--cc-font);
  }
  @media (min-width: 768px) {
    button {
      font-size: 1.25rem;
    }
  }
  button > span {
    width: 100%;
  }
  button > span:last-child {
    font-weight: 400;
    color: var(--cc-text-secondary);
  }
  button:disabled {
    cursor: not-allowed;
  }
  button:enabled:hover {
    box-shadow: var(--cc-shadow-sm);
    border-color: var(--accent);
  }
  @media (prefers-reduced-motion: no-preference) {
    button {
      transition:
        box-shadow var(--cc-fast),
        border-color var(--cc-fast);
    }
    button .illustration > span {
      transition: scale 200ms;
    }
    button:enabled:hover .illustration > span {
      scale: 1.08;
    }
  }
  ion-icon {
    font-size: 1.25rem;
    color: var(--accent);
  }
  .illustration {
    display: grid;
    height: 6.5rem;
    margin-bottom: 1rem;
    place-items: center;
    border-radius: var(--cc-radius-md);
    background: var(--tint);
    color: var(--accent);
    font-variant-numeric: tabular-nums;
  }
  .mini-count,
  .mini-grid span,
  .member {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--cc-surface);
    border-radius: 6px;
    box-shadow: var(--cc-shadow-sm);
    font-weight: 700;
  }
  .mini-count {
    gap: 1rem;
    font-size: 1.75rem;
    padding: 0.5rem 0.875rem;
    transform: rotate(-5deg);
  }
  .mini-count ion-icon {
    font-size: 1.75rem;
  }
  .mini-grid {
    display: grid;
    grid-template-columns: repeat(2, 2.25rem);
    gap: 0.3rem;
    transform: rotate(5deg);
  }
  .mini-grid span {
    height: 1.875rem;
    font-size: 0.875rem;
  }
  .member {
    width: 2.5rem;
    height: 2.5rem;
    margin-left: -0.5rem;
    border-radius: 50%;
    font-size: 0.75rem;
  }
  .member:nth-child(2) {
    transform: translateY(-0.625rem);
    background: var(--accent);
    color: var(--cc-on-primary);
  }
  @media (max-width: 639px) {
    button {
      display: grid;
      grid-template-columns: 4.5rem 1fr;
      column-gap: 0.75rem;
      padding: 0.75rem;
    }
    .illustration {
      grid-row: span 2;
      height: auto;
      min-height: 4rem;
      margin: 0;
    }
    .illustration > span {
      zoom: 0.6;
    }
  }
</style>
