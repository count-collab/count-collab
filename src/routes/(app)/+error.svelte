<script lang="ts">
  import { page } from "$app/stores";
</script>

<svelte:head>
  <title
    >{$page.status === 404
      ? "Not Found"
      : $page.status === 403
        ? "Access Denied"
        : "Error"} | Count Collab</title
  >
</svelte:head>

<div class="flex flex-1 items-center justify-center py-16 sm:py-24">
  <div class="text-center max-w-md mx-auto px-4">
    {#if $page.status === 404}
      <div
        class="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800"
      >
        <span class="text-4xl">🔍</span>
      </div>
      <p
        class="text-6xl font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent"
      >
        404
      </p>
      <h2
        class="mt-4 text-xl font-semibold text-slate-900 dark:text-slate-100"
      >
        Counter not found
      </h2>
      <p class="mt-2 text-slate-500 dark:text-slate-400">
        {$page.error?.message ||
          "The counter you're looking for doesn't exist or has been deleted."}
      </p>
    {:else if $page.status === 403}
      <div
        class="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-amber-50 dark:bg-amber-900/20"
      >
        <span class="text-4xl">🔒</span>
      </div>
      <p
        class="text-6xl font-extrabold bg-gradient-to-r from-amber-500 to-orange-500 dark:from-amber-400 dark:to-orange-400 bg-clip-text text-transparent"
      >
        403
      </p>
      <h2
        class="mt-4 text-xl font-semibold text-slate-900 dark:text-slate-100"
      >
        Access denied
      </h2>
      <p class="mt-2 text-slate-500 dark:text-slate-400">
        {$page.error?.message ||
          "You don't have permission to view this counter."}
      </p>
    {:else}
      <div
        class="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-red-50 dark:bg-red-900/20"
      >
        <span class="text-4xl">⚠️</span>
      </div>
      <p
        class="text-6xl font-extrabold bg-gradient-to-r from-red-500 to-rose-500 dark:from-red-400 dark:to-rose-400 bg-clip-text text-transparent"
      >
        {$page.status}
      </p>
      <h2
        class="mt-4 text-xl font-semibold text-slate-900 dark:text-slate-100"
      >
        Something went wrong
      </h2>
      <p class="mt-2 text-slate-500 dark:text-slate-400">
        {$page.error?.message || "An unexpected error occurred."}
      </p>
    {/if}

    <div class="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
      <a
        href="/browse"
        class="btn btn-primary"
      >
        Browse counters
      </a>
      <a
        href="/home"
        class="btn btn-secondary"
      >
        Go home
      </a>
    </div>
  </div>
</div>
