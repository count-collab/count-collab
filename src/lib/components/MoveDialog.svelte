<script lang="ts">
  import { tick } from "svelte";
  import { invalidateAll } from "$app/navigation";
  import Modal from "$lib/components/Modal.svelte";
  import SelectCard from "$lib/components/SelectCard.svelte";
  import { addMessageToast } from "$lib/components/ToastContainer.svelte";
  import type { TeamMemberRole } from "$lib/db/schema";
  import { teamRoleLabels } from "$lib/roles";

  type DashboardCounter = {
    id: string;
    title: string | null;
    teamId: string | null;
    owned: boolean;
  };

  type Props = {
    open: boolean;
    type: "counter" | "dashboard";
    entityId: string;
    isPrivate: boolean;
    /** The owning team, or null for a personal resource. */
    team: { id: string; name: string } | null;
    targets: { id: string; name: string; role: TeamMemberRole }[];
    dashboardCounters?: DashboardCounter[];
  };

  let {
    open = $bindable(),
    type,
    entityId,
    isPrivate,
    team,
    targets,
    dashboardCounters = [],
  }: Props = $props();

  const PERSONAL = "personal";
  const uid = $props.id();

  function roleWithArticle(role: TeamMemberRole): string {
    const label = teamRoleLabels[role].toLowerCase();
    return `${/^[aeiou]/.test(label) ? "an" : "a"} ${label}`;
  }

  const options = $derived([
    ...(team
      ? [{ value: PERSONAL, label: "Personal", hint: "Owned by you" }]
      : []),
    ...targets.map((option) => ({
      value: option.id,
      label: option.name,
      hint: `Team · You're ${roleWithArticle(option.role)}`,
    })),
  ]);

  let selected = $state("");
  const target = $derived(
    options.some((option) => option.value === selected)
      ? selected
      : (options[0]?.value ?? ""),
  );
  const targetTeam = $derived(targets.find((t) => t.id === target) ?? null);
  const ownedCounters = $derived(dashboardCounters.filter((c) => c.owned));
  const hasOtherCounters = $derived(
    dashboardCounters.some((c) => !c.owned && c.teamId !== targetTeam?.id),
  );

  let checkedCounterIds = $state<string[]>([]);
  let isMoving = $state(false);
  let errorMessage = $state<string | null>(null);
  let formEl = $state<HTMLFormElement>();

  $effect(() => {
    if (!open) return;
    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    checkedCounterIds = ownedCounters.map((counter) => counter.id);
    errorMessage = null;
    tick().then(() =>
      formEl?.querySelector<HTMLElement>("input:checked, button, a")?.focus(),
    );
    return () => {
      if (previous?.isConnected) previous.focus();
    };
  });

  function toggleCounter(id: string) {
    checkedCounterIds = checkedCounterIds.includes(id)
      ? checkedCounterIds.filter((value) => value !== id)
      : [...checkedCounterIds, id];
  }

  async function handleMove(event: SubmitEvent) {
    event.preventDefault();
    if (isMoving || !target) return;
    isMoving = true;
    errorMessage = null;

    const teamId = targetTeam?.id ?? null;
    const destination = targetTeam ? targetTeam.name : "your personal items";
    try {
      const response = await fetch(`/api/${type}s/${entityId}/transfer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          type === "dashboard"
            ? { teamId, counterIds: teamId ? checkedCounterIds : [] }
            : { teamId },
        ),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        errorMessage =
          body.message ?? body.error ?? `Failed to move this ${type}.`;
        return;
      }

      open = false;
      addMessageToast(`Moved to ${destination}.`);
      await invalidateAll();
    } catch {
      errorMessage = "Network error. Please try again.";
    } finally {
      isMoving = false;
    }
  }
</script>

<Modal
  bind:open
  title={team ? `Move ${type}` : "Move to team"}
  describedBy="{uid}-effects"
>
  <form bind:this={formEl} onsubmit={handleMove} class="space-y-4 text-sm">
    {#if options.length === 0}
      <p id="{uid}-effects" class="text-slate-600 dark:text-slate-400">
        Teams share counters and dashboards with a fixed group of people. To
        move this {type} into one, you need to be at least an Editor there.
      </p>
      <a
        href="/create?type=team"
        class="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
      >
        <ion-icon
          name="people-outline"
          style="font-size: 18px;"
          aria-hidden="true"
        ></ion-icon>
        Create a team
      </a>
    {:else}
      <fieldset class="min-w-0">
        <legend class="mb-2 font-medium text-slate-900 dark:text-slate-100">
          Move to
        </legend>
        <div class="-mx-1.5 max-h-64 space-y-2.5 overflow-y-auto p-1.5">
          {#each options as option (option.value)}
            <SelectCard
              type="radio"
              name="{uid}-target"
              checked={target === option.value}
              onselect={() => (selected = option.value)}
            >
              <span
                class="block truncate font-semibold text-slate-900 dark:text-slate-100"
                >{option.label}</span
              >
              <span class="block text-xs text-slate-500 dark:text-slate-400"
                >{option.hint}</span
              >
            </SelectCard>
          {/each}
        </div>
      </fieldset>

      <ul
        id="{uid}-effects"
        class="list-disc space-y-1.5 pl-5 text-slate-600 dark:text-slate-400"
      >
        {#if targetTeam}
          <li>
            <strong class="font-medium text-slate-900 dark:text-slate-100"
              >{targetTeam.name}</strong
            >
            will own this {type}, and all its members get access according to their
            role.
          </li>
          {#if targetTeam.role === "owner"}
            <li>Only team owners, like you, can move it out again.</li>
          {:else}
            <li class="font-medium text-amber-700 dark:text-amber-400">
              You won't be able to move it back yourself. Only a team owner can, and your role is {teamRoleLabels[targetTeam.role]}.
            </li>
          {/if}
        {:else}
          <li>You will own this {type} yourself.</li>
        {/if}
        {#if team}
          <li>
            Members of {team.name} lose the access they have through the team.
          </li>
          <li>
            {isPrivate
              ? "The current link stops working, and people who saved it lose it."
              : "People who saved it lose it."}
          </li>
        {/if}
      </ul>

      {#if targetTeam && ownedCounters.length > 0}
        <fieldset class="min-w-0 space-y-1">
          <legend class="font-medium text-slate-900 dark:text-slate-100">
            Move your counters on it too
          </legend>
          <div class="-mx-1.5 max-h-60 space-y-2.5 overflow-y-auto p-1.5">
            {#each ownedCounters as counter (counter.id)}
              <SelectCard
                type="checkbox"
                checked={checkedCounterIds.includes(counter.id)}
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
      {#if targetTeam && hasOtherCounters}
        <p class="text-xs text-slate-500 dark:text-slate-400">
          Team members only see other private counters on it if they already have
          access to them.
        </p>
      {/if}

      <div aria-live="polite">
        {#if errorMessage}
          <p class="text-red-600 dark:text-red-400">{errorMessage}</p>
        {/if}
      </div>

      <div class="flex items-center justify-end gap-3">
        <button
          type="button"
          onclick={() => (open = false)}
          class="text-slate-500 transition-colors hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isMoving}
          class="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:focus:ring-offset-slate-900"
        >
          {isMoving ? "Moving…" : "Move"}
        </button>
      </div>
    {/if}
  </form>
</Modal>
