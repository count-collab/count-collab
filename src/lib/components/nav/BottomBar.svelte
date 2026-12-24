<script lang="ts">
  import { page } from "$app/state";
  import InvitationHint from "$lib/components/InvitationHint.svelte";
  import {
    bottomBarPath,
    type Destination,
    destinationLabel,
    isCurrentDestination,
    mainDestinations,
  } from "$lib/navigation";
  import Badge from "./Badge.svelte";

  type Props = {
    isSignedIn: boolean;
    invitationCount: number;
    oncreate: () => void;
  };

  const { isSignedIn, invitationCount, oncreate }: Props = $props();

  const destinations = $derived(mainDestinations(isSignedIn));
  const currentPath = $derived(bottomBarPath(page.url));
</script>

{#snippet item(destination: Destination)}
  <li class="relative flex-1">
    <a
      href={destination.href}
      aria-label={destinationLabel(destination, invitationCount)}
      aria-current={isCurrentDestination(destination, currentPath)
        ? "page"
        : undefined}
      class="flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 aria-[current=page]:text-blue-600 dark:text-slate-400 dark:aria-[current=page]:text-blue-400"
    >
      <span class="relative inline-flex">
        <ion-icon
          name={destination.icon}
          style="font-size: 22px;"
          aria-hidden="true"
        ></ion-icon>
        {#if destination.id === "activity"}
          <Badge count={invitationCount} />
        {/if}
      </span>
      {destination.label}
    </a>
    {#if destination.id === "activity"}
      <InvitationHint count={invitationCount} placement="above" />
    {/if}
  </li>
{/snippet}

<nav
  aria-label="Main navigation"
  class="bottom-bar fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden dark:border-slate-700 dark:bg-slate-900/95"
>
  <ul class="mx-auto flex max-w-lg items-center">
    {#each destinations.before as destination (destination.id)}
      {@render item(destination)}
    {/each}
    <li class="flex flex-1 justify-center">
      <a
        href="/create"
        aria-label="Create"
        aria-haspopup="dialog"
        aria-current={page.url.pathname === "/create" ? "page" : undefined}
        onclick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey) return;
          event.preventDefault();
          oncreate();
        }}
        class="inline-flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-white shadow-md shadow-blue-600/30 transition hover:bg-blue-700 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
      >
        <ion-icon name="add-outline" style="font-size: 28px;" aria-hidden="true"
        ></ion-icon>
      </a>
    </li>
    {#each destinations.after as destination (destination.id)}
      {@render item(destination)}
    {/each}
  </ul>
</nav>

<style>
  .bottom-bar {
    height: var(--bottom-bar-height);
    padding-right: env(safe-area-inset-right);
    padding-bottom: env(safe-area-inset-bottom);
    padding-left: env(safe-area-inset-left);
  }
</style>
