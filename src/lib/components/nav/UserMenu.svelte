<script lang="ts">
  import { signOut } from "@auth/sveltekit/client";
  import { prefersReducedMotion } from "svelte/motion";
  import { fly } from "svelte/transition";
  import { afterNavigate } from "$app/navigation";
  import { page } from "$app/state";
  import ThemeToggle from "$lib/components/ThemeToggle.svelte";
  import { type Destination, isCurrentDestination } from "$lib/navigation";

  type Props = {
    user: { username?: string | null; image?: string | null };
    destination: Destination;
    isAdmin?: boolean;
  };

  const { user, destination, isAdmin = false }: Props = $props();

  const uid = $props.id();
  let open = $state(false);
  let container: HTMLElement;
  let trigger: HTMLButtonElement;

  const isCurrent = $derived(
    isCurrentDestination(destination, page.url.pathname),
  );
  const links = $derived([
    {
      href: destination.href,
      label: "Profile",
      icon: destination.icon,
    },
    { href: "/settings", label: "Settings", icon: "settings-outline" }
  ]);

  const rowClass =
    "flex min-h-10 w-full items-center gap-2 px-4 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600";

  afterNavigate(() => {
    open = false;
  });

  function closeOutside(event: Event) {
    if (event.target instanceof Node && !container.contains(event.target)) {
      open = false;
    }
  }

  function handleKeydown(event: KeyboardEvent) {
    if (!open || event.key !== "Escape") return;
    open = false;
    trigger.focus();
  }
</script>

<svelte:window
  onpointerdown={closeOutside}
  onfocusin={closeOutside}
  onkeydown={handleKeydown}
/>

<div bind:this={container} class="relative">
  <button
    bind:this={trigger}
    type="button"
    onclick={() => (open = !open)}
    aria-expanded={open}
    aria-controls={open ? `${uid}-menu` : undefined}
    aria-current={isCurrent ? "true" : undefined}
    class="btn btn-ghost px-3 aria-[current=true]:text-blue-600 dark:aria-[current=true]:text-blue-400"
  >
    {#if user.image}
      <img src={user.image} alt="" class="h-7 w-7 rounded-full" />
    {:else}
      <ion-icon name={destination.icon} aria-hidden="true"></ion-icon>
    {/if}
    <span class="max-w-40 truncate">{user.username ?? "Profile"}</span>
    <ion-icon
      name="chevron-down-outline"
      class="text-sm transition-transform motion-reduce:transition-none {open
        ? 'rotate-180'
        : ''}"
      aria-hidden="true"
    ></ion-icon>
  </button>

  {#if open}
    <div
      id="{uid}-menu"
      transition:fly={{
        y: -6,
        duration: prefersReducedMotion.current ? 0 : 150,
      }}
      class="absolute right-0 top-full z-50 mt-1 w-56 rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:shadow-slate-900/50"
    >
      {#each links as link (link.href)}
        <a
          href={link.href}
          aria-current={page.url.pathname === link.href ? "page" : undefined}
          class="{rowClass} text-slate-700 hover:bg-slate-50 aria-[current=page]:text-blue-600 dark:text-slate-300 dark:hover:bg-slate-700 dark:aria-[current=page]:text-blue-400"
        >
          <ion-icon name={link.icon} style="font-size: 18px;" aria-hidden="true"
          ></ion-icon>
          {link.label}
        </a>
      {/each}
      <ThemeToggle
        class="{rowClass} text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700"
        showLabel
      />
      {#if isAdmin}
      <div class="my-1 border-t border-slate-100 dark:border-slate-700"></div>
      <a
        href="/admin"
        aria-current={page.url.pathname === "/admin" ? "page" : undefined}
        class="{rowClass} text-slate-700 hover:bg-slate-50 aria-[current=page]:text-blue-600 dark:text-slate-300 dark:hover:bg-slate-700 dark:aria-[current=page]:text-blue-400"
      >
        <ion-icon name="shield-outline" style="font-size: 18px;" aria-hidden="true"
        ></ion-icon>
        Admin
      </a>
      {/if}
      <div class="my-1 border-t border-slate-100 dark:border-slate-700"></div>
      <button
        type="button"
        onclick={() => signOut()}
        class="{rowClass} text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
      >
        <ion-icon
          name="log-out-outline"
          style="font-size: 18px;"
          aria-hidden="true"
        ></ion-icon>
        Sign out
      </button>
    </div>
  {/if}
</div>
