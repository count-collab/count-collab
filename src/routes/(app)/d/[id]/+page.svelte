<script lang="ts">
  
  import posthog from "posthog-js";
import { browser } from "$app/environment";
  import { goto, invalidate } from "$app/navigation";
  import AddCounterOverlay from "$lib/components/AddCounterOverlay.svelte";
  import DashboardSettingsOverlay from "$lib/components/DashboardSettingsOverlay.svelte";
  import LeaveModal from "$lib/components/LeaveModal.svelte";
  import MetaTags from "$lib/components/MetaTags.svelte";
  import Modal from "$lib/components/Modal.svelte";
  import ResourceHeader from "$lib/components/ResourceHeader.svelte";
  import RollingNumber from "$lib/components/RollingNumber.svelte";
  import ShareSheet from "$lib/components/ShareSheet.svelte";
  import SharingOverlay from "$lib/components/SharingOverlay.svelte";
  import { counterUrl } from "$lib/counter";
  import type { DashboardVisibilityMode } from "$lib/db/schema";
  import { onCounterUpdated } from "$lib/stores/counters";
  import {
    onDashboardItemAdded,
    onDashboardItemRemoved,
    onDashboardUpdated,
  } from "$lib/stores/dashboards";
  import { rateLimit } from "$lib/stores/ratelimit";
  import { subscribeRoom } from "$lib/stores/socket";
  import { resolveShareToken } from "$lib/utils/socket-rooms";
  import type { PageData } from "./$types";

  const { data }: { data: PageData } = $props();

  const visibilityLabels: Record<DashboardVisibilityMode, string> = {
    public: "Public",
    private: "Private",
  };
  const visibilityDescriptions: Record<DashboardVisibilityMode, string> = {
    public: "Anyone with the link can view.",
    private:
      "Only people you invite or share the link with.",
  };
  const visibilityBadgeClasses: Record<DashboardVisibilityMode, string> = {
    public:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
    private:
      "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300",
  };

  const visibilityMode = $derived(
    data.dashboard.visibilityMode as DashboardVisibilityMode,
  );

  const dashboardCounters = $derived.by(() => {
    const owned = new Set(data.ownedCounterIdsOnDashboard);
    const byId = new Map<
      string,
      { id: string; title: string | null; teamId: string | null; owned: boolean }
    >();
    for (const { item, counter } of data.items) {
      if (byId.has(item.counterId)) continue;
      byId.set(item.counterId, {
        id: item.counterId,
        title: counter?.title ?? null,
        teamId: counter?.teamId ?? null,
        owned: owned.has(item.counterId),
      });
    }
    return [...byId.values()];
  });

  // Optimistic counts per counter
  let optimisticCounts = $state<Record<string, number>>({});
  let errorMessage = $state<string | null>(null);
  let incrementingCounters = $state<Record<string, boolean>>({});

  // Edit overlay state
  let showEditModal = $state(false);

  // Delete confirmation state
  let showDeleteConfirm = $state(false);
  let isDeleting = $state(false);

  // Share modal state
  let showShareSheet = $state(false);
  let showPeopleOverlay = $state(false);
  let showLeaveModal = $state(false);

  const canLeave = $derived(data.isDirectMember && !data.canManage);
  const shareToken = $derived(
    browser ? resolveShareToken(data, window.location.href) : data.shareToken,
  );
  const isFullLink = $derived(visibilityMode !== "private" || !!shareToken);
  const shareRole = $derived(
    data.isOwner
      ? "owner"
      : (data.memberRole ?? (data.session?.user ? "user" : "guest")),
  );

  async function handleLeft() {
    // A private page is no longer accessible without the role
    if (visibilityMode === "private" && !data.hasValidToken && !data.teamRole) {
      await goto("/home");
      return;
    }
    await invalidate(`dashboard:${data.dashboard.id}`);
  }

  // Actions dropdown state
  let showActionsMenu = $state(false);

  // Edit mode (drag & drop)
  let editMode = $state(false);
  let draggedItemId = $state<number | null>(null);
  let dragDropTarget = $state<{ x: number; y: number } | null>(null);
  let hoveredEmptyCell = $state<{ x: number; y: number } | null>(null);

  // Add counter modal
  let showAddCounterModal = $state(false);
  let addCounterTargetCell = $state<{ x: number; y: number } | null>(null);

  // Grid dimensions
  const gridCols = $derived(data.dashboard.gridColumns);

  const sizeOptions = $derived(
    [1, 2].flatMap((rows) =>
      Array.from({ length: gridCols }, (_, i) => ({
        cols: i + 1,
        rows,
        label: `${i + 1}×${rows}`,
      })),
    ),
  );

  const draggedItem = $derived(
    draggedItemId !== null
      ? (data.items.find((i) => i.item.id === draggedItemId)?.item ?? null)
      : null,
  );

  const dragPreviewPosition = $derived.by(() => {
    if (!draggedItem || !dragDropTarget) return null;
    const w = draggedItem.sizeColumns;
    const h = draggedItem.sizeRows;
    const clampedX = Math.min(Math.max(0, dragDropTarget.x), gridCols - w);
    const clampedY = Math.max(0, dragDropTarget.y);
    return { x: clampedX, y: clampedY, w, h };
  });

  // Follow/unfollow state
  let isProcessingFollow = $state(false);

  const canFollow = $derived(
    !!data.session?.user?.id &&
      !data.isOwner &&
      !data.memberRole &&
      (data.dashboard.visibilityMode !== "private" ||
        data.hasValidToken ||
        data.isFollowing),
  );

  async function handleFollow() {
    if (isProcessingFollow) return;
    isProcessingFollow = true;

    try {
      let followUrl = `/api/dashboards/${data.dashboard.id}/follow`;
      if (browser && data.hasValidToken) {
        const token = new URL(window.location.href).searchParams.get("token");
        if (token) followUrl += `?token=${encodeURIComponent(token)}`;
      }
      const response = await fetch(followUrl, {
        method: "POST",
      });
      if (response.ok) {
        posthog.capture("dashboard_followed", { dashboard_id: data.dashboard.id });
        await invalidate(`dashboard:${data.dashboard.id}`);
      } else {
        const body = await response.json();
        errorMessage = body.message ?? "Failed to follow dashboard.";
      }
    } catch {
      errorMessage = "Network error. Please try again.";
    } finally {
      isProcessingFollow = false;
    }
  }

  async function handleUnfollow() {
    if (isProcessingFollow) return;
    isProcessingFollow = true;

    try {
      const response = await fetch(
        `/api/dashboards/${data.dashboard.id}/follow`,
        {
          method: "DELETE",
        },
      );
      if (response.ok) {
        posthog.capture("dashboard_unfollowed", { dashboard_id: data.dashboard.id });
        await invalidate(`dashboard:${data.dashboard.id}`);
      } else {
        const body = await response.json();
        errorMessage = body.message ?? "Failed to unfollow dashboard.";
      }
    } catch {
      errorMessage = "Network error. Please try again.";
    } finally {
      isProcessingFollow = false;
    }
  }
  const gridRows = $derived.by(() => {
    let maxRow = 0;
    for (const { item } of data.items) {
      const bottom = item.positionY + item.sizeRows;
      if (bottom > maxRow) maxRow = bottom;
    }
    return Math.max(maxRow, 1);
  });

  const occupiedCells = $derived.by(() => {
    const cells = new Set<string>();
    for (const { item } of data.items) {
      for (let dx = 0; dx < item.sizeColumns; dx++) {
        for (let dy = 0; dy < item.sizeRows; dy++) {
          cells.add(`${item.positionX + dx},${item.positionY + dy}`);
        }
      }
    }
    return cells;
  });

  const emptyCells = $derived.by(() => {
    // When dragging, treat the dragged item's cells as empty
    const draggedCells = new Set<string>();
    if (draggedItem) {
      for (let dx = 0; dx < draggedItem.sizeColumns; dx++) {
        for (let dy = 0; dy < draggedItem.sizeRows; dy++) {
          draggedCells.add(
            `${draggedItem.positionX + dx},${draggedItem.positionY + dy}`,
          );
        }
      }
    }
    const cells: Array<{ x: number; y: number }> = [];
    const rows = Math.max(gridRows + 1, 2);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < gridCols; x++) {
        const key = `${x},${y}`;
        if (!occupiedCells.has(key) || draggedCells.has(key)) {
          cells.push({ x, y });
        }
      }
    }
    return cells;
  });

  const existingCounterIds = $derived(
    data.items.filter((i) => i.counter).map((i) => i.item.counterId),
  );

  const shareUrl = $derived.by(() => {
    const base = browser
      ? `${window.location.origin}/d/${data.dashboard.id}`
      : `/d/${data.dashboard.id}`;
    if (visibilityMode === "private" && shareToken) {
      return `${base}?token=${shareToken}`;
    }
    return base;
  });

  function getDisplayCount(counterId: string, serverCount: number): number {
    return optimisticCounts[counterId] ?? serverCount;
  }

  async function handleCounterChange(
    counterId: string,
    currentCount: number,
    delta: number,
  ) {
    if (incrementingCounters[counterId]) return;

    if ($rateLimit.isLimited) {
      errorMessage = `Please wait ${$rateLimit.retryAfterSeconds}s before updating again.`;
      return;
    }

    incrementingCounters[counterId] = true;
    errorMessage = null;
    optimisticCounts[counterId] = currentCount + delta;

    try {
      const fetchOptions: RequestInit = { method: "POST" };
      if (delta !== 1) {
        fetchOptions.headers = { "Content-Type": "application/json" };
        fetchOptions.body = JSON.stringify({ amount: delta });
      }

      const response = await fetch(`/api/counters/${counterId}`, fetchOptions);

      if (!response.ok) {
        const body = await response.json();
        optimisticCounts[counterId] = currentCount;

        if (response.status === 429) {
          const retryAfter = body.retryAfterSeconds ?? 5;
          rateLimit.setLimit(`/api/counters/${counterId}`, retryAfter);
          errorMessage = `Please wait ${retryAfter}s before updating again.`;
          return;
        }

        errorMessage = body.error ?? "Failed to update counter.";
        return;
      }

      const result: {
        count: number;
        updatedAt: string;
        cooldownSeconds: number;
      } = await response.json();
      optimisticCounts[counterId] = result.count;
      if (result.cooldownSeconds > 0) {
        rateLimit.setLimit(
          `/api/counters/${counterId}`,
          result.cooldownSeconds,
        );
      }
      await invalidate(`dashboard:${data.dashboard.id}`);
      delete optimisticCounts[counterId];
    } catch {
      optimisticCounts[counterId] = currentCount;
      errorMessage = "Network error. Please try again.";
    } finally {
      incrementingCounters[counterId] = false;
    }
  }

  async function handleDelete() {
    if (isDeleting) return;
    isDeleting = true;

    try {
      const response = await fetch(`/api/dashboards/${data.dashboard.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const body = await response.json();
        errorMessage = body.error ?? "Failed to delete dashboard.";
        showDeleteConfirm = false;
        return;
      }

      posthog.capture("dashboard_deleted", { dashboard_id: data.dashboard.id });
      await goto("/");
    } catch {
      errorMessage = "Network error. Please try again.";
    } finally {
      isDeleting = false;
      showDeleteConfirm = false;
    }
  }

  async function handleMove(
    itemId: number,
    positionX: number,
    positionY: number,
  ) {
    await fetch(`/api/dashboards/${data.dashboard.id}/items`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "move", itemId, positionX, positionY }),
    });
    await invalidate(`dashboard:${data.dashboard.id}`);
  }

  async function handleResize(
    itemId: number,
    sizeColumns: number,
    sizeRows: number,
  ) {
    await fetch(`/api/dashboards/${data.dashboard.id}/items`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "resize", itemId, sizeColumns, sizeRows }),
    });
    await invalidate(`dashboard:${data.dashboard.id}`);
  }

  async function handleRemoveItem(itemId: number) {
    await fetch(`/api/dashboards/${data.dashboard.id}/items`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId }),
    });
    await invalidate(`dashboard:${data.dashboard.id}`);
  }

  async function handleAddCounter(counterId: string) {
    let posX = 0;
    let posY = 0;

    if (addCounterTargetCell) {
      posX = addCounterTargetCell.x;
      posY = addCounterTargetCell.y;
      addCounterTargetCell = null;
    } else {
      // Fallback: find the earliest free cell, accounting for multi-cell items
      outer: for (let y = 0; y <= gridRows + 1; y++) {
        for (let x = 0; x < gridCols; x++) {
          if (!occupiedCells.has(`${x},${y}`)) {
            posX = x;
            posY = y;
            break outer;
          }
        }
      }
    }

    const response = await fetch(`/api/dashboards/${data.dashboard.id}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        counterId,
        positionX: posX,
        positionY: posY,
        sizeColumns: 1,
        sizeRows: 1,
      }),
    });
    if (response.ok) {
      await invalidate(`dashboard:${data.dashboard.id}`);
    }
  }

  // Real-time counter updates
  $effect(() => {
    if (!browser) return;

    // Counter updates are delivered per counter room; the server skips ones this viewer cannot see
    const leaveRooms = data.items.flatMap(
      (i: { counter: { id: string } | null }) =>
        i.counter ? [subscribeRoom("counter", i.counter.id)] : [],
    );

    const unsubscribe = onCounterUpdated((payload) => {
      const hasCounter = data.items.some(
        (i: { counter: { id: string } | null }) =>
          i.counter?.id === payload.counterId,
      );
      if (!hasCounter) return;
      if (incrementingCounters[payload.counterId]) return;

      invalidate(`dashboard:${data.dashboard.id}`).then(() => {
        delete optimisticCounts[payload.counterId];
      });
    });

    return () => {
      unsubscribe();
      for (const leave of leaveRooms) leave();
    };
  });

  // Real-time dashboard updates
  $effect(() => {
    if (!browser) return;

    const leaveRoom = subscribeRoom(
      "dashboard",
      data.dashboard.id,
      resolveShareToken(data, window.location.href),
    );
    const unsubs = [
      onDashboardUpdated((payload) => {
        if (payload.dashboardId !== data.dashboard.id) return;
        invalidate(`dashboard:${data.dashboard.id}`);
      }),
      onDashboardItemAdded((payload) => {
        if (payload.dashboardId !== data.dashboard.id) return;
        invalidate(`dashboard:${data.dashboard.id}`);
      }),
      onDashboardItemRemoved((payload) => {
        if (payload.dashboardId !== data.dashboard.id) return;
        invalidate(`dashboard:${data.dashboard.id}`);
      }),
    ];

    return () => {
      for (const unsub of unsubs) unsub();
      leaveRoom();
    };
  });

  $effect(() => {
    if (!$rateLimit.isLimited && errorMessage) {
      errorMessage = null;
    }
  });
</script>

<MetaTags
  title={data.title}
  description={data.description}
  path="/d/{data.dashboard.id}"
/>

<div class="flex flex-col min-h-[calc(100vh-8rem)]">
  <!-- Header -->
  <ResourceHeader
    title={data.dashboard.title}
    description={data.dashboard.description}
  >
    {#snippet actions()}
      <button
        type="button"
        onclick={() => (showShareSheet = true)}
        class="shrink-0 text-sm rounded-lg transition inline-flex items-center justify-center gap-1.5 w-9 h-9 text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 sm:w-auto sm:h-auto sm:px-3 sm:py-1.5 sm:border sm:border-slate-300 sm:text-inherit sm:hover:bg-slate-50 dark:sm:border-slate-600 dark:sm:text-inherit dark:sm:hover:bg-slate-700"
      >
        <ion-icon
          name="share-social-outline"
          class="text-xl sm:text-base"
          aria-hidden="true"
        ></ion-icon>
        <span class="max-sm:sr-only">Share</span>
      </button>

      <!-- Desktop action buttons -->
      <div class="hidden sm:flex gap-2 shrink-0">
        {#if canFollow}
          {#if data.isFollowing}
            <button
              type="button"
              onclick={handleUnfollow}
              disabled={isProcessingFollow}
              class="px-3 py-1.5 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 transition inline-flex items-center gap-1.5 dark:border-slate-600 dark:hover:bg-slate-700 disabled:opacity-50"
            >
              <ion-icon name="bookmark" style="font-size: 16px;"></ion-icon>
              Unfollow
            </button>
          {:else}
            <button
              type="button"
              onclick={handleFollow}
              disabled={isProcessingFollow}
              class="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <ion-icon name="bookmark-outline" style="font-size: 16px;"
              ></ion-icon>
              Follow
            </button>
          {/if}
        {/if}
        {#if data.canEdit}
          <button
            type="button"
            onclick={() => (editMode = !editMode)}
            class="px-3 py-1.5 text-sm border rounded-lg transition inline-flex items-center gap-1.5 {editMode
              ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-blue-900/20 dark:text-blue-300'
              : 'border-slate-300 hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-700'}"
          >
            <ion-icon
              name={editMode ? "checkmark-outline" : "grid-outline"}
              style="font-size: 16px;"
            ></ion-icon>
            {editMode ? "Done" : "Edit Layout"}
          </button>

          <button
            type="button"
            onclick={() => (showEditModal = true)}
            class="px-3 py-1.5 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 transition inline-flex items-center gap-1.5 dark:border-slate-600 dark:hover:bg-slate-700"
          >
            <ion-icon name="create-outline" style="font-size: 16px;"></ion-icon>
            Edit
          </button>
        {/if}
        {#if canLeave}
          <button
            type="button"
            onclick={() => (showLeaveModal = true)}
            class="px-3 py-1.5 text-sm border border-red-300 text-red-600 rounded-lg hover:bg-red-50 transition inline-flex items-center gap-1.5 dark:border-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
          >
            <ion-icon name="exit-outline" style="font-size: 16px;"></ion-icon>
            Leave
          </button>
        {/if}
        {#if data.canDelete}
          <button
            type="button"
            onclick={() => (showDeleteConfirm = true)}
            class="px-3 py-1.5 text-sm border border-red-300 text-red-600 rounded-lg hover:bg-red-50 transition inline-flex items-center gap-1.5 dark:border-red-600 dark:text-red-400 dark:hover:bg-red-900/20"
          >
            <ion-icon name="trash-outline" style="font-size: 16px;"></ion-icon>
            Delete
          </button>
        {/if}
      </div>

      <!-- Mobile actions dropdown -->
      {#if data.canEdit || data.canDelete || canLeave || canFollow}
        <div class="relative sm:hidden shrink-0">
          <button
            type="button"
            onclick={() => (showActionsMenu = !showActionsMenu)}
            class="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 hover:bg-slate-100 transition dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="Dashboard actions"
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
              {#if canFollow}
                {#if data.isFollowing}
                  <button
                    type="button"
                    onclick={() => {
                      showActionsMenu = false;
                      handleUnfollow();
                    }}
                    disabled={isProcessingFollow}
                    class="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <ion-icon name="bookmark" style="font-size: 16px;"
                    ></ion-icon>
                    Unfollow
                  </button>
                {:else}
                  <button
                    type="button"
                    onclick={() => {
                      showActionsMenu = false;
                      handleFollow();
                    }}
                    disabled={isProcessingFollow}
                    class="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <ion-icon name="bookmark-outline" style="font-size: 16px;"
                    ></ion-icon>
                    Follow
                  </button>
                {/if}
              {/if}
              {#if data.canEdit}
                <button
                  type="button"
                  onclick={() => {
                    showActionsMenu = false;
                    editMode = !editMode;
                  }}
                  class="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  <ion-icon
                    name={editMode ? "checkmark-outline" : "grid-outline"}
                    style="font-size: 16px;"
                  ></ion-icon>
                  {editMode ? "Done" : "Edit Layout"}
                </button>
                {#if editMode}
                  <button
                    type="button"
                    onclick={() => {
                      showActionsMenu = false;
                      showAddCounterModal = true;
                    }}
                    class="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <ion-icon name="add-outline" style="font-size: 16px;"
                    ></ion-icon>
                    Add Counter
                  </button>
                {/if}
                <button
                  type="button"
                  onclick={() => {
                    showActionsMenu = false;
                    showEditModal = true;
                  }}
                  class="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  <ion-icon name="create-outline" style="font-size: 16px;"
                  ></ion-icon>
                  Edit
                </button>
              {/if}
              {#if canLeave}
                <button
                  type="button"
                  onclick={() => {
                    showActionsMenu = false;
                    showLeaveModal = true;
                  }}
                  class="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                >
                  <ion-icon name="exit-outline" style="font-size: 16px;"
                  ></ion-icon>
                  Leave
                </button>
              {/if}
              {#if data.canDelete}
                <button
                  type="button"
                  onclick={() => {
                    showActionsMenu = false;
                    showDeleteConfirm = true;
                  }}
                  class="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                >
                  <ion-icon name="trash-outline" style="font-size: 16px;"
                  ></ion-icon>
                  Delete
                </button>
              {/if}
            </div>
          {/if}
        </div>
      {/if}
    {/snippet}

    {#snippet details()}
      <span
        class="text-xs px-2 py-0.5 rounded-full {visibilityBadgeClasses[
          visibilityMode
        ]}"
      >
        {visibilityLabels[visibilityMode]}
      </span>
      {#if data.isOwner}
        <span
          class="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
        >
          Owner
        </span>
      {/if}
      {#if data.isFollowing}
        <span
          class="text-xs px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400"
        >
          Followed
        </span>
      {/if}
      {#if data.followerCount > 0}
        <span
          class="text-xs text-slate-400 dark:text-slate-500 inline-flex items-center gap-1"
        >
          <ion-icon name="people-outline" style="font-size: 14px;"></ion-icon>
          {data.followerCount}
          {data.followerCount === 1 ? "follower" : "followers"}
        </span>
      {/if}
      {#if data.team}
        <span
          class="text-xs text-slate-400 dark:text-slate-500 inline-flex items-center gap-1"
        >
          <ion-icon name="people-outline" style="font-size: 14px;" aria-hidden="true"
          ></ion-icon>
          Team:
          {#if data.teamRole}
            <a
              href="/t/{data.team.id}"
              class="font-medium text-slate-500 dark:text-slate-400 hover:underline"
              >{data.team.name}</a
            >
          {:else}
            <span class="font-medium text-slate-500 dark:text-slate-400"
              >{data.team.name}</span
            >
          {/if}
        </span>
      {/if}
      <span class="text-xs text-slate-400 dark:text-slate-500">
        Created {#if !data.team && data.ownerUsername}by <span
            class="font-medium text-slate-500 dark:text-slate-400"
            >@{data.ownerUsername}</span
          > ·
        {/if}
        {new Date(data.dashboard.createdAt).toLocaleDateString()}
        · Updated {new Date(data.dashboard.updatedAt).toLocaleString()}
      </span>
    {/snippet}
  </ResourceHeader>

  <!-- Error message -->
  {#if errorMessage}
    <p class="mb-4 text-sm text-red-600 dark:text-red-400">{errorMessage}</p>
  {/if}

  <!-- Counter Grid -->
  {#if data.items.length > 0}
    <section
      role="list"
      class="grid gap-4 rounded-xl transition-all dashboard-grid {editMode
        ? 'ring-2 ring-blue-200 dark:ring-blue-800 bg-blue-50/30 dark:bg-blue-950/10 p-4 -m-4'
        : ''}"
      style="--grid-cols: {gridCols}; --grid-rows: {editMode
        ? Math.max(gridRows + 1, 2)
        : gridRows};"
      ondragover={(e) => {
        if (editMode && draggedItemId !== null) e.preventDefault();
      }}
    >
      {#each data.items as { item, counter, canIncrement } (item.id)}
        {@const displayCount = counter
          ? getDisplayCount(counter.id, counter.count)
          : 0}
        <div
          draggable={editMode ? "true" : undefined}
          role={editMode ? "button" : undefined}
          class="min-w-0 dashboard-item {editMode
            ? draggedItemId === item.id
              ? 'opacity-50 cursor-grabbing'
              : 'cursor-grab'
            : ''}"
          style="--col-start: {item.positionX +
            1}; --col-span: {item.sizeColumns}; --row-start: {item.positionY +
            1}; --row-span: {item.sizeRows};"
          ondragstart={(e) => {
            if (!editMode) return;
            draggedItemId = item.id;
            if (e.dataTransfer) {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", String(item.id));
            }
          }}
          ondragend={() => {
            draggedItemId = null;
            dragDropTarget = null;
          }}
          ondragover={(e) => {
            if (
              !editMode ||
              draggedItemId === null ||
              draggedItemId === item.id
            )
              return;
            e.preventDefault();
            dragDropTarget = { x: item.positionX, y: item.positionY };
          }}
          ondragleave={() => {
            if (
              dragDropTarget?.x === item.positionX &&
              dragDropTarget?.y === item.positionY
            )
              dragDropTarget = null;
          }}
          ondrop={(e) => {
            if (
              !editMode ||
              draggedItemId === null ||
              draggedItemId === item.id ||
              !draggedItem
            )
              return;
            e.preventDefault();
            const clampedX = Math.min(
              item.positionX,
              gridCols - draggedItem.sizeColumns,
            );
            handleMove(draggedItemId, clampedX, item.positionY);
            draggedItemId = null;
            dragDropTarget = null;
          }}
        >
          {#if counter}
            <div
              class="group relative flex flex-col h-full overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm p-5 shadow-sm ring-1 ring-transparent transition-all duration-200 hover:border-blue-300 dark:hover:border-blue-500 hover:shadow-lg hover:ring-blue-100 dark:hover:ring-blue-900 hover:-translate-y-0.5"
            >
              <!-- Counter title -->
              <a
                href={counterUrl(counter.id, counter.title)}
                draggable={editMode ? "false" : undefined}
                class="relative font-semibold text-slate-900 dark:text-slate-100 truncate hover:text-blue-600 dark:hover:text-blue-400 transition-colors {editMode
                  ? 'pointer-events-none'
                  : ''}"
                title={counter.title}
              >
                {counter.title}
              </a>

              <!-- Counter description -->
              {#if counter.description}
                <span
                  class="relative text-sm text-slate-500 dark:text-slate-400 mt-0.5 truncate"
                >
                  {counter.description}
                </span>
              {/if}

              <!-- Count display -->
              <div class="flex items-baseline mt-3">
                <span
                  class="text-4xl sm:text-5xl font-extrabold tabular-nums text-blue-600 dark:text-blue-400 leading-none"
                >
                  <RollingNumber value={displayCount} />
                </span>
              </div>

              <!-- Action buttons (right side, visible on hover) -->
              {#if !editMode && canIncrement}
                <div
                  class="absolute right-3 top-0 bottom-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all duration-150"
                >
                  {#if counter.counterMode === "decrement_only" || counter.counterMode === "both"}
                    <button
                      type="button"
                      onclick={() =>
                        handleCounterChange(counter.id, displayCount, -1)}
                      disabled={incrementingCounters[counter.id] ||
                        $rateLimit.isLimited}
                      aria-label="Decrement {counter.title}"
                      class="w-12 h-12 flex items-center justify-center text-slate-300 hover:text-red-500 dark:text-slate-600 dark:hover:text-red-400 hover:drop-shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <ion-icon
                        name="remove-circle-outline"
                        style="font-size: 40px;"
                      ></ion-icon>
                    </button>
                  {/if}
                  {#if counter.counterMode === "increment_only" || counter.counterMode === "both"}
                    <button
                      type="button"
                      onclick={() =>
                        handleCounterChange(counter.id, displayCount, 1)}
                      disabled={incrementingCounters[counter.id] ||
                        $rateLimit.isLimited}
                      aria-label="Increment {counter.title}"
                      class="w-12 h-12 flex items-center justify-center text-slate-300 hover:text-blue-500 dark:text-slate-600 dark:hover:text-blue-400 hover:drop-shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <ion-icon
                        name="add-circle-outline"
                        style="font-size: 40px;"
                      ></ion-icon>
                    </button>
                  {/if}
                </div>
              {/if}

              <!-- Edit mode: resize + delete controls -->
              {#if editMode}
                <div class="flex items-center gap-2 mt-auto pt-3 justify-end">
                  <select
                    aria-label="Size of {counter.title}"
                    value="{item.sizeColumns}x{item.sizeRows}"
                    onchange={(e) => {
                      e.stopPropagation();
                      const val = (e.currentTarget as HTMLSelectElement).value;
                      const [cols, rows] = val.split("x").map(Number);
                      handleResize(item.id, cols, rows);
                    }}
                    onclick={(e) => e.stopPropagation()}
                    class="h-7 rounded-md border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs text-slate-600 dark:text-slate-300 px-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                  >
                    {#each sizeOptions as opt (opt.label)}
                      <option
                        value="{opt.cols}x{opt.rows}"
                        selected={item.sizeColumns === opt.cols &&
                          item.sizeRows === opt.rows}
                      >
                        {opt.label}
                      </option>
                    {/each}
                  </select>
                  <button
                    type="button"
                    onclick={(e) => {
                      e.stopPropagation();
                      handleRemoveItem(item.id);
                    }}
                    aria-label="Remove {counter.title} from dashboard"
                    class="inline-flex items-center justify-center w-7 h-7 rounded-md border border-slate-200 dark:border-slate-600 transition bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/30 dark:hover:text-red-400"
                  >
                    <ion-icon name="trash-outline" style="font-size: 14px;"
                    ></ion-icon>
                  </button>
                </div>
              {/if}
            </div>
          {:else}
            <!-- Inaccessible counter placeholder -->
            <div
              class="flex flex-col items-center justify-center h-full rounded-xl border-dashed border-2 border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/50 p-4"
            >
              <ion-icon
                name="lock-closed-outline"
                style="font-size: 24px;"
                class="text-slate-400 dark:text-slate-500 mb-2"
              ></ion-icon>
              <p class="text-sm text-slate-400 dark:text-slate-500 text-center">
                Private Counter
              </p>
            </div>
          {/if}
        </div>
      {/each}
      {#if editMode}
        {#each emptyCells as cell (`empty-${cell.x}-${cell.y}`)}
          <div
            style="grid-column: {cell.x + 1}; grid-row: {cell.y + 1};"
            class="group/cell rounded-xl transition-colors min-h-[140px] hover:border-2 hover:border-dashed hover:border-slate-300 dark:hover:border-slate-600"
            onmouseenter={() => (hoveredEmptyCell = { x: cell.x, y: cell.y })}
            onmouseleave={() => {
              if (
                hoveredEmptyCell?.x === cell.x &&
                hoveredEmptyCell?.y === cell.y
              )
                hoveredEmptyCell = null;
            }}
            ondragover={(e) => {
              if (draggedItemId === null) return;
              e.preventDefault();
              dragDropTarget = { x: cell.x, y: cell.y };
            }}
            ondragleave={() => {
              if (dragDropTarget?.x === cell.x && dragDropTarget?.y === cell.y)
                dragDropTarget = null;
            }}
            ondrop={(e) => {
              if (draggedItemId === null || !draggedItem) return;
              e.preventDefault();
              const clampedX = Math.min(
                cell.x,
                gridCols - draggedItem.sizeColumns,
              );
              handleMove(draggedItemId, clampedX, cell.y);
              draggedItemId = null;
              dragDropTarget = null;
            }}
            role="presentation"
          >
            <button
              type="button"
              onclick={() => {
                addCounterTargetCell = { x: cell.x, y: cell.y };
                showAddCounterModal = true;
              }}
              class="hidden group-hover/cell:flex w-full h-full items-center justify-center gap-1.5 text-sm text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              <ion-icon name="add-outline" style="font-size: 18px;"></ion-icon>
              Add Counter
            </button>
          </div>
        {/each}
        {#if dragPreviewPosition}
          <div
            style="grid-column: {dragPreviewPosition.x +
              1} / span {dragPreviewPosition.w}; grid-row: {dragPreviewPosition.y +
              1} / span {dragPreviewPosition.h};"
            class="rounded-xl border-2 border-dashed border-blue-300 dark:border-blue-600 bg-blue-50/50 dark:bg-blue-950/20 pointer-events-none z-10"
          ></div>
        {/if}
      {/if}
    </section>
  {:else}
    <div
      class="flex-1 flex flex-col items-center justify-center py-16 text-center"
    >
      <ion-icon
        name="grid-outline"
        style="font-size: 48px;"
        class="text-slate-300 dark:text-slate-600 mb-4"
      ></ion-icon>
      <p class="text-slate-500 dark:text-slate-400 text-lg font-medium">
        No counters yet
      </p>
      <p class="text-sm text-slate-400 dark:text-slate-500 mt-1">
        {#if data.canEdit}
          Add counters to this dashboard to get started.
        {:else}
          This dashboard doesn't have any counters yet.
        {/if}
      </p>
      {#if data.canEdit}
        <button
          type="button"
          onclick={() => {
            editMode = true;
            showAddCounterModal = true;
          }}
          class="mt-4 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition inline-flex items-center gap-1.5"
        >
          <ion-icon name="add-outline" style="font-size: 16px;"></ion-icon>
          Add Counter
        </button>
      {/if}
    </div>
  {/if}
</div>

<ShareSheet
  bind:open={showShareSheet}
  type="dashboard"
  entityTitle={data.dashboard.title}
  {shareUrl}
  {visibilityMode}
  {isFullLink}
  role={shareRole}
  onmanage={data.canManage ? () => (showPeopleOverlay = true) : undefined}
/>

{#if data.canManage}
  <SharingOverlay
    bind:open={showPeopleOverlay}
    type="dashboard"
    entityId={data.dashboard.id}
    {visibilityMode}
    members={data.members}
    invitations={data.invitations}
    team={data.team}
    teamLinked={data.teamRole !== null}
    onupdate={() => invalidate(`dashboard:${data.dashboard.id}`)}
  />
{/if}

{#if canLeave && data.session?.user?.id}
  <LeaveModal
    bind:open={showLeaveModal}
    type="dashboard"
    entityId={data.dashboard.id}
    userId={data.session.user.id}
    onleft={handleLeft}
  />
{/if}

<!-- Edit Overlay -->
<DashboardSettingsOverlay
  bind:open={showEditModal}
  dashboard={data.dashboard}
  canTransfer={data.canTransfer}
  team={data.team}
  transferTargets={data.transferTargets}
  {dashboardCounters}
  onsave={() => invalidate(`dashboard:${data.dashboard.id}`)}
/>

<!-- Delete Confirmation -->
<Modal
  bind:open={showDeleteConfirm}
  title="Delete Dashboard?"
  maxWidth="max-w-sm"
  describedBy="delete-dashboard-description"
>
  <p
    id="delete-dashboard-description"
    class="text-slate-600 dark:text-slate-400"
  >
    This action cannot be undone. The dashboard will be permanently deleted.
    Counters will not be affected.
  </p>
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
      onclick={handleDelete}
      disabled={isDeleting}
      class="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2 dark:focus:ring-offset-slate-900 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {isDeleting ? "Deleting..." : "Delete"}
    </button>
  </div>
</Modal>

<!-- Add Counter Overlay -->
<AddCounterOverlay
  bind:open={showAddCounterModal}
  dashboardId={data.dashboard.id}
  {existingCounterIds}
  onAdd={handleAddCounter}
/>

<style>
  /* Desktop: use the stored grid layout */
  .dashboard-grid {
    grid-template-columns: repeat(var(--grid-cols), 1fr);
    grid-template-rows: repeat(var(--grid-rows), minmax(140px, auto));
  }

  .dashboard-item {
    grid-column: var(--col-start) / span var(--col-span);
    grid-row: var(--row-start) / span var(--row-span);
  }

  /* Mobile: single column, all items 1×1, natural flow */
  @media (max-width: 639px) {
    .dashboard-grid {
      grid-template-columns: 1fr !important;
      grid-template-rows: auto !important;
    }

    .dashboard-item {
      grid-column: 1 !important;
      grid-row: auto !important;
    }
  }
</style>
