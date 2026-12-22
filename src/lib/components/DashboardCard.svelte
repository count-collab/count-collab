<script lang="ts">
  
  import { fade } from "svelte/transition";

  type Props = {
    dashboard: {
      id: string;
      title: string;
      description: string | null;
      followerCount?: number;
    };
  };

  const { dashboard }: Props = $props();

  let isHovered = $state(false);
  let hoverTimeout = $state<ReturnType<typeof setTimeout> | null>(null);

  function activate() {
    if (isHovered) return;
    hoverTimeout = setTimeout(() => {
      isHovered = true;
    }, 150);
  }

  function deactivate() {
    if (hoverTimeout) {
      clearTimeout(hoverTimeout);
      hoverTimeout = null;
    }
    isHovered = false;
  }
</script>

<a
  href={`/d/${dashboard.id}`}
  class="group relative flex flex-col overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm p-5 shadow-sm ring-1 ring-transparent transition-all duration-200 hover:border-blue-300 dark:hover:border-blue-500 hover:shadow-lg hover:ring-blue-100 dark:hover:ring-blue-900 hover:-translate-y-0.5 will-change-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
  onmouseenter={activate}
  onmouseleave={deactivate}
  onfocusin={activate}
  onfocusout={deactivate}
>
  <!-- Grid icon on hover -->
  {#if isHovered}
    <div
      class="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.04] dark:opacity-[0.06] transition-opacity duration-300"
      transition:fade={{ duration: 400 }}
    >
      <ion-icon name="grid-outline" style="font-size: 96px;"></ion-icon>
    </div>
  {/if}

  <span
    class="relative font-semibold text-slate-900 dark:text-slate-100 truncate"
  >
    {dashboard.title}
  </span>
  <span
    class="relative text-sm text-slate-500 dark:text-slate-400 mt-0.5 truncate min-h-5"
  >
    {dashboard.description ?? ""}
  </span>

  {#if dashboard.followerCount != null}
    <div
      class="relative flex items-center gap-1 mt-2 text-xs text-slate-500 dark:text-slate-400"
    >
      <ion-icon name="bookmark-outline" style="font-size: 14px;"></ion-icon>
      <span
        >Saved by {dashboard.followerCount}
        {dashboard.followerCount === 1 ? "person" : "people"}</span
      >
    </div>
  {/if}

</a>
