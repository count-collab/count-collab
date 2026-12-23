<script lang="ts">
  import { invalidateAll } from "$app/navigation";
  import FullscreenOverlay from "$lib/components/FullscreenOverlay.svelte";
  import Modal from "$lib/components/Modal.svelte";
  import SelectCard from "$lib/components/SelectCard.svelte";
  import { addMessageToast } from "$lib/components/ToastContainer.svelte";
  import type { TeamMemberRole } from "$lib/db/schema";
  import { teamRoleLabels } from "$lib/roles";
  import type { MovableItem } from "$lib/server/collection";

  type Props = {
    open: boolean;
    type: "counters" | "dashboards";
    team: { id: string; name: string };
    role: TeamMemberRole;
  };

  let { open = $bindable(), type, team, role }: Props = $props();

  // Mirrors MOVE_LIMIT on the server
  const LIMIT = 100;
  const uid = $props.id();

  let query = $state("");
  let items = $state<MovableItem[]>([]);
  let total = $state(0);
  let isLoading = $state(true);
  let loadError = $state<string | null>(null);
  // Kept as items, so a selection survives a new search
  let selected = $state<MovableItem[]>([]);
  let skippedCounterIds = $state<string[]>([]);
  let confirmOpen = $state(false);
  let isMoving = $state(false);
  let moveError = $state<string | null>(null);

  const singular = $derived(type === "counters" ? "counter" : "dashboard");
  const countLabel = (count: number) =>
    `${count} ${count === 1 ? singular : type}`;

  const countersAlong = $derived([
    ...new Map(
      selected
        .flatMap((item) => item.counters)
        .map((counter) => [counter.id, counter]),
    ).values(),
  ]);
  const movedCounterIds = $derived(
    countersAlong
      .map((counter) => counter.id)
      .filter((id) => !skippedCounterIds.includes(id)),
  );
  const isOverLimit = $derived(
    selected.length + movedCounterIds.length > LIMIT,
  );

  $effect(() => {
    if (!open) return;
    query = "";
    items = [];
    selected = [];
    skippedCounterIds = [];
    moveError = null;
  });

  $effect(() => {
    if (!open) return;
    const params = new URLSearchParams({ type, q: query.trim() });
    const controller = new AbortController();
    isLoading = true;

    const timer = setTimeout(
      async () => {
        try {
          const response = await fetch(
            `/api/teams/${team.id}/resources?${params}`,
            { signal: controller.signal },
          );
          if (!response.ok) throw new Error("Request failed");
          const body: { items: MovableItem[]; total: number } =
            await response.json();
          items = body.items;
          total = body.total;
          loadError = null;
          isLoading = false;
        } catch {
          if (controller.signal.aborted) return;
          loadError = `Your ${type} could not be loaded. Please try again.`;
          isLoading = false;
        }
      },
      params.get("q") ? 250 : 0,
    );

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  });

  function toggle(item: MovableItem) {
    selected = selected.some(({ id }) => id === item.id)
      ? selected.filter(({ id }) => id !== item.id)
      : [...selected, item];
  }

  function toggleCounter(id: string) {
    skippedCounterIds = skippedCounterIds.includes(id)
      ? skippedCounterIds.filter((value) => value !== id)
      : [...skippedCounterIds, id];
  }

  async function handleMove() {
    if (isMoving) return;
    isMoving = true;
    moveError = null;

    const ids = selected.map((item) => item.id);
    try {
      const response = await fetch(`/api/teams/${team.id}/resources`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          type === "counters"
            ? { counterIds: ids }
            : { dashboardIds: ids, counterIds: movedCounterIds },
        ),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        moveError = `${body.message ?? body.error ?? "Something went wrong"}. Nothing was moved.`;
        return;
      }

      confirmOpen = false;
      open = false;
      addMessageToast(`Moved ${countLabel(ids.length)} to ${team.name}.`);
      await invalidateAll();
    } catch {
      moveError = "Network error. Please try again.";
    } finally {
      isMoving = false;
    }
  }
</script>

<FullscreenOverlay
  bind:open
  title="Move {type} to {team.name}"
  maxWidth="max-w-5xl"
  {footer}
>
  <div>
    <label for="{uid}-search" class="sr-only">Search your {type}</label>
    <input
      id="{uid}-search"
      type="search"
      bind:value={query}
      placeholder="Search your {type}"
      autocomplete="off"
      class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-400 dark:focus:ring-blue-800"
    />
  </div>

  <div aria-live="polite" aria-busy={isLoading}>
    {#if loadError}
      <p class="text-sm text-red-600 dark:text-red-400">{loadError}</p>
    {:else if items.length === 0 && !isLoading}
      <div
        class="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-600 dark:text-slate-400"
      >
        {#if query.trim()}
          <p>None of your personal {type} match this search.</p>
        {:else}
          <p>You don't have any personal {type} to move.</p>
          <a
            href="/create?type={singular}&teamId={team.id}"
            class="mt-2 inline-block font-medium text-blue-600 hover:underline dark:text-blue-400"
            >Create a {singular} in {team.name}</a
          >
        {/if}
      </div>
    {:else}
      <ul class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {#each items as item (item.id)}
          <li>
            <SelectCard
              type="checkbox"
              checked={selected.some(({ id }) => id === item.id)}
              onselect={() => toggle(item)}
            >
              {#if type === "counters"}
                <span
                  class="block text-2xl font-extrabold leading-tight tabular-nums text-blue-600 dark:text-blue-400"
                  >{item.count.toLocaleString("en-US")}</span
                >
              {:else}
                <span class="block text-xs text-slate-500 dark:text-slate-400"
                  >{item.count}
                  {item.count === 1 ? "counter" : "counters"}</span
                >
              {/if}
              <span class="flex items-center gap-1.5">
                <span
                  class="truncate font-semibold text-slate-900 dark:text-slate-100"
                  >{item.title}</span
                >
                {#if item.isPrivate}
                  <ion-icon
                    name="lock-closed-outline"
                    class="shrink-0 text-slate-500 dark:text-slate-400"
                    style="font-size: 13px;"
                    aria-hidden="true"
                  ></ion-icon>
                {/if}
              </span>
              {#if item.description}
                <span
                  class="block truncate text-sm text-slate-500 dark:text-slate-400"
                  >{item.description}</span
                >
              {/if}
            </SelectCard>
          </li>
        {/each}
      </ul>
      {#if total > items.length}
        <p class="mt-3 text-xs text-slate-500 dark:text-slate-400">
          Showing the {items.length} most recent of {total}. Search to find
          others.
        </p>
      {/if}
    {/if}
  </div>
</FullscreenOverlay>

{#snippet footer()}
  <div class="flex items-center justify-between gap-3">
    <p class="text-sm text-slate-500 dark:text-slate-400" aria-live="polite">
      {selected.length} selected
    </p>
    <button
      type="button"
      onclick={() => {
        moveError = null;
        confirmOpen = true;
      }}
      disabled={selected.length === 0}
      class="min-h-11 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:focus:ring-offset-slate-900"
    >
      Continue
    </button>
  </div>
{/snippet}

<Modal
  bind:open={confirmOpen}
  title="Move {countLabel(selected.length)}?"
  describedBy="{uid}-effects"
>
  <div class="space-y-4 text-sm">
    <ul
      id="{uid}-effects"
      class="list-disc space-y-1.5 pl-5 text-slate-600 dark:text-slate-400"
    >
      <li>
        <strong class="font-medium text-slate-900 dark:text-slate-100"
          >{team.name}</strong
        >
        will own {selected.length === 1 ? "it" : "them"}, and all its members get
        access according to their role.
      </li>
      {#if role === "owner"}
        <li>Only team owners, like you, can move things out again.</li>
      {:else}
        <li class="font-medium text-amber-700 dark:text-amber-400">
          You won't be able to move {selected.length === 1 ? "it" : "them"} back yourself.
          Only a team owner can, and your role is {teamRoleLabels[role]}.
        </li>
      {/if}
    </ul>

    {#if countersAlong.length > 0}
      <fieldset class="min-w-0 space-y-1">
        <legend class="font-medium text-slate-900 dark:text-slate-100">
          Move your counters on {selected.length === 1 ? "it" : "them"} too
        </legend>
        <div class="-mx-1.5 max-h-60 space-y-2.5 overflow-y-auto p-1.5">
          {#each countersAlong as counter (counter.id)}
            <SelectCard
              type="checkbox"
              checked={!skippedCounterIds.includes(counter.id)}
              onselect={() => toggleCounter(counter.id)}
            >
              <span
                class="block truncate font-semibold text-slate-900 dark:text-slate-100"
                >{counter.title}</span
              >
            </SelectCard>
          {/each}
        </div>
      </fieldset>
    {/if}
    {#if type === "dashboards"}
      <p class="text-xs text-slate-500 dark:text-slate-400">
        Team members only see other private counters if they already have access
        to them.
      </p>
    {/if}

    <div aria-live="polite">
      {#if isOverLimit}
        <p class="text-red-600 dark:text-red-400">
          You can move up to {LIMIT} items at once. Select fewer to continue.
        </p>
      {:else if moveError}
        <p class="text-red-600 dark:text-red-400">{moveError}</p>
      {/if}
    </div>

    <div class="flex items-center justify-end gap-3">
      <button
        type="button"
        onclick={() => (confirmOpen = false)}
        class="text-slate-500 transition-colors hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
      >
        Back
      </button>
      <button
        type="button"
        onclick={handleMove}
        disabled={isMoving || isOverLimit}
        class="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:focus:ring-offset-slate-900"
      >
        {isMoving ? "Moving…" : "Move"}
      </button>
    </div>
  </div>
</Modal>
