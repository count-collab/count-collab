<script lang="ts">
  import { afterNavigate, goto } from "$app/navigation";
  import { page } from "$app/state";
  import BottomBar from "$lib/components/nav/BottomBar.svelte";
  import CreateSheet from "$lib/components/nav/CreateSheet.svelte";
  import TopBar from "$lib/components/nav/TopBar.svelte";
  import SearchLauncher from "$lib/components/SearchLauncher.svelte";
  import SiteFooter from "$lib/components/SiteFooter.svelte";
  import ToastContainer, {
    addInvitationToast,
    addMessageToast,
  } from "$lib/components/ToastContainer.svelte";
  import {
    type InvitationPayload,
    onInvitationCreated,
    onInvitationDeleted,
    onInvitationUpdated,
  } from "$lib/stores/invitations";
  import { subscribeRoom } from "$lib/stores/socket";
  import {
    onTeamMembershipChanged,
    type TeamMembershipChangedPayload,
  } from "$lib/stores/teams";
  import { refreshLive } from "$lib/utils/live-refresh";

  const { children, data } = $props();
  const session = $derived(data.session);
  const isSignedIn = $derived(!!session?.user);

  let searchOpen = $state(false);
  let createOpen = $state(false);

  afterNavigate(() => {
    createOpen = false;
  });

  function handleInvitationChange(payload: InvitationPayload) {
    if (payload.userId === session?.user?.id) {
      refreshLive();
    }
  }

  function handleTeamMembershipChange(payload: TeamMembershipChangedPayload) {
    const teamPath = `/t/${payload.teamId}`;
    const { pathname } = page.url;
    const onTeamPage =
      pathname === teamPath || pathname.startsWith(`${teamPath}/`);

    // Changes to other members arrive through the team room we joined on this page
    if (payload.userId !== session?.user?.id) {
      if (onTeamPage) refreshLive();
      return;
    }

    const lostAccess =
      payload.reason === "removed" || payload.reason === "team_deleted";

    if (onTeamPage && lostAccess) {
      addMessageToast(
        payload.reason === "team_deleted"
          ? "This team was deleted."
          : "You are no longer a member of this team.",
      );
      goto("/home?tab=teams", { invalidateAll: true });
      return;
    }

    refreshLive();
  }

  $effect(() => {
    if (!session?.user?.id) return;

    const userId = session.user.id;

    const unsubCreated = onInvitationCreated((payload) => {
      if (payload.userId === userId) {
        addInvitationToast(payload);
        refreshLive();
      }
    });
    const unsubUpdated = onInvitationUpdated(handleInvitationChange);
    const unsubDeleted = onInvitationDeleted(handleInvitationChange);
    const unsubTeam = onTeamMembershipChanged(handleTeamMembershipChange);

    return () => {
      unsubCreated();
      unsubUpdated();
      unsubDeleted();
      unsubTeam();
    };
  });

  // Team room delivers changes to other members while viewing a team page
  const viewedTeamId = $derived(
    /^\/t\/([0-9a-f-]{36})(?:\/|$)/i.exec(page.url.pathname)?.[1] ?? null,
  );

  $effect(() => {
    if (!viewedTeamId || !session?.user?.id) return;

    return subscribeRoom("team", viewedTeamId);
  });
</script>

<TopBar
  user={session?.user ?? null}
  isAdmin={data.isAdmin}
  invitationCount={data.pendingInvitationCount}
  onsearch={() => (searchOpen = true)}
/>

<SearchLauncher bind:open={searchOpen} />

<main
  class="flex-1 flex flex-col max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 md:py-8 w-full"
>
  {@render children()}
</main>

<SiteFooter
  version={data.buildInfo.version}
  commit={data.buildInfo.commit}
  compactOnMobile
/>

<!-- Keeps the end of the page clear of the fixed bottom bar -->
<div
  class="h-[var(--bottom-bar-height)] bg-slate-100 md:hidden dark:bg-slate-950"
  aria-hidden="true"
></div>

<BottomBar
  {isSignedIn}
  invitationCount={data.pendingInvitationCount}
  oncreate={() => (createOpen = true)}
/>
<CreateSheet bind:open={createOpen} {isSignedIn} />

<ToastContainer />
