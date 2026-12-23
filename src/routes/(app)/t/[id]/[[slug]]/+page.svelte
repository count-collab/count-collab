<script lang="ts">
  import {
    afterNavigate,
    goto,
    invalidateAll,
    replaceState,
  } from "$app/navigation";
  import { page } from "$app/stores";
  import CounterTile from "$lib/components/CounterTile.svelte";
  import DashboardCard from "$lib/components/DashboardCard.svelte";
  import MetaTags from "$lib/components/MetaTags.svelte";
  import Modal from "$lib/components/Modal.svelte";
  import MoveIntoTeamOverlay from "$lib/components/MoveIntoTeamOverlay.svelte";
  import ResourceHeader from "$lib/components/ResourceHeader.svelte";
  import RoleDialog from "$lib/components/RoleDialog.svelte";
  import Switch from "$lib/components/Switch.svelte";
  import TeamSettingsOverlay from "$lib/components/TeamSettingsOverlay.svelte";
  import { slugify } from "$lib/counter";
  import type { TeamJoinLinkRole, TeamMemberRole } from "$lib/db/schema";
  import {
    canAssignTeamRole,
    teamRoleDescriptions,
    teamRoleLabels,
    teamRoleOrder,
  } from "$lib/roles";
  import type { PageData } from "./$types";

  const { data }: { data: PageData } = $props();

  type TabId = "counters" | "dashboards" | "members";
  type Tab = { id: TabId; label: string; icon: string; count?: number };

  // Mirrors teamJoinLinkRoles; the schema module can't be imported client-side
  const joinLinkRoles: TeamJoinLinkRole[] = ["viewer", "incrementer", "editor"];

  const selectClass =
    "h-9 rounded-md border border-slate-300 px-3 text-sm bg-white text-slate-900 focus:border-blue-500 focus:outline-none dark:bg-slate-700 dark:text-slate-100 dark:border-slate-600 dark:focus:border-blue-400";
  const roleBadgeClass = (role: TeamMemberRole) =>
    role === "owner"
      ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
      : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300";

  const teamId = $derived(data.team.id);
  const currentUserId = $derived(data.session?.user?.id ?? null);
  const myMembership = $derived(
    data.members.find((m) => m.userId === currentUserId) ?? null,
  );
  // data.role is the acting role, which can be "owner" for platform admins who aren't members
  const displayRole = $derived(myMembership?.role ?? data.role);

  // ── Tabs ──
  const tabs = $derived<Tab[]>([
    {
      id: "counters",
      label: "Counters",
      icon: "pulse-outline",
      count: data.resources.counters.length,
    },
    {
      id: "dashboards",
      label: "Dashboards",
      icon: "apps-outline",
      count: data.resources.dashboards.length,
    },
    {
      id: "members",
      label: "Members",
      icon: "people-outline",
      count: data.members.length,
    },
  ]);

  const tabIds: TabId[] = ["counters", "dashboards", "members"];

  function tabFromUrl(url: URL): TabId {
    const tab = url.searchParams.get("tab");
    return tabIds.find((id) => id === tab) ?? "counters";
  }

  let showMoveOverlay = $state(false);
  let activeTab = $state<TabId>(tabFromUrl($page.url));

  // Shallow routing leaves $page.url stale, so re-sync only on real navigations
  afterNavigate(({ to }) => {
    if (to) activeTab = tabFromUrl(to.url);
  });

  function selectTab(id: TabId) {
    activeTab = id;
    const url = new URL(window.location.href);
    if (id === "counters") url.searchParams.delete("tab");
    else url.searchParams.set("tab", id);
    // Shallow replaceState: load reads url.search, so goto would refetch
    replaceState(url, $page.state);
  }

  // ── Settings overlay ──
  let showSettings = $state(false);
  let settingsButton = $state<HTMLButtonElement | null>(null);
  let showActionsMenu = $state(false);
  let actionsButton = $state<HTMLButtonElement | null>(null);

  /** On small screens the buttons are hidden, so focus returns to the menu instead. */
  function focusAction(button: HTMLButtonElement | null) {
    button?.focus();
    if (document.activeElement !== button) actionsButton?.focus();
  }

  function handleTabKeydown(event: KeyboardEvent, index: number) {
    const targets: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: tabs.length - 1,
    };
    if (!(event.key in targets)) return;
    event.preventDefault();
    const next = tabs[(targets[event.key] + tabs.length) % tabs.length];
    selectTab(next.id);
    document.getElementById(`team-tab-${next.id}`)?.focus();
  }

  // ── Helpers ──
  type SendResult =
    | { ok: true; body: Record<string, unknown> }
    | { ok: false; error: string };

  async function send(
    url: string,
    method: string,
    payload?: unknown,
  ): Promise<SendResult> {
    try {
      const response = await fetch(url, {
        method,
        headers:
          payload === undefined
            ? undefined
            : { "Content-Type": "application/json" },
        body: payload === undefined ? undefined : JSON.stringify(payload),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        const fieldError = Object.values(
          (body.errors ?? {}) as Record<string, string[] | undefined>,
        ).flat()[0];
        return {
          ok: false,
          error:
            body.error ??
            body.message ??
            fieldError ??
            "Something went wrong. Please try again.",
        };
      }
      return { ok: true, body };
    } catch {
      return { ok: false, error: "Network error. Please try again." };
    }
  }

  function focusSoon(el: HTMLElement | null) {
    setTimeout(() => el?.focus(), 50);
  }

  function assignableRoles(currentRole: TeamMemberRole | null): TeamMemberRole[] {
    return teamRoleOrder.filter(
      (r) => r === currentRole || canAssignTeamRole(data.role, currentRole, r),
    );
  }

  // ── Leave ──
  let showLeaveModal = $state(false);
  let leaveError = $state<string | null>(null);
  let isLeaving = $state(false);
  let leaveButton = $state<HTMLButtonElement | null>(null);
  let leaveCancelButton = $state<HTMLButtonElement | null>(null);

  function openLeaveModal() {
    leaveError = null;
    showLeaveModal = true;
    focusSoon(leaveCancelButton);
  }

  function closeLeaveModal() {
    showLeaveModal = false;
    focusAction(leaveButton);
  }

  async function handleLeave() {
    if (isLeaving || !currentUserId) return;
    isLeaving = true;
    leaveError = null;
    const result = await send(
      `/t/${teamId}/members/${currentUserId}`,
      "DELETE",
    );
    isLeaving = false;
    if (!result.ok) {
      leaveError = result.error;
      return;
    }
    showLeaveModal = false;
    await goto("/home?tab=teams");
  }

  // ── Members ──
  let membersError = $state<string | null>(null);

  let showRoleDialog = $state(false);
  let roleDialogMember = $state<{
    kind: "member" | "invitation";
    userId: string;
    label: string;
    role: TeamMemberRole;
  } | null>(null);
  let roleDialogError = $state<string | null>(null);
  const roleDialogRoles = $derived(
    roleDialogMember
      ? assignableRoles(roleDialogMember.role).map((r) => ({
          value: r,
          label: teamRoleLabels[r],
          description: teamRoleDescriptions[r],
        }))
      : [],
  );

  function openRoleDialog(
    kind: "member" | "invitation",
    userId: string,
    label: string,
    role: TeamMemberRole,
  ) {
    roleDialogMember = { kind, userId, label, role };
    roleDialogError = null;
    showRoleDialog = true;
  }

  async function handleMemberRoleChange(
    userId: string,
    role: string,
  ): Promise<boolean> {
    roleDialogError = null;
    const result = await send(`/t/${teamId}/members/${userId}`, "PATCH", {
      role,
    });
    if (!result.ok) {
      roleDialogError = result.error;
      return false;
    }
    await invalidateAll();
    return true;
  }

  async function handleRemoveMember(userId: string) {
    membersError = null;
    const result = await send(`/t/${teamId}/members/${userId}`, "DELETE");
    if (!result.ok) {
      membersError = result.error;
      return;
    }
    await invalidateAll();
  }

  // ── Invite ──
  let inviteUsername = $state("");
  let inviteRole = $state<TeamMemberRole>("viewer");
  let inviteError = $state<string | null>(null);
  let inviteSuccess = $state<string | null>(null);
  let isInviting = $state(false);
  const inviteRoleOptions = $derived(assignableRoles(null));

  async function handleInvite(event: SubmitEvent) {
    event.preventDefault();
    const username = inviteUsername.trim();
    if (isInviting || !username) return;
    isInviting = true;
    inviteError = null;
    inviteSuccess = null;
    const result = await send(`/t/${teamId}/members`, "POST", {
      username,
      role: inviteRole,
    });
    isInviting = false;
    if (!result.ok) {
      inviteError = result.error;
      return;
    }
    inviteSuccess = "If this user exists, they will receive an invitation";
    inviteUsername = "";
    await invalidateAll();
  }

  // ── Invitations ──
  async function handleInvitationRoleChange(
    userId: string,
    role: string,
  ): Promise<boolean> {
    roleDialogError = null;
    const result = await send(
      `/t/${teamId}/invitations/${userId}`,
      "PATCH",
      { role },
    );
    if (!result.ok) {
      roleDialogError = result.error;
      return false;
    }
    await invalidateAll();
    return true;
  }

  async function handleCancelInvitation(userId: string) {
    membersError = null;
    const result = await send(`/t/${teamId}/invitations/${userId}`, "DELETE");
    if (!result.ok) {
      membersError = result.error;
      return;
    }
    await invalidateAll();
  }

  // ── Join link ──
  let joinLinkError = $state<string | null>(null);
  let isUpdatingJoinLink = $state(false);
  let copySuccess = $state(false);
  let showResetModal = $state(false);
  let resetButton = $state<HTMLButtonElement | null>(null);
  let resetCancelButton = $state<HTMLButtonElement | null>(null);

  const joinEnabled = $derived(!!data.joinToken);
  const joinUrl = $derived(
    data.joinToken
      ? `${$page.url.origin}/t/${teamId}/join?token=${encodeURIComponent(data.joinToken)}`
      : "",
  );

  async function setJoinLinkEnabled(enabled: boolean) {
    if (isUpdatingJoinLink) return;
    isUpdatingJoinLink = true;
    joinLinkError = null;
    const result = await send(
      `/api/teams/${teamId}/join-link`,
      enabled ? "POST" : "DELETE",
    );
    if (result.ok) {
      await invalidateAll();
    } else {
      joinLinkError = result.error;
    }
    isUpdatingJoinLink = false;
  }

  async function handleJoinRoleChange(select: HTMLSelectElement) {
    joinLinkError = null;
    const result = await send(`/api/teams/${teamId}/join-link`, "PATCH", {
      role: select.value,
    });
    if (!result.ok) {
      select.value = data.joinRole ?? "viewer";
      joinLinkError = result.error;
      return;
    }
    await invalidateAll();
  }

  async function copyJoinLink() {
    try {
      await navigator.clipboard.writeText(joinUrl);
      copySuccess = true;
      setTimeout(() => (copySuccess = false), 2000);
    } catch {
      // fallback: text is already select-all
    }
  }

  function openResetModal() {
    showResetModal = true;
    focusSoon(resetCancelButton);
  }

  function closeResetModal() {
    showResetModal = false;
    resetButton?.focus();
  }

  async function handleResetLink() {
    await setJoinLinkEnabled(true);
    closeResetModal();
  }
</script>

<MetaTags
  title={data.title}
  description={data.team.description ?? `${data.team.name} on Count Collab`}
  path="/t/{data.team.id}/{slugify(data.team.name)}"
/>

<div class="flex flex-col">
  <!-- Header -->
  <ResourceHeader title={data.team.name} description={data.team.description}>
    {#snippet actions()}
      {#if data.canManage || myMembership}
        <div class="hidden sm:flex gap-2 shrink-0">
          {#if data.canManage}
            <button
              type="button"
              bind:this={settingsButton}
              onclick={() => (showSettings = true)}
              class="px-3 py-1.5 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 transition inline-flex items-center gap-1.5 dark:border-slate-600 dark:hover:bg-slate-700"
            >
              <ion-icon name="settings-outline" style="font-size: 16px;"
              ></ion-icon>
              Settings
            </button>
          {/if}
          {#if myMembership}
            <button
              type="button"
              bind:this={leaveButton}
              onclick={openLeaveModal}
              class="px-3 py-1.5 text-sm border border-red-300 text-red-600 rounded-lg hover:bg-red-50 transition inline-flex items-center gap-1.5 dark:border-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
            >
              <ion-icon name="exit-outline" style="font-size: 16px;"
              ></ion-icon>
              Leave team
            </button>
          {/if}
        </div>

        <div class="relative sm:hidden shrink-0">
          <button
            type="button"
            bind:this={actionsButton}
            onclick={() => (showActionsMenu = !showActionsMenu)}
            aria-label="Team actions"
            aria-expanded={showActionsMenu}
            class="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 hover:bg-slate-100 transition dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <ion-icon name="ellipsis-vertical" style="font-size: 20px;"
            ></ion-icon>
          </button>
          {#if showActionsMenu}
            <button
              type="button"
              class="fixed inset-0 z-40"
              aria-label="Close menu"
              onclick={() => (showActionsMenu = false)}
            ></button>
            <div
              class="absolute right-0 top-full mt-1 z-50 w-44 bg-white rounded-lg shadow-lg border border-slate-200 py-1 dark:bg-slate-800 dark:shadow-slate-900/50 dark:border-slate-700"
            >
              {#if data.canManage}
                <button
                  type="button"
                  onclick={() => {
                    showActionsMenu = false;
                    showSettings = true;
                  }}
                  class="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  <ion-icon name="settings-outline" style="font-size: 16px;"
                  ></ion-icon>
                  Settings
                </button>
              {/if}
              {#if myMembership}
                <button
                  type="button"
                  onclick={() => {
                    showActionsMenu = false;
                    openLeaveModal();
                  }}
                  class="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                >
                  <ion-icon name="exit-outline" style="font-size: 16px;"
                  ></ion-icon>
                  Leave team
                </button>
              {/if}
            </div>
          {/if}
        </div>
      {/if}
    {/snippet}

    {#snippet details()}
      {#if displayRole}
        <span
          class="text-xs px-2 py-0.5 rounded-full {roleBadgeClass(displayRole)}"
        >
          <span class="sr-only">Your role:</span>
          {teamRoleLabels[displayRole]}
        </span>
      {/if}
      <span class="text-xs text-slate-400 dark:text-slate-500">
        Created {new Date(data.team.createdAt).toLocaleDateString()}
      </span>
    {/snippet}
  </ResourceHeader>

  <!-- Tabs -->
  <div
    role="tablist"
    aria-label="Team sections"
    class="flex sm:gap-1 border-b border-slate-200 dark:border-slate-700 mb-8"
  >
    {#each tabs as tab, index (tab.id)}
      <button
        type="button"
        role="tab"
        id="team-tab-{tab.id}"
        aria-selected={activeTab === tab.id}
        aria-controls="team-tabpanel"
        tabindex={activeTab === tab.id ? 0 : -1}
        onclick={() => selectTab(tab.id)}
        onkeydown={(e) => handleTabKeydown(e, index)}
        class="inline-flex flex-1 sm:flex-none items-center justify-center gap-1 sm:gap-1.5 px-1 sm:px-4 py-2 -mb-px border-b-2 text-[13px] sm:text-sm font-medium whitespace-nowrap transition-colors {activeTab ===
        tab.id
          ? 'text-blue-600 dark:text-blue-400 border-blue-600 dark:border-blue-400'
          : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}"
      >
        <ion-icon
          name={tab.icon}
          class="max-sm:hidden"
          style="font-size: 16px;"
          aria-hidden="true"
        ></ion-icon>
        {tab.label}
        {#if tab.count !== undefined}
          <span
            class="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-1.5 sm:px-2 py-0.5 text-xs font-medium text-slate-600 dark:text-slate-300"
          >
            {tab.count}
          </span>
        {/if}
      </button>
    {/each}
  </div>

  <div
    id="team-tabpanel"
    role="tabpanel"
    aria-labelledby="team-tab-{activeTab}"
  >
    {#if activeTab === "counters"}
      <section>
        {#if data.canEditResources}
          <div class="flex justify-end gap-2 mb-4">
            <button
              type="button"
              onclick={() => (showMoveOverlay = true)}
              class="px-3 py-1.5 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 transition inline-flex items-center gap-1.5 dark:border-slate-600 dark:hover:bg-slate-700"
            >
              <ion-icon name="swap-horizontal-outline" style="font-size: 16px;"
              ></ion-icon>
              Move existing
            </button>
            <a
              href="/create?type=counter&teamId={data.team.id}"
              class="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition inline-flex items-center gap-1.5"
            >
              <ion-icon name="add-outline" style="font-size: 16px;"></ion-icon>
              New counter
            </a>
          </div>
        {/if}
        {#if data.resources.counters.length === 0}
          <div
            class="rounded-xl border border-dashed border-slate-300 dark:border-slate-600 p-8 text-center"
          >
            <ion-icon
              name="pulse-outline"
              class="text-slate-300 dark:text-slate-600"
              style="font-size: 40px;"
            ></ion-icon>
            <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">
              This team doesn't have any counters yet.
            </p>
          </div>
        {:else}
          <ul
            class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {#each data.resources.counters as counter (counter.id)}
              <li>
                <CounterTile
                  {counter}
                  canCount={counter.canCount}
                  source="team"
                >
                  {#snippet details()}
                    {#if counter.description}
                      <p
                        class="truncate text-sm text-slate-500 dark:text-slate-400"
                      >
                        {counter.description}
                      </p>
                    {/if}
                  {/snippet}
                </CounterTile>
              </li>
            {/each}
          </ul>
        {/if}
      </section>
    {:else if activeTab === "dashboards"}
      <section>
        {#if data.canEditResources}
          <div class="flex justify-end gap-2 mb-4">
            <button
              type="button"
              onclick={() => (showMoveOverlay = true)}
              class="px-3 py-1.5 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 transition inline-flex items-center gap-1.5 dark:border-slate-600 dark:hover:bg-slate-700"
            >
              <ion-icon name="swap-horizontal-outline" style="font-size: 16px;"
              ></ion-icon>
              Move existing
            </button>
            <a
              href="/create?type=dashboard&teamId={data.team.id}"
              class="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition inline-flex items-center gap-1.5"
            >
              <ion-icon name="add-outline" style="font-size: 16px;"></ion-icon>
              New dashboard
            </a>
          </div>
        {/if}
        {#if data.resources.dashboards.length === 0}
          <div
            class="rounded-xl border border-dashed border-slate-300 dark:border-slate-600 p-8 text-center"
          >
            <ion-icon
              name="apps-outline"
              class="text-slate-300 dark:text-slate-600"
              style="font-size: 40px;"
            ></ion-icon>
            <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">
              This team doesn't have any dashboards yet.
            </p>
          </div>
        {:else}
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {#each data.resources.dashboards as dashboard (dashboard.id)}
              <DashboardCard {dashboard} />
            {/each}
          </div>
        {/if}
      </section>
    {:else if activeTab === "members"}
      <div class="space-y-8">
        <div aria-live="polite">
          {#if membersError}
            <p role="alert" class="text-sm text-red-600 dark:text-red-400">
              {membersError}
            </p>
          {/if}
        </div>

        {#if data.canManage}
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            <div>
              {@render joinLinkSection()}
            </div>
            <div class="space-y-8">
              {@render inviteSection()}
              {#if data.invitations.length > 0}
                {@render invitationsSection()}
              {/if}
              {@render memberList()}
            </div>
          </div>
        {:else}
          {@render memberList()}
        {/if}
      </div>
    {/if}
  </div>
</div>

{#if data.canEditResources && data.role}
  <MoveIntoTeamOverlay
    bind:open={showMoveOverlay}
    type={activeTab === "dashboards" ? "dashboards" : "counters"}
    team={{ id: data.team.id, name: data.team.name }}
    role={data.role}
  />
{/if}

{#snippet inviteSection()}
  <section class="space-y-4">
    <h2 class="text-lg font-semibold text-slate-900 dark:text-slate-100">
      Invite member
    </h2>
    <form onsubmit={handleInvite} class="flex gap-2 items-end">
      <div class="flex-1">
        <label
          class="block text-xs text-slate-500 dark:text-slate-400 mb-1"
          for="team-invite-username">Username</label
        >
        <input
          id="team-invite-username"
          type="text"
          bind:value={inviteUsername}
          placeholder="username"
          autocomplete="off"
          class="w-full h-9 rounded-md border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 px-3 text-sm focus:border-blue-500 focus:outline-none dark:bg-slate-700 dark:text-slate-100 dark:border-slate-600 dark:placeholder:text-slate-500 dark:focus:border-blue-400"
        />
      </div>
      <div>
        <label
          class="block text-xs text-slate-500 dark:text-slate-400 mb-1"
          for="team-invite-role">Role</label
        >
        <select id="team-invite-role" bind:value={inviteRole} class={selectClass}>
          {#each inviteRoleOptions as r (r)}
            <option value={r}>{teamRoleLabels[r]}</option>
          {/each}
        </select>
      </div>
      <button
        type="submit"
        disabled={isInviting || !inviteUsername.trim()}
        class="h-9 px-4 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition disabled:opacity-50"
      >
        Invite
      </button>
    </form>

    <div aria-live="polite">
      {#if inviteError}
        <p role="alert" class="text-sm text-red-600 dark:text-red-400">
          {inviteError}
        </p>
      {/if}
      {#if inviteSuccess}
        <p class="text-sm text-green-600 dark:text-green-400">
          {inviteSuccess}
        </p>
      {/if}
    </div>
  </section>
{/snippet}

{#snippet invitationsSection()}
  <section class="space-y-4">
    <h2 class="text-lg font-semibold text-slate-900 dark:text-slate-100">
      Pending invitations
    </h2>
    <ul class="divide-y divide-slate-200 dark:divide-slate-700">
      {#each data.invitations as invitation (invitation.id)}
        {@const label = invitation.username ?? "Unknown"}
        <li class="flex items-center justify-between gap-3 py-3">
          <div class="flex items-center gap-3 min-w-0">
            {#if invitation.image}
              <img src={invitation.image} alt="" class="w-8 h-8 rounded-full" />
            {:else}
              <div
                class="w-8 h-8 shrink-0 rounded-full bg-slate-200 flex items-center justify-center text-xs text-slate-600 dark:bg-slate-700 dark:text-slate-400"
              >
                {(invitation.username ?? "?")[0]}
              </div>
            {/if}
            <div class="min-w-0">
              <p
                class="text-sm font-medium text-slate-900 dark:text-slate-100 truncate"
              >
                {label}
              </p>
              <p class="text-xs text-slate-400 dark:text-slate-500">
                {#if invitation.inviterUsername}
                  Invited by @{invitation.inviterUsername}<span
                    aria-hidden="true"
                    class="mx-1">·</span
                  >
                {/if}{teamRoleLabels[invitation.role]}
              </p>
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            {#if canAssignTeamRole(data.role, invitation.role, null)}
              <button
                type="button"
                onclick={() =>
                  openRoleDialog(
                    "invitation",
                    invitation.userId,
                    label,
                    invitation.role,
                  )}
                class="inline-flex items-center justify-center p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:text-slate-500 dark:hover:text-blue-400 dark:hover:bg-slate-800 transition-colors"
                aria-label="Edit role for invitation to {label}"
                title="Edit role for invitation to {label}"
              >
                <ion-icon
                  name="pencil"
                  class="block"
                  style="font-size: 18px;"
                  aria-hidden="true"
                ></ion-icon>
              </button>
              <button
                type="button"
                onclick={() => handleCancelInvitation(invitation.userId)}
                class="inline-flex items-center justify-center p-1.5 text-slate-400 hover:text-red-500 dark:text-slate-500 dark:hover:text-red-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Cancel invitation for {label}"
              >
                <ion-icon
                  name="close-outline"
                  class="block"
                  style="font-size: 18px;"
                  aria-hidden="true"
                ></ion-icon>
              </button>
            {:else}
              <span
                class="text-xs px-2 py-0.5 rounded-full {roleBadgeClass(
                  invitation.role,
                )}"
              >
                {teamRoleLabels[invitation.role]}
              </span>
            {/if}
          </div>
        </li>
      {/each}
    </ul>
  </section>
{/snippet}

{#snippet joinLinkSection()}
  <section class="space-y-4">
    <h2 class="text-lg font-semibold text-slate-900 dark:text-slate-100">
      Join link
    </h2>
    <p class="text-sm text-slate-600 dark:text-slate-400">
      Anyone signed in with this link can join the team.
    </p>
    <Switch
      bind:checked={() => joinEnabled, (v) => setJoinLinkEnabled(v)}
      label="Enable join link"
      disabled={isUpdatingJoinLink}
    />

    {#if joinEnabled}
      <div class="flex items-center gap-2">
        <p
          class="flex-1 min-w-0 text-sm text-slate-500 bg-slate-50 rounded-md px-3 py-2 font-mono select-all truncate dark:text-slate-400 dark:bg-slate-700"
          data-testid="team-join-url"
        >
          {joinUrl}
        </p>
        <button
          type="button"
          onclick={copyJoinLink}
          class="shrink-0 px-3 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 transition inline-flex items-center gap-1.5 dark:border-slate-600 dark:hover:bg-slate-700"
        >
          {#if copySuccess}
            <ion-icon
              name="checkmark-outline"
              style="font-size: 16px;"
              class="text-green-600 dark:text-green-400"
            ></ion-icon>
            Copied
          {:else}
            <ion-icon name="copy-outline" style="font-size: 16px;"></ion-icon>
            Copy
          {/if}
        </button>
      </div>

      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <label
            class="block text-xs text-slate-500 dark:text-slate-400 mb-1"
            for="team-join-role">Joins as</label
          >
          <select
            id="team-join-role"
            value={data.joinRole ?? "viewer"}
            onchange={(e) => handleJoinRoleChange(e.currentTarget)}
            class={selectClass}
          >
            {#each joinLinkRoles as r (r)}
              <option value={r}>{teamRoleLabels[r]}</option>
            {/each}
          </select>
        </div>
        <button
          type="button"
          bind:this={resetButton}
          onclick={openResetModal}
          disabled={isUpdatingJoinLink}
          class="px-3 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 transition inline-flex items-center gap-1.5 dark:border-slate-600 dark:hover:bg-slate-700 disabled:opacity-50"
        >
          <ion-icon name="refresh-outline" style="font-size: 16px;"></ion-icon>
          Reset link
        </button>
      </div>
    {/if}

    <div aria-live="polite">
      {#if joinLinkError}
        <p role="alert" class="text-sm text-red-600 dark:text-red-400">
          {joinLinkError}
        </p>
      {/if}
    </div>
  </section>
{/snippet}

{#snippet memberList()}
  <section class="space-y-4">
    <h2 class="text-lg font-semibold text-slate-900 dark:text-slate-100">
      Members
    </h2>
    <ul class="divide-y divide-slate-200 dark:divide-slate-700">
      {#each data.members as member (member.userId)}
        {@const label = member.username ?? "Unknown"}
        {@const isSelf = member.userId === currentUserId}
        {@const canModify =
          data.canManage && canAssignTeamRole(data.role, member.role, null)}
        <li class="flex items-center justify-between gap-3 py-3">
          <div class="flex items-center gap-3 min-w-0">
            {#if member.image}
              <img src={member.image} alt="" class="w-8 h-8 rounded-full" />
            {:else}
              <div
                class="w-8 h-8 shrink-0 rounded-full bg-slate-200 flex items-center justify-center text-xs text-slate-600 dark:bg-slate-700 dark:text-slate-400"
              >
                {(member.username ?? "?")[0]}
              </div>
            {/if}
            <div class="min-w-0">
              <p
                class="text-sm font-medium text-slate-900 dark:text-slate-100 truncate"
              >
                {label}
                {#if isSelf}
                  <span
                    class="text-xs font-normal text-slate-400 dark:text-slate-500"
                    >(you)</span
                  >
                {/if}
              </p>
              <p class="text-xs text-slate-400 dark:text-slate-500">
                <span>Joined {new Date(member.joinedAt).toLocaleDateString()}</span><span aria-hidden="true">&nbsp;·&nbsp;</span><span>{teamRoleLabels[member.role]}</span>
              </p>
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            {#if canModify}
              <button
                type="button"
                onclick={() =>
                  openRoleDialog("member", member.userId, label, member.role)}
                class="inline-flex items-center justify-center p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:text-slate-500 dark:hover:text-blue-400 dark:hover:bg-slate-800 transition-colors"
                aria-label="Edit role for {label}"
                title="Edit role for {label}"
              >
                <ion-icon
                  name="pencil"
                  class="block"
                  style="font-size: 18px;"
                  aria-hidden="true"
                ></ion-icon>
              </button>
            {:else}
              <span
                class="text-xs px-2 py-0.5 rounded-full {roleBadgeClass(
                  member.role,
                )}"
              >
                {teamRoleLabels[member.role]}
              </span>
            {/if}
            {#if isSelf}
              <button
                type="button"
                onclick={openLeaveModal}
                class="inline-flex items-center justify-center p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:text-slate-500 dark:hover:text-red-400 dark:hover:bg-red-900/20 transition-colors"
                aria-label="Leave {data.team.name}"
                title="Leave {data.team.name}"
              >
                <ion-icon
                  name="exit-outline"
                  class="block"
                  style="font-size: 18px;"
                  aria-hidden="true"
                ></ion-icon>
              </button>
            {:else if canModify}
              <button
                type="button"
                onclick={() => handleRemoveMember(member.userId)}
                class="inline-flex items-center justify-center p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:text-slate-500 dark:hover:text-red-400 dark:hover:bg-red-900/20 transition-colors"
                aria-label="Remove {label}"
                title="Remove {label}"
              >
                <ion-icon
                  name="trash-outline"
                  class="block"
                  style="font-size: 18px;"
                  aria-hidden="true"
                ></ion-icon>
              </button>
            {/if}
          </div>
        </li>
      {/each}
    </ul>
  </section>
{/snippet}

{#if roleDialogMember}
  {@const target = roleDialogMember}
  <RoleDialog
    bind:open={showRoleDialog}
    title="Change role for {target.label}"
    currentRole={target.role}
    roles={roleDialogRoles}
    error={roleDialogError}
    onselect={(role) =>
      target.kind === "invitation"
        ? handleInvitationRoleChange(target.userId, role)
        : handleMemberRoleChange(target.userId, role)}
  />
{/if}

<Modal
  bind:open={showLeaveModal}
  title="Leave team?"
  describedBy="leave-team-description"
  onclose={() => focusAction(leaveButton)}
>
  <div class="space-y-4">
    <p
      id="leave-team-description"
      class="text-sm text-slate-700 dark:text-slate-300"
    >
      You will lose access to {data.team.name} and its private counters and
      dashboards unless someone invites you again.
    </p>
    <div aria-live="polite">
      {#if leaveError}
        <p role="alert" class="text-sm text-red-600 dark:text-red-400">
          {leaveError}
        </p>
      {/if}
    </div>
    <div class="flex items-center justify-end gap-3">
      <button
        type="button"
        bind:this={leaveCancelButton}
        onclick={closeLeaveModal}
        class="text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
      >
        Cancel
      </button>
      <button
        type="button"
        onclick={handleLeave}
        disabled={isLeaving}
        class="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2 dark:focus:ring-offset-slate-900 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLeaving ? "Leaving…" : "Leave team"}
      </button>
    </div>
  </div>
</Modal>

<Modal
  bind:open={showResetModal}
  title="Reset join link?"
  describedBy="reset-join-link-description"
  onclose={() => resetButton?.focus()}
>
  <div class="space-y-4">
    <p
      id="reset-join-link-description"
      class="text-sm text-slate-700 dark:text-slate-300"
    >
      A new link will be generated. The current link stops working
      immediately, so anyone who hasn't joined yet will need the new one.
    </p>
    <div class="flex items-center justify-end gap-3">
      <button
        type="button"
        bind:this={resetCancelButton}
        onclick={closeResetModal}
        class="text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
      >
        Cancel
      </button>
      <button
        type="button"
        onclick={handleResetLink}
        disabled={isUpdatingJoinLink}
        class="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2 dark:focus:ring-offset-slate-900 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Reset link
      </button>
    </div>
  </div>
</Modal>

{#if data.canManage}
  <TeamSettingsOverlay
    bind:open={showSettings}
    team={data.team}
    canDelete={data.canDelete}
    counterCount={data.resources.counters.length}
    dashboardCount={data.resources.dashboards.length}
    onclose={() => focusAction(settingsButton)}
  />
{/if}
