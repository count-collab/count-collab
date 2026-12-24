<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    type: "checkbox" | "radio";
    checked: boolean;
    onselect: () => void;
    /** Groups radio cards. */
    name?: string;
    children: Snippet;
  };

  const { type, checked, onselect, name, children }: Props = $props();
</script>

<!-- Same look as the option cards in the create flow -->
<label
  class="relative flex h-full cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition-all has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-blue-600 {checked
    ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-600 dark:border-blue-400 dark:bg-blue-900/20 dark:ring-blue-400'
    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600'}"
>
  <input {type} {name} {checked} onchange={onselect} class="sr-only" />
  <span class="min-w-0 flex-1">{@render children()}</span>
  {#if checked}
    <ion-icon
      name="checkmark-circle"
      class="shrink-0 text-blue-600 dark:text-blue-400"
      style="font-size: 24px;"
      aria-hidden="true"
    ></ion-icon>
  {:else}
    <span
      class="m-0.5 h-5 w-5 shrink-0 rounded-full border-2 border-slate-300 dark:border-slate-600"
      aria-hidden="true"
    ></span>
  {/if}
</label>
