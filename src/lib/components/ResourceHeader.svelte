<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = {
    title: string;
    description?: string | null;
    descriptionClass?: string;
    actions: Snippet;
    /** Tags and secondary information; behind "Show more" on small screens. */
    details: Snippet;
    /** Always visible, e.g. a warning that needs attention. */
    notice?: Snippet;
  };

  const {
    title,
    description = null,
    descriptionClass = "",
    actions,
    details,
    notice,
  }: Props = $props();

  /** Three lines of text; anything taller fades out below "Show more". */
  const SHORT_TEXT_HEIGHT = 60;

  const uid = $props.id();
  let expanded = $state(false);
  let innerWidth = $state(0);
  let textEl = $state<HTMLParagraphElement>();
  let textHeight = $state<number | null>(null);

  $effect(() => {
    description;
    innerWidth;
    textHeight = textEl?.offsetHeight ?? null;
  });

  // The length is only a guess for the server-rendered page, until the text can be measured
  const isLong = $derived(
    textHeight === null
      ? (description?.length ?? 0) > 120
      : textHeight > SHORT_TEXT_HEIGHT,
  );
  const faded = $derived(isLong && !expanded);
</script>

<svelte:window bind:innerWidth />

<header class="resource-header pb-4">
  <h1
    class="title text-xl font-bold text-slate-900 dark:text-slate-100 break-words {expanded
      ? ''
      : 'max-sm:line-clamp-3'}"
  >
    {title}
  </h1>

  <div class="actions flex items-start gap-1 max-sm:-my-1 sm:gap-2">
    {@render actions()}
  </div>

  {#if description}
    <div
      class="description mt-1 sm:mt-0.5 {descriptionClass}"
      class:faded
      data-testid="resource-description"
    >
      <p
        bind:this={textEl}
        class="text-sm text-slate-500 dark:text-slate-400 break-words"
      >
        {description}
      </p>
    </div>
  {/if}

  <div
    id="{uid}-details"
    class="details flex-wrap items-center gap-2 mt-3 sm:mt-2 sm:flex {expanded
      ? 'flex'
      : 'hidden'}"
  >
    {@render details()}
  </div>

  {#if notice}
    <div class="notice mt-2">
      {@render notice()}
    </div>
  {/if}

  <button
    type="button"
    onclick={() => (expanded = !expanded)}
    aria-expanded={expanded}
    aria-controls="{uid}-details"
    class="toggle sm:hidden relative justify-self-start min-h-11 -mb-3 pr-4 text-xs font-medium text-slate-900/60 dark:text-white/60 inline-flex items-center gap-1 {faded
      ? '-mt-7'
      : ''}"
  >
    {expanded ? "Show less" : "Show more"}
    <ion-icon
      name="chevron-down-outline"
      class="transition-transform motion-reduce:transition-none {expanded
        ? 'rotate-180'
        : ''}"
      style="font-size: 12px;"
      aria-hidden="true"
    ></ion-icon>
  </button>
</header>

<style>
  .resource-header {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    column-gap: 0.75rem;
    grid-template-areas:
      "title actions"
      "notice notice"
      "description description"
      "details details"
      "toggle toggle";
  }
  .title {
    grid-area: title;
  }
  .actions {
    grid-area: actions;
  }
  .description {
    grid-area: description;
  }
  .details {
    grid-area: details;
  }
  .notice {
    grid-area: notice;
  }
  .toggle {
    grid-area: toggle;
  }

  @media (max-width: 639.98px) {
    /* A mask fades the text itself, so it works on any page background */
    .faded {
      max-height: 5rem;
      overflow: hidden;
      -webkit-mask-image: linear-gradient(#000 30%, transparent 75%);
      mask-image: linear-gradient(#000 30%, transparent 75%);
    }
  }

  /* Labeled actions need their own row until the title has room beside them */
  @media (min-width: 640px) {
    .resource-header {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas:
        "title"
        "description"
        "details"
        "notice"
        "actions";
    }
    .actions {
      margin-top: 0.75rem;
    }
  }

  @media (min-width: 1024px) {
    .resource-header {
      column-gap: 1.5rem;
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-rows: auto 1fr;
      grid-template-areas:
        "title actions"
        "description actions"
        "details details"
        "notice notice";
    }
    .actions {
      margin-top: 0;
    }
  }
</style>
