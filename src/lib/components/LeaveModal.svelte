<script lang="ts">
  import Modal from "$lib/components/Modal.svelte";

  type Props = {
    open: boolean;
    type: "counter" | "dashboard";
    entityId: string;
    userId: string;
    onleft: () => void;
  };

  let { open = $bindable(), type, entityId, userId, onleft }: Props = $props();

  let isLeaving = $state(false);
  let errorMessage = $state<string | null>(null);

  function close() {
    open = false;
    errorMessage = null;
  }

  async function handleLeave() {
    if (isLeaving) return;
    isLeaving = true;
    errorMessage = null;

    try {
      const prefix = type === "counter" ? "c" : "d";
      const response = await fetch(`/${prefix}/${entityId}/members/${userId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        errorMessage =
          body.error ?? body.message ?? `Failed to leave this ${type}.`;
        return;
      }
      close();
      onleft();
    } catch {
      errorMessage = "Network error. Please try again.";
    } finally {
      isLeaving = false;
    }
  }
</script>

<Modal
  bind:open
  title="Leave {type}?"
  maxWidth="max-w-sm"
  describedBy="leave-description"
  onclose={close}
>
  <p id="leave-description" class="text-slate-600 dark:text-slate-400">
    You will lose your current role on this {type}.
  </p>
  <div aria-live="polite">
    {#if errorMessage}
      <p class="text-sm text-red-600 dark:text-red-400">{errorMessage}</p>
    {/if}
  </div>
  <div class="flex items-center justify-end gap-3">
    <button
      type="button"
      onclick={close}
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
      {isLeaving ? "Leaving…" : "Leave"}
    </button>
  </div>
</Modal>
