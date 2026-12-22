<script lang="ts">
  import posthog from "posthog-js";
  import { onMount, tick } from "svelte";
  import Modal from "$lib/components/Modal.svelte";

  type Props = {
    open: boolean;
    type: "counter" | "dashboard";
    entityTitle: string;
    shareUrl: string;
    visibilityMode: "public" | "private" | "public_readonly";
    /** False when a private link carries no access key. */
    isFullLink: boolean;
    /** Who is sharing, for analytics only. */
    role: string;
    /** Only passed for users who can manage members. */
    onmanage?: () => void;
  };

  let {
    open = $bindable(),
    type,
    entityTitle,
    shareUrl,
    visibilityMode,
    isFullLink,
    role,
    onmanage,
  }: Props = $props();

  let canUseShareMenu = $state(false);
  let copied = $state(false);
  let errorMessage = $state<string | null>(null);
  let actionsEl = $state<HTMLDivElement>();
  let copiedTimeout: ReturnType<typeof setTimeout> | undefined;

  const accessDescription = $derived.by(() => {
    if (visibilityMode === "private") {
      if (!isFullLink) {
        return "This link only works for people who already have access.";
      }
      return type === "counter"
        ? "Anyone with this link can view and count."
        : "Anyone with this link can view. Private counters on it stay hidden from people without access.";
    }
    if (type === "dashboard") return "Anyone can view.";
    return visibilityMode === "public_readonly"
      ? "Anyone can view. Only members can count."
      : "Anyone can view and count.";
  });

  onMount(() => {
    canUseShareMenu = typeof navigator.share === "function";
    return () => clearTimeout(copiedTimeout);
  });

  $effect(() => {
    if (!open) return;
    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    copied = false;
    errorMessage = null;
    tick().then(() => actionsEl?.querySelector("button")?.focus());

    return () => {
      if (previous?.isConnected) previous.focus();
    };
  });

  function trackShare(method: "share_menu" | "copy") {
    posthog.capture(`${type}_shared`, {
      method,
      visibility: visibilityMode,
      role,
      link: isFullLink ? "full" : "limited",
    });
  }

  async function shareWithMenu() {
    errorMessage = null;
    try {
      await navigator.share({ title: entityTitle, url: shareUrl });
    } catch (err) {
      if (!(err instanceof Error && err.name === "AbortError")) {
        errorMessage = "Couldn't open the share menu. Copy the link instead.";
      }
      return;
    }
    trackShare("share_menu");
  }

  async function copyLink() {
    errorMessage = null;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      errorMessage = "Couldn't copy. Select the link above and copy it.";
      return;
    }
    copied = true;
    clearTimeout(copiedTimeout);
    copiedTimeout = setTimeout(() => (copied = false), 2000);
    trackShare("copy");
  }

  function managePeople() {
    open = false;
    onmanage?.();
  }
</script>

<Modal
  bind:open
  title="Share {type}"
  maxWidth="max-w-md"
  describedBy="share-access-description"
>
  <p
    id="share-access-description"
    class="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300"
  >
    <ion-icon
      name={visibilityMode === "private"
        ? "lock-closed-outline"
        : "globe-outline"}
      class="mt-0.5 shrink-0"
      style="font-size: 16px;"
      aria-hidden="true"
    ></ion-icon>
    {accessDescription}
  </p>

  <p
    class="text-sm text-slate-500 bg-slate-50 rounded-md px-3 py-2 font-mono select-all truncate dark:text-slate-400 dark:bg-slate-700"
    data-testid="share-url"
  >
    {shareUrl}
  </p>

  <div bind:this={actionsEl} class="flex flex-col gap-2 sm:flex-row">
    {#if canUseShareMenu}
      <button
        type="button"
        onclick={shareWithMenu}
        class="flex-1 min-h-11 px-4 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
      >
        <ion-icon
          name="share-social-outline"
          style="font-size: 18px;"
          aria-hidden="true"
        ></ion-icon>
        Share link
      </button>
    {/if}
    <button
      type="button"
      onclick={copyLink}
      class="flex-1 min-h-11 px-4 text-sm font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 transition inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-700 dark:focus-visible:ring-offset-slate-900"
    >
      <ion-icon
        name={copied ? "checkmark-outline" : "copy-outline"}
        style="font-size: 18px;"
        aria-hidden="true"
      ></ion-icon>
      {copied ? "Copied" : "Copy link"}
    </button>
  </div>

  <div aria-live="polite">
    {#if errorMessage}
      <p class="text-sm text-red-600 dark:text-red-400">{errorMessage}</p>
    {:else if copied}
      <span class="sr-only">Link copied</span>
    {/if}
  </div>

  {#if onmanage}
    <button
      type="button"
      onclick={managePeople}
      class="flex w-full min-h-11 items-center gap-2 border-t border-slate-200 pt-4 text-sm font-medium text-slate-700 hover:text-blue-600 transition-colors dark:border-slate-700 dark:text-slate-300 dark:hover:text-blue-400"
    >
      <ion-icon
        name="people-outline"
        style="font-size: 18px;"
        aria-hidden="true"
      ></ion-icon>
      People with access
      <ion-icon
        name="chevron-forward-outline"
        class="ml-auto"
        style="font-size: 16px;"
        aria-hidden="true"
      ></ion-icon>
    </button>
  {/if}
</Modal>
