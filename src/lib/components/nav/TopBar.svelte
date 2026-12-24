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

  type Props = {
    user: { username?: string | null; image?: string | null } | null;
    invitationCount: number;
    onsearch: () => void;
  };

  const { user, invitationCount, onsearch }: Props = $props();

  const destinations = $derived(mainDestinations(user !== null));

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
        class="-mr-2 inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:text-slate-400 dark:hover:bg-slate-800"
      >
        <ion-icon
          name="search-outline"
          style="font-size: 22px;"
          aria-hidden="true"
        ></ion-icon>
      </button>
    </div>

    <nav
      aria-label="Main navigation"
      class="hidden flex-1 items-center gap-6 md:flex"
    >
      {#each destinations.before as destination (destination.id)}
        <a
          href={destination.href}
          aria-current={current(destination)}
          class="text-slate-700 transition hover:text-slate-900 aria-[current=page]:font-semibold aria-[current=page]:text-blue-600 dark:text-slate-300 dark:hover:text-slate-100 dark:aria-[current=page]:text-blue-400"
        >
          {destination.label}
        </a>
      {/each}

      <div class="ml-auto flex items-center gap-3">
        <a
          href="/create"
          class="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all hover:bg-blue-700 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          <ion-icon
            name="add-outline"
            style="font-size: 16px;"
            aria-hidden="true"
          ></ion-icon>
          Create
        </a>

        {#each destinations.after as destination (destination.id)}
          {#if destination.id === "activity"}
            <div class="relative">
              <a
                href={destination.href}
                aria-label={destinationLabel(destination, invitationCount)}
                aria-current={current(destination)}
                class="relative inline-flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100 aria-[current=page]:text-blue-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:aria-[current=page]:text-blue-400"
              >
                <span class="relative inline-flex">
                  <ion-icon
                    name={destination.icon}
                    style="font-size: 20px;"
                    aria-hidden="true"
                  ></ion-icon>
                  <Badge count={invitationCount} />
                </span>
                {destination.label}
              </a>
              <InvitationHint count={invitationCount} />
            </div>
          {:else if destination.id === "me"}
            <a
              href={destination.href}
              aria-current={current(destination)}
              class="inline-flex h-10 items-center gap-2 rounded-lg px-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 aria-[current=page]:text-blue-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:aria-[current=page]:text-blue-400"
            >
              {#if user?.image}
                <img src={user.image} alt="" class="h-7 w-7 rounded-full" />
              {:else}
                <ion-icon
                  name={destination.icon}
                  style="font-size: 20px;"
                  aria-hidden="true"
                ></ion-icon>
              {/if}
              {destination.label}
            </a>
          {:else}
            <a
              href={destination.href}
              class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-700"
            >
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
