<script lang="ts">
  import { page } from "$app/state";
  import Modal from "$lib/components/Modal.svelte";

  type Props = { open: boolean; isSignedIn: boolean };

  let { open = $bindable(), isSignedIn }: Props = $props();

  const options = [
    {
      type: "counter",
      label: "Counter",
      description: "Count one thing, alone or together",
      icon: "pulse-outline",
      needsAccount: false,
    },
    {
      type: "dashboard",
      label: "Dashboard",
      description: "See several counters in one place",
      icon: "apps-outline",
      needsAccount: true,
    },
    {
      type: "team",
      label: "Team",
      description: "Share counters and dashboards with a group",
      icon: "people-outline",
      needsAccount: true,
    },
  ];

  function href(option: (typeof options)[number]): string {
    const target = `/create?type=${option.type}`;
    return option.needsAccount && !isSignedIn
      ? `/login?redirectTo=${encodeURIComponent(target)}`
      : target;
  }
</script>

<Modal bind:open title="Create" maxWidth="max-w-md">
  <ul class="space-y-2">
    {#each options as option (option.type)}
      {@const isLocked = option.needsAccount && !isSignedIn}
      <li>
        <!-- The create page reads its type once, so it must reload when it is already open -->
        <a
          href={href(option)}
          data-sveltekit-reload={page.url.pathname === "/create" ? "" : "off"}
          onclick={() => (open = false)}
          class="flex min-h-16 items-center gap-4 rounded-xl border border-slate-200 p-3 transition-colors hover:border-blue-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:hover:border-blue-500 dark:hover:bg-slate-800"
        >
          <span
            class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
          >
            <ion-icon
              name={option.icon}
              style="font-size: 22px;"
              aria-hidden="true"
            ></ion-icon>
          </span>
          <span class="min-w-0 flex-1">
            <span class="block font-semibold text-slate-900 dark:text-slate-100"
              >{option.label}</span
            >
            <span class="block text-sm text-slate-500 dark:text-slate-400"
              >{isLocked ? "Sign in to create one" : option.description}</span
            >
          </span>
          {#if isLocked}
            <ion-icon
              name="lock-closed-outline"
              class="shrink-0 text-slate-400"
              aria-hidden="true"
            ></ion-icon>
          {/if}
        </a>
      </li>
    {/each}
  </ul>
</Modal>
