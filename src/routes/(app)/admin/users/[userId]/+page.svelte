<script lang="ts">
  import { goto, invalidateAll } from "$app/navigation";
  import AdminTable from "$lib/components/AdminTable.svelte";
  import MetaTags from "$lib/components/MetaTags.svelte";
  import Modal from "$lib/components/Modal.svelte";
  import SoleOwnedTeamsWarning from "$lib/components/SoleOwnedTeamsWarning.svelte";
  import { slugify } from "$lib/counter";
  import type { PageData } from "./$types";

  const { data }: { data: PageData } = $props();

  const user = $derived(data.detail.user);

  const stats = $derived([
    {
      label: "Total Actions",
      value: data.detail.actionCount,
      growth: data.detail.growth.actions,
      activityLabel: "Performed",
      icon: "flash-outline",
      accent: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-50 dark:bg-amber-900/20",
      iconBg: "bg-amber-100 dark:bg-amber-900/40",
    },
    {
      label: "Counters Owned",
      value: data.detail.ownedCounters.length,
      growth: data.detail.growth.counters,
      activityLabel: "Created",
      icon: "trending-up-outline",
      accent: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-50 dark:bg-emerald-900/20",
      iconBg: "bg-emerald-100 dark:bg-emerald-900/40",
    },
    {
      label: "Dashboards Owned",
      value: data.detail.ownedDashboards.length,
      growth: data.detail.growth.dashboards,
      activityLabel: "Created",
      icon: "grid-outline",
      accent: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-50 dark:bg-blue-900/20",
      iconBg: "bg-blue-100 dark:bg-blue-900/40",
    },
    {
      label: "Team Memberships",
      value: data.detail.teams.length,
      growth: data.detail.growth.teams,
      activityLabel: "Joined",
      icon: "people-circle-outline",
      accent: "text-violet-600 dark:text-violet-400",
      iconBg: "bg-violet-100 dark:bg-violet-900/40",
    },
  ]);

  const periods = [
    { key: "last24Hours", label: "Last 24 hours" },
    { key: "last7Days", label: "Last 7 days" },
    { key: "last30Days", label: "Last 30 days" },
  ] as const;

  const visibilityBadges: Record<string, { class: string; label: string }> = {
    public: {
      class:
        "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
      label: "Public",
    },
    public_readonly: {
      class:
        "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
      label: "Public (read-only)",
    },
    private: {
      class:
        "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300",
      label: "Private",
    },
  };

  function getBadge(mode: string) {
    return visibilityBadges[mode] ?? visibilityBadges.private;
  }

  function getInitials(username: string | null): string {
    return (username?.[0] ?? "?").toUpperCase();
  }

  async function handleRoleChange(userId: string, roleId: number) {
    await fetch(`/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roleId }),
    });
    invalidateAll();
  }

  let showDeleteConfirm = $state(false);
  let isDeleting = $state(false);
  let deleteError = $state<string | null>(null);

  async function handleDeleteUser(userId: string) {
    if (isDeleting) return;
    isDeleting = true;
    deleteError = null;
    try {
      const response = await fetch(`/admin/users/${userId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        const names = (body.teams ?? [])
          .map((t: { name: string }) => t.name)
          .join(", ");
        deleteError = names
          ? `${body.error}: ${names}`
          : (body.error ?? "Failed to delete user");
        return;
      }
      showDeleteConfirm = false;
      goto("/admin/users");
    } finally {
      isDeleting = false;
    }
  }
</script>

<MetaTags
  title="User: {user.username ?? 'Unknown'} | Count Collab"
  description="Admin user detail"
  path="/admin/users/{user.id}"
/>

<div class="space-y-8">
  <!-- Back link -->
  <a
    href="/admin/users"
    class="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
  >
    <ion-icon name="arrow-back-outline" style="font-size: 16px;"></ion-icon>
    Back to Users
  </a>

  <!-- User header card -->
  <div
    class="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6"
  >
    <div
      class="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between"
    >
      <div class="flex items-start gap-4">
        {#if user.image}
          <img
            src={user.image}
            alt="{user.username ?? 'User'} avatar"
            class="h-16 w-16 shrink-0 rounded-full object-cover"
          />
        {:else}
          <div
            class="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xl font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-300"
          >
            {getInitials(user.username)}
          </div>
        {/if}
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {user.username ?? "—"}
          </h1>
          {#if user.email}
            <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {user.email}
            </p>
          {/if}
          <p class="mt-2 text-xs text-slate-400 dark:text-slate-500">
            Joined {new Date(user.createdAt).toLocaleDateString()}
          </p>
        </div>
      </div>

      <div class="flex items-center gap-3">
        <select
          value={user.roleId ?? ""}
          onchange={(e) => {
            const val = Number((e.target as HTMLSelectElement).value);
            if (val) handleRoleChange(user.id, val);
          }}
          class="rounded border border-slate-300 dark:border-slate-600 px-2 py-1 text-sm dark:bg-slate-700 dark:text-slate-100"
        >
          <option value="" disabled>No role</option>
          {#each data.allRoles as role (role.id)}
            <option value={role.id}>{role.name}</option>
          {/each}
        </select>
        <button
          type="button"
          onclick={() => (showDeleteConfirm = true)}
          class="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-100 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/40"
        >
          Delete
        </button>
      </div>
    </div>
  </div>

  <!-- Stats row -->
  <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    {#each stats as stat (stat.label)}
      <div
        class="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5"
      >
        <div class="flex items-start justify-between">
          <div>
            <p class="text-sm font-medium text-slate-500 dark:text-slate-400">
              {stat.label}
            </p>
            <p class="mt-2 text-3xl font-bold tabular-nums {stat.accent}">
              {stat.value.toLocaleString()}
            </p>
          </div>
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg {stat.iconBg}"
          >
            <ion-icon
              name={stat.icon}
              class={stat.accent}
              style="font-size: 20px;"
            ></ion-icon>
          </div>
        </div>
        <div class="mt-5 border-t border-slate-100 pt-4 dark:border-slate-700">
          <p
            class="mb-3 text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400"
          >
            {stat.activityLabel}
          </p>
          <dl class="grid grid-cols-3 gap-2">
            {#each periods as period (period.key)}
              <div class="min-w-0">
                <dt class="text-xs text-slate-500 dark:text-slate-400">
                  {period.label}
                </dt>
                <dd
                  class="mt-1 text-lg font-semibold tabular-nums {stat.growth[
                    period.key
                  ] > 0
                    ? stat.accent
                    : 'text-slate-500 dark:text-slate-400'}"
                >
                  +{stat.growth[period.key].toLocaleString()}
                </dd>
              </div>
            {/each}
          </dl>
        </div>
      </div>
    {/each}
  </div>

  <div class="space-y-3">
    <h2 class="text-lg font-semibold text-slate-900 dark:text-slate-100">
      Teams
    </h2>
    {#if data.detail.teams.length === 0}
      <p class="text-sm text-slate-500 dark:text-slate-400">
        No team memberships
      </p>
    {:else}
      <AdminTable
        columns={[
          { key: "name", label: "Name" },
          { key: "role", label: "Role" },
          { key: "members", label: "Members", align: "right" },
          { key: "counters", label: "Counters", align: "right" },
          { key: "dashboards", label: "Dashboards", align: "right" },
          { key: "createdAt", label: "Created" },
        ]}
        baseUrl="/admin/users/{user.id}"
      >
        {#snippet rows()}
          {#each data.detail.teams as team (team.id)}
            <tr>
              <td class="px-4 py-3">
                <a
                  href="/t/{team.id}"
                  class="font-medium text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  {team.name}
                </a>
              </td>
              <td
                class="px-4 py-3 capitalize text-slate-600 dark:text-slate-400"
                >{team.role}</td
              >
              <td
                class="px-4 py-3 text-right tabular-nums text-slate-600 dark:text-slate-400"
                >{team.memberCount.toLocaleString()}</td
              >
              <td
                class="px-4 py-3 text-right tabular-nums text-slate-600 dark:text-slate-400"
                >{team.counterCount.toLocaleString()}</td
              >
              <td
                class="px-4 py-3 text-right tabular-nums text-slate-600 dark:text-slate-400"
                >{team.dashboardCount.toLocaleString()}</td
              >
              <td class="px-4 py-3 text-slate-600 dark:text-slate-400"
                >{new Date(team.createdAt).toLocaleDateString()}</td
              >
            </tr>
          {/each}
        {/snippet}
      </AdminTable>
    {/if}
  </div>

  <!-- Counters table -->
  <div class="space-y-3">
    <h2 class="text-lg font-semibold text-slate-900 dark:text-slate-100">
      Counters
    </h2>
    {#if data.detail.ownedCounters.length === 0}
      <p class="text-sm text-slate-500 dark:text-slate-400">No counters</p>
    {:else}
      <AdminTable
        columns={[
          { key: "title", label: "Title" },
          { key: "count", label: "Count", align: "right" },
          { key: "actions", label: "Actions", align: "right" },
          { key: "visibility", label: "Visibility" },
          { key: "createdAt", label: "Created" },
          { key: "updatedAt", label: "Updated" },
        ]}
        baseUrl="/admin/users/{user.id}"
      >
        {#snippet rows()}
          {#each data.detail.ownedCounters as counter (counter.id)}
            <tr>
              <td class="px-4 py-3">
                <a
                  href="/c/{counter.id}/{slugify(counter.title)}"
                  class="font-medium text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  {counter.title}
                </a>
              </td>
              <td
                class="px-4 py-3 text-right tabular-nums text-slate-600 dark:text-slate-400"
              >
                {counter.count.toLocaleString()}
              </td>
              <td
                class="px-4 py-3 text-right tabular-nums text-slate-600 dark:text-slate-400"
              >
                {counter.actionCount.toLocaleString()}
              </td>
              <td class="px-4 py-3">
                <span
                  class="inline-block rounded-full px-2 py-0.5 text-xs font-medium {getBadge(
                    counter.visibilityMode,
                  ).class}"
                >
                  {getBadge(counter.visibilityMode).label}
                </span>
              </td>
              <td class="px-4 py-3 text-slate-600 dark:text-slate-400">
                {new Date(counter.createdAt).toLocaleDateString()}
              </td>
              <td class="px-4 py-3 text-slate-600 dark:text-slate-400">
                {new Date(counter.updatedAt).toLocaleDateString()}
              </td>
            </tr>
          {/each}
        {/snippet}
      </AdminTable>
    {/if}
  </div>

  <!-- Dashboards table -->
  <div class="space-y-3">
    <h2 class="text-lg font-semibold text-slate-900 dark:text-slate-100">
      Dashboards
    </h2>
    {#if data.detail.ownedDashboards.length === 0}
      <p class="text-sm text-slate-500 dark:text-slate-400">No dashboards</p>
    {:else}
      <AdminTable
        columns={[
          { key: "title", label: "Title" },
          { key: "visibility", label: "Visibility" },
          { key: "createdAt", label: "Created" },
          { key: "updatedAt", label: "Updated" },
        ]}
        baseUrl="/admin/users/{user.id}"
      >
        {#snippet rows()}
          {#each data.detail.ownedDashboards as dashboard (dashboard.id)}
            <tr>
              <td class="px-4 py-3">
                <a
                  href="/d/{dashboard.id}"
                  class="font-medium text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  {dashboard.title}
                </a>
              </td>
              <td class="px-4 py-3">
                <span
                  class="inline-block rounded-full px-2 py-0.5 text-xs font-medium {getBadge(
                    dashboard.visibilityMode,
                  ).class}"
                >
                  {getBadge(dashboard.visibilityMode).label}
                </span>
              </td>
              <td class="px-4 py-3 text-slate-600 dark:text-slate-400">
                {new Date(dashboard.createdAt).toLocaleDateString()}
              </td>
              <td class="px-4 py-3 text-slate-600 dark:text-slate-400">
                {new Date(dashboard.updatedAt).toLocaleDateString()}
              </td>
            </tr>
          {/each}
        {/snippet}
      </AdminTable>
    {/if}
  </div>
</div>

<Modal
  bind:open={showDeleteConfirm}
  title="Delete User?"
  describedBy="delete-user-description"
>
  {#if data.soleOwnedTeams.length > 0}
    <SoleOwnedTeamsWarning teams={data.soleOwnedTeams} isSelf={false} />
  {/if}
  <p
    id="delete-user-description"
    class="text-sm text-slate-600 dark:text-slate-400"
  >
    Are you sure you want to delete {user.username ?? "this user"}? This action
    cannot be undone.
  </p>
  {#if deleteError}
    <p class="text-sm text-red-600" role="alert">{deleteError}</p>
  {/if}
  <div class="flex items-center justify-end gap-3">
    <button
      type="button"
      onclick={() => (showDeleteConfirm = false)}
      class="text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
    >
      Cancel
    </button>
    <button
      type="button"
      onclick={() => handleDeleteUser(user.id)}
      disabled={isDeleting}
      class="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2 dark:focus:ring-offset-slate-900 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {isDeleting ? "Deleting..." : "Delete"}
    </button>
  </div>
</Modal>
