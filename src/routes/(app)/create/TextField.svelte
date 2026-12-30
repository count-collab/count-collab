<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";

  const id = $props.id();
  let {
    variant,
    label,
    error,
    value = $bindable(""),
    ...rest
  }: Omit<HTMLInputAttributes, "id" | "type" | "value"> & {
    variant: "name" | "description" | "boxed";
    label: string;
    error?: string;
    value?: string;
  } = $props();
</script>

<div class={variant === "boxed" ? "grid min-w-0 gap-2" : "space-y-1"}>
  <label
    for={id}
    class={variant === "boxed" ? "text-sm font-semibold" : "sr-only"}
    >{label}</label
  >
  <input
    {...rest}
    {id}
    type="text"
    class={variant === "boxed"
      ? "boxed"
      : [
          "w-full border-0 border-b-2 border-slate-300 bg-transparent px-0 text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-0 dark:border-slate-600 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-400",
          variant === "name" ? "py-2 text-2xl font-semibold" : "py-1 text-base",
        ]}
    bind:value
    aria-invalid={error ? "true" : undefined}
    aria-describedby={error ? `${id}-message` : undefined}
  />
  {#if error}
    <p id="{id}-message" class="text-sm" role="alert">{error}</p>
  {/if}
</div>

<style>
  .boxed {
    min-width: 0;
    min-height: 2.75rem;
    padding: 0.5rem 0.75rem;
    background: var(--cc-surface);
    border: 1px solid var(--cc-control-line);
    border-radius: var(--cc-radius-md);
    color: var(--cc-text-primary);
    font: var(--cc-body);
  }
  .boxed:focus-visible {
    outline: 2px solid var(--cc-primary);
    outline-offset: 2px;
  }
  .boxed::placeholder {
    color: var(--cc-text-muted);
  }
  input[aria-invalid]:not(:focus) {
    border-color: var(--cc-danger);
  }
  p {
    color: var(--cc-danger);
  }
</style>
