<script lang="ts">
  import { page } from "$app/state";
  import InvitationHint from "$lib/components/InvitationHint.svelte";
  import ThemeToggle from "$lib/components/ThemeToggle.svelte";
  import {
    destinationLabel,
    isCurrentDestination,
    mainDestinations,
  } from "$lib/navigation";
  import Badge from "./Badge.svelte";
  import UserMenu from "./UserMenu.svelte";

  type Props = {
    user: { username?: string | null; image?: string | null } | null;
    isAdmin: boolean;
    invitationCount: number;
    onsearch: () => void;
  };

  const { user, isAdmin, invitationCount, onsearch }: Props = $props();

  const destinations = $derived(mainDestinations(user !== null));
  // Only the bottom bar offers Activity to signed-out visitors
  const after = $derived(
    destinations.after.filter(({ id }) => user || id !== "activity"),
  );

  function current(destination: (typeof destinations.before)[number]) {
    return isCurrentDestination(destination, page.url.pathname)
      ? "page"
      : undefined;
  }
</script>

<header
  class="sticky top-0 z-20 border-b border-slate-200 bg-white/90 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/90 dark:shadow-slate-900/50"
>
  <div
    class="mx-auto flex h-14 max-w-[1600px] items-center gap-8 px-4 sm:px-6 md:h-16 lg:px-8"
  >
    <a href="/home" class="text-xl font-bold md:text-2xl">
      <span
        class="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent dark:from-blue-400 dark:to-indigo-400"
      >
        Count Collab
      </span>
    </a>

    <div class="ml-auto flex items-center gap-1 md:hidden">
      {#if !user}
        <ThemeToggle />
      {/if}
      <button
        type="button"
        onclick={onsearch}
        aria-label="Search counters and dashboards"
        aria-haspopup="dialog"
        class="btn btn-ghost btn-icon -mr-2"
      >
        <ion-icon name="search-outline" aria-hidden="true"></ion-icon>
      </button>
    </div>

    <nav
      aria-label="Main navigation"
      class="hidden flex-1 items-center gap-6 md:flex"
    >
      {#each destinations.before as destination (destination.id)}
        <!-- The hidden ::after copy reserves the width of the semibold label -->
        <a
          href={destination.href}
          aria-current={current(destination)}
          data-label={destination.label}
          class="inline-flex flex-col items-center text-sm font-medium text-slate-700 transition after:invisible after:h-0 after:overflow-hidden after:font-semibold after:content-[attr(data-label)] hover:text-slate-900 aria-[current=page]:font-semibold aria-[current=page]:text-blue-600 dark:text-slate-300 dark:hover:text-slate-100 dark:aria-[current=page]:text-blue-400"
        >
          {destination.label}
        </a>
      {/each}

      <div class="ml-auto flex items-center gap-3">
        <a href="/create" class="btn btn-primary">
          <ion-icon name="add-outline" aria-hidden="true"></ion-icon>
          Create
        </a>

        {#each after as destination (destination.id)}
          {#if destination.id === "activity"}
            <div class="relative">
              <a
                href={destination.href}
                aria-label={destinationLabel(destination, invitationCount) ??
                  destination.label}
                title={destination.label}
                aria-current={current(destination)}
                class="btn btn-ghost btn-icon aria-[current=page]:text-blue-600 dark:aria-[current=page]:text-blue-400"
              >
                <span class="relative inline-flex">
                  <ion-icon name={destination.icon} aria-hidden="true"
                  ></ion-icon>
                  <Badge count={invitationCount} />
                </span>
              </a>
              <InvitationHint count={invitationCount} />
            </div>
          {:else if destination.id === "me" && user}
            <div class="border-l border-slate-200 pl-3 dark:border-slate-700">
              <UserMenu {user} {destination} {isAdmin} />
            </div>
          {:else}
            <a href={destination.href} class="btn btn-secondary">
              {destination.label}
            </a>
          {/if}
        {/each}
        {#if !user}
          <ThemeToggle />
        {/if}
      </div>
    </nav>
  </div>
</header>
