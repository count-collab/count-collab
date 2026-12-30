<script lang="ts">
  import posthog from "posthog-js";
  import { tick, untrack } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/stores";
  import ChoiceCard from "$lib/components/ChoiceCard.svelte";
  import {
    counterModeOptions,
    visibilityOptions,
  } from "$lib/components/counter-options";
  import MetaTags from "$lib/components/MetaTags.svelte";
  import "$lib/components/choice-cards.css";
  import { slugify } from "$lib/counter";
  import type {
    CounterMode,
    CounterVisibilityMode,
    DashboardVisibilityMode,
    TeamMemberRole,
  } from "$lib/db/schema";
  import { canAssignTeamRole, teamRoleLabels, teamRoleOrder } from "$lib/roles";
  import { rateLimit } from "$lib/stores/ratelimit";
  import { createCounterSchema } from "$lib/utils/counter-validation";
  import type { PageProps } from "./$types";
  import Button from "./Button.svelte";
  import ResourcePicker from "./ResourcePicker.svelte";
  import TextField from "./TextField.svelte";

  let { data }: PageProps = $props();

  type CreationType = "counter" | "dashboard" | "team";
  type StepId =
    | "type"
    | "owner"
    | "visibility"
    | "mode"
    | "details"
    | "team-details"
    | "team-invite";

  const isLoggedIn = $derived(!!data.session?.user);

  const initialType = untrack(() => data.preselectedType);
  const skippedStep1 = !!initialType;
  const initialTeamId = untrack(() => {
    const requested = $page.url.searchParams.get("teamId") ?? "";
    return data.teams.some((t) => t.id === requested) ? requested : "";
  });

  let creationType = $state<CreationType | null>(initialType);
  let counterMode = $state<CounterMode>("increment_only");
  let visibility = $state<
    CounterVisibilityMode | DashboardVisibilityMode | null
  >(initialTeamId ? "private" : null);
  let visibilityChosen = false;
  let title = $state("");
  let description = $state("");
  let ownerKind = $state<"me" | "team">(initialTeamId ? "team" : "me");
  let ownerTeamId = $state(initialTeamId);
  let errors = $state<Record<string, string>>({});
  let isSubmitting = $state(false);
  // A team passed via ?teamId (e.g. from the team page) already decides the owner
  const showOwnerStep = $derived(
    isLoggedIn && data.teams.length > 0 && !initialTeamId,
  );
  const steps = $derived.by<StepId[]>(() => {
    const first: StepId[] = skippedStep1 ? [] : ["type"];
    if (creationType === "team") {
      return [...first, "team-details", "team-invite"];
    }
    return [
      ...first,
      ...(showOwnerStep ? ["owner" as const] : []),
      "visibility",
      ...(creationType === "counter" ? ["mode" as const] : []),
      "details",
    ];
  });
  const totalSteps = $derived(steps.length);
  let currentStep = $state<StepId>(untrack(() => steps[0]));
  const typeLabel = $derived(
    creationType === "dashboard" ? "dashboard" : "counter",
  );
  const displayStep = $derived(steps.indexOf(currentStep) + 1);
  // The team already exists once the invite step is reached
  const canStepBack = $derived(
    displayStep > 1 && currentStep !== "team-invite",
  );
  const ownerTeam = $derived(
    data.teams.find((team) => team.id === ownerTeamId),
  );
  const loginUrl = $derived(
    `/login?redirectTo=${encodeURIComponent($page.url.pathname + $page.url.search)}`,
  );
  const headings = $derived({
    type: "What do you want to create?",
    owner: `Who should own your ${typeLabel}?`,
    visibility: `Who can access your ${typeLabel}?`,
    mode: "How should your counter change?",
    details: `Name your ${typeLabel}`,
    "team-details": "Name your team",
    "team-invite": "Invite members",
  });
  let heading = $state<HTMLHeadingElement>();

  async function enterStep(step: StepId) {
    if (step === "visibility" && !visibilityChosen) {
      visibility = ownerKind === "team" ? "private" : null;
    }
    currentStep = step;
    await tick();
    heading?.focus();
  }

  function advance() {
    const next = steps[displayStep];
    if (next) enterStep(next);
  }

  function selectType(type: CreationType) {
    creationType = type;
    advance();
  }

  function selectOwnerMe() {
    ownerKind = "me";
    ownerTeamId = "";
    advance();
  }

  function selectOwnerTeam(teamId: string) {
    ownerTeamId = teamId;
    advance();
  }

  function selectVisibility(
    v: CounterVisibilityMode | DashboardVisibilityMode,
  ) {
    visibility = v;
    visibilityChosen = true;
    advance();
  }

  function selectCounterMode(mode: CounterMode) {
    counterMode = mode;
    advance();
  }

  function goBack() {
    if (!canStepBack) return;
    enterStep(steps[displayStep - 2]);
  }

  // ── Team branch ──
  let teamName = $state("");
  let teamDescription = $state("");
  let teamErrors = $state<{
    name?: string;
    description?: string;
    general?: string;
  }>({});
  let isCreatingTeam = $state(false);
  let createdTeam = $state<{ id: string; name: string } | null>(null);

  async function handleCreateTeam(event: SubmitEvent) {
    event.preventDefault();
    if (isCreatingTeam) return;

    const trimmedName = teamName.trim();
    if (!trimmedName) {
      teamErrors = { name: "Name is required" };
      return;
    }

    isCreatingTeam = true;
    teamErrors = {};

    try {
      const response = await fetch("/api/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          description: teamDescription.trim() || undefined,
        }),
      });
      const body = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (response.status === 429) {
          teamErrors = {
            general: `You're creating teams too quickly. Please wait ${body.retryAfterSeconds ?? 60}s and try again.`,
          };
          return;
        }
        const nameError = body.errors?.name?.[0];
        const descriptionError = body.errors?.description?.[0];
        teamErrors =
          nameError || descriptionError
            ? { name: nameError, description: descriptionError }
            : {
                general: body.error ?? body.message ?? "Failed to create team.",
              };
        return;
      }

      createdTeam = { id: body.id, name: body.name };
      enterStep("team-invite");
    } catch {
      teamErrors = { general: "Network error. Please try again." };
    } finally {
      isCreatingTeam = false;
    }
  }

  // The creator is the team owner
  const inviteRoleOptions = teamRoleOrder.filter((r) =>
    canAssignTeamRole("owner", null, r),
  );
  let inviteUsername = $state("");
  let inviteRole = $state<TeamMemberRole>("viewer");
  let inviteError = $state<string | null>(null);
  let isInviting = $state(false);
  let invited = $state<{ username: string; role: TeamMemberRole }[]>([]);

  async function handleInvite(event: SubmitEvent) {
    event.preventDefault();
    const username = inviteUsername.trim();
    if (!createdTeam || !username || isInviting) return;

    isInviting = true;
    inviteError = null;
    const role = inviteRole;

    try {
      const response = await fetch(`/t/${createdTeam.id}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, role }),
      });
      const body = await response.json().catch(() => ({}));

      if (!response.ok) {
        const fieldError = Object.values(
          (body.errors ?? {}) as Record<string, string[] | undefined>,
        ).flat()[0];
        inviteError =
          body.error ??
          body.message ??
          fieldError ??
          "Failed to send invitation.";
        return;
      }

      invited = [
        ...invited.filter((i) => i.username !== username),
        { username, role },
      ];
      inviteUsername = "";
    } catch {
      inviteError = "Network error. Please try again.";
    } finally {
      isInviting = false;
    }
  }

  async function finishTeam() {
    if (!createdTeam) return;
    await goto(`/t/${createdTeam.id}/${slugify(createdTeam.name)}`);
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (isSubmitting) return;
    errors = {};

    const payload = {
      title,
      description,
      visibility,
      counterMode: creationType === "counter" ? counterMode : undefined,
      teamId: ownerKind === "team" ? ownerTeamId : undefined,
    };

    if (creationType === "counter") {
      const validation = createCounterSchema.safeParse(payload);
      if (!validation.success) {
        for (const issue of validation.error.issues) {
          const field = issue.path[0];
          const key =
            field === "title" || field === "description" || field === "teamId"
              ? field
              : "general";
          errors[key] ??= issue.message;
        }
        return;
      }
    } else if (!title.trim()) {
      errors = { title: "Title is required" };
      return;
    }

    isSubmitting = true;
    const apiPath =
      creationType === "dashboard" ? "/api/dashboards" : "/api/counters";

    try {
      const response = await fetch(apiPath, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const body = await response.json();

        if (response.status === 429) {
          const retryAfter = body.retryAfterSeconds ?? 60;
          rateLimit.setLimit(apiPath, retryAfter);
          errors = {
            general: `You've created a lot of ${typeLabel}s in a short time. Please wait ${retryAfter} seconds before trying again.`,
          };
          return;
        }

        errors = body.errors ?? {
          general:
            body.message ?? body.error ?? `Failed to create ${typeLabel}.`,
        };
        return;
      }

      const result: { id: string } = await response.json();
      const prefix = creationType === "dashboard" ? "/d" : "/c";
      const eventName =
        creationType === "dashboard" ? "dashboard_created" : "counter_created";
      posthog.capture(eventName, {
        title,
        visibility,
        ...(creationType === "counter" ? { counter_mode: counterMode } : {}),
      });
      await goto(`${prefix}/${result.id}`);
    } catch {
      errors = { general: "Network error. Please try again." };
    } finally {
      isSubmitting = false;
    }
  }
</script>

<MetaTags
  title="Create | Count Collab"
  description="Create a new counter, dashboard or team and share it in real-time."
  path="/create"
/>

{#snippet guestCounterLimits()}
  {#if !isLoggedIn && creationType === "counter" && data.guestCounterLimits}
    {@const limits = data.guestCounterLimits}
    <aside
      aria-label="Guest counter limits"
      class="space-y-1 border-t pt-2 text-cc-secondary sm:space-y-2 sm:pt-3"
    >
      <details class="group">
        <summary
          class="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-sm focus-visible:outline-offset-4 [&::-webkit-details-marker]:hidden"
        >
          <span>
            <span class="block font-semibold text-cc-ink">Guest limits</span>
            <span class="block">
              {limits.increment.windowMs / 1000}s cooldown &middot;
              {limits.inactivityDays}-day inactivity cleanup
            </span>
          </span>
          <ion-icon
            name="chevron-down-outline"
            class="shrink-0 group-open:rotate-180"
            aria-hidden="true"
          ></ion-icon>
        </summary>
        <ul class="mt-3 space-y-2">
          <li>
            <strong>Auto-deletion:</strong> This ownerless public counter may be
            deleted after {limits.inactivityDays} days without a count change or settings
            update. Viewing it does not reset that timer.
          </li>
          <li>
            <strong>Cooldown:</strong> At least {limits.increment.windowMs /
              1000}s between public count updates. This limit is shared across
            public counters by people on the same network. Other abuse limits
            also apply.
          </li>
          <li>
            <strong>Creation limit:</strong> Up to {limits.creation.maxRequests}
            {limits.creation.maxRequests === 1 ? "counter" : "counters"} per
            {limits.creation.windowMs / 1000}s from the same network.
          </li>
          <li>
            <strong>No ownership:</strong> Anyone can view and count. You cannot edit
            settings or manage members, and signing in later will not automatically
            claim this counter.
          </li>
        </ul>
        <p class="mt-2">
          Account-owned counters are excluded from this inactivity cleanup rule.
          Signed-in public counting still has limits.
        </p>
      </details>
      <p>
        <a href={loginUrl}>Sign in before creating</a> to keep ownership.
      </p>
    </aside>
  {/if}
{/snippet}

<div
  class="create choice-cards mx-auto w-full text-cc-ink"
  class:picker={currentStep === "type"}
  style:--accent="var(--cc-{creationType ?? 'counter'})"
  style:--tint="var(--cc-{creationType ?? 'counter'}-soft)"
>
  {#if currentStep !== "type"}
    <div class="mb-2 flex items-center justify-between gap-3 text-sm sm:mb-5">
      {#if canStepBack}
        <Button
          variant="ghost"
          icon="arrow-back-outline"
          class="-ml-4"
          onclick={goBack}
          disabled={isCreatingTeam || isSubmitting}>Back</Button
        >
      {:else}
        <span
          class="flex min-h-11 items-center gap-2 font-semibold"
          style:color="var(--accent)"
        >
          <ion-icon
            name={creationType === "team"
              ? "people-outline"
              : creationType === "dashboard"
                ? "grid-outline"
                : "add-circle-outline"}
            aria-hidden="true"
          ></ion-icon>
          New {creationType}
        </span>
      {/if}
      <div class="flex items-center gap-3 text-cc-secondary">
        <span aria-hidden="true">Step {displayStep} of {totalSteps}</span>
        <div class="w-16 sm:w-24" style:--cc-primary="var(--accent)">
          <progress
            class="cc-progress"
            aria-label="Creation progress"
            max={totalSteps}
            value={displayStep}
            aria-valuetext={`Step ${displayStep} of ${totalSteps}`}
          ></progress>
        </div>
      </div>
    </div>
  {/if}

  {#key currentStep}
    <div class="step space-y-3 sm:space-y-6">
      <header class="space-y-1 sm:space-y-2">
        <h1 tabindex="-1" bind:this={heading}>{headings[currentStep]}</h1>
        {#if currentStep === "details" || currentStep === "team-details"}
          <p class="text-sm text-cc-secondary sm:text-base">
            {#if isLoggedIn}
              You can always change this later.
            {:else}
              Choose carefully — you cannot edit this counter's settings later.
            {/if}
          </p>
        {:else if currentStep === "team-invite" && createdTeam}
          <p class="text-cc-secondary">
            <strong>{createdTeam.name}</strong> is ready. Invite people now or later
            from the team page.
          </p>
        {:else if currentStep === "visibility" && ownerTeam}
          <p class="text-cc-secondary">
            Owned by <strong>{ownerTeam.name}</strong>
          </p>
        {/if}
      </header>

      {#if currentStep === "type"}
        <ResourcePicker
          onchoose={selectType}
          guest={!isLoggedIn}
          selected={creationType}
        />
        {#if !isLoggedIn}
          <p class="text-sm text-cc-secondary">
            <a href={loginUrl}>Sign in</a> to create dashboards and teams.
          </p>
        {/if}
      {:else if currentStep === "owner"}
        <div class="grid gap-3">
          <ChoiceCard
            label="Me"
            detail="You own and manage it."
            icon="person-outline"
            selected={ownerKind === "me"}
            onclick={selectOwnerMe}
          />
          <ChoiceCard
            label="Team"
            detail="Share ownership with a team."
            icon="people-outline"
            selected={ownerKind === "team"}
            onclick={() => (ownerKind = "team")}
          />
        </div>
        {#if ownerKind === "team"}
          <fieldset class="grid gap-3">
            <legend class="mb-3 font-semibold">Choose a team</legend>
            {#each data.teams as team (team.id)}
              <ChoiceCard
                label={team.name}
                detail={`${team.memberCount} ${team.memberCount === 1 ? "member" : "members"} · ${team.counterCount} ${team.counterCount === 1 ? "counter" : "counters"} · ${team.dashboardCount} ${team.dashboardCount === 1 ? "dashboard" : "dashboards"}`}
                icon="people-outline"
                selected={ownerTeamId === team.id}
                onclick={() => selectOwnerTeam(team.id)}
              />
            {/each}
          </fieldset>
        {/if}
      {:else if currentStep === "visibility"}
        <div class="grid gap-3">
          {#each visibilityOptions as [kind, label, detail, icon] (kind)}
            {#if creationType === "counter" || kind !== "public_readonly"}
              <ChoiceCard
                {label}
                detail={creationType === "dashboard" && kind === "public"
                  ? "Anyone can view."
                  : detail}
                {icon}
                selected={visibility === kind}
                onclick={() => selectVisibility(kind)}
                locked={!isLoggedIn && kind !== "public"}
              />
            {/if}
          {/each}
        </div>
        {@render guestCounterLimits()}
      {:else if currentStep === "mode"}
        <div class="grid gap-3">
          {#each counterModeOptions as [mode, label, detail, icon] (mode)}
            <ChoiceCard
              {label}
              {detail}
              {icon}
              selected={counterMode === mode}
              onclick={() => selectCounterMode(mode)}
            />
          {/each}
        </div>
      {:else if currentStep === "details"}
        <form class="space-y-6" onsubmit={handleSubmit} novalidate>
          {#if errors.general || errors.teamId}
            <p role="alert" class="cc-notice" data-tone="danger">
              {errors.general ?? errors.teamId}
            </p>
          {/if}
          <TextField
            variant="name"
            label={creationType === "counter"
              ? "Counter name"
              : "Dashboard name"}
            required
            bind:value={title}
            placeholder="Give it a name..."
            error={errors.title}
          />
          <TextField
            variant="description"
            label="Description (optional)"
            bind:value={description}
            maxlength={500}
            placeholder="Add a description (optional)"
            error={errors.description}
          />
          {@render guestCounterLimits()}
          <div class="flex justify-end">
            <Button
              type="submit"
              class="w-full sm:w-auto"
              loading={isSubmitting}
              disabled={$rateLimit.isLimited}
            >
              {#if isSubmitting}
                Creating…
              {:else if $rateLimit.isLimited}
                Try again in {$rateLimit.retryAfterSeconds}s
              {:else}
                Create {typeLabel}
              {/if}
            </Button>
          </div>
        </form>
      {:else if currentStep === "team-details"}
        <form onsubmit={handleCreateTeam} class="space-y-6" novalidate>
          {#if teamErrors.general}
            <p role="alert" class="cc-notice" data-tone="danger">
              {teamErrors.general}
            </p>
          {/if}
          <TextField
            variant="name"
            label="Team name"
            required
            maxlength={50}
            autocomplete="off"
            bind:value={teamName}
            placeholder="Give it a name..."
            error={teamErrors.name}
          />
          <TextField
            variant="description"
            label="Team description"
            maxlength={500}
            bind:value={teamDescription}
            placeholder="Add a description (optional)"
            error={teamErrors.description}
          />
          <div class="flex justify-end">
            <Button
              type="submit"
              class="w-full sm:w-auto"
              loading={isCreatingTeam}
              >{isCreatingTeam ? "Creating…" : "Create team"}</Button
            >
          </div>
        </form>
      {:else if currentStep === "team-invite" && createdTeam}
        <form
          onsubmit={handleInvite}
          class="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]"
        >
          <TextField
            variant="boxed"
            label="Username"
            bind:value={inviteUsername}
            placeholder="username"
            autocomplete="off"
          />
          <label class="grid gap-2 text-sm font-semibold">
            Role
            <select bind:value={inviteRole} class="cc-select">
              {#each inviteRoleOptions as r (r)}
                <option value={r}>{teamRoleLabels[r]}</option>
              {/each}
            </select>
          </label>
          <Button
            type="submit"
            variant="secondary"
            class="col-span-2 sm:col-auto"
            loading={isInviting}
            disabled={!inviteUsername.trim()}>Invite</Button
          >
        </form>
        <div aria-live="polite" class="space-y-3">
          {#if inviteError}
            <p role="alert" class="cc-notice" data-tone="danger">
              {inviteError}
            </p>
          {/if}
          {#if invited.length > 0}
            <ul class="flex flex-wrap gap-2" aria-label="Invited members">
              {#each invited as invite (invite.username)}
                <li class="cc-badge gap-1.5">
                  <ion-icon name="checkmark-circle" aria-hidden="true"
                  ></ion-icon>
                  {invite.username}
                  <span class="text-xs">{teamRoleLabels[invite.role]}</span>
                </li>
              {/each}
            </ul>
          {/if}
        </div>
        <div class="flex justify-end">
          <Button onclick={finishTeam} class="w-full sm:w-auto">Finish</Button>
        </div>
      {/if}
    </div>
  {/key}
</div>

<style>
  .create {
    color-scheme: light;
    --cc-surface-raised: #fff;
    --cc-on-primary: #fff;
    --cc-success: #15803d;
    --cc-danger: #dc2626;
    --cc-counter: var(--cc-primary);
    --cc-dashboard: #7c3aed;
    --cc-dashboard-soft: #f5f3ff;
    --cc-team: #0f766e;
    --cc-team-soft: #f0fdfa;
    --cc-shadow-md: 0 6px 16px rgb(var(--cc-shadow-color) / 0.12);
    --cc-body-sm: 400 0.875rem/1.5 var(--cc-font);
    --cc-caption: 500 0.8125rem/1.5 var(--cc-font);
    max-width: 36rem;
    font: var(--cc-body);
    overflow-wrap: anywhere;
    padding-block: clamp(0rem, 5vh - 1.75rem, 3rem) 2rem;
  }
  :global(html.dark) .create {
    color-scheme: dark;
    --cc-surface-raised: #1d2129;
    --cc-on-primary: #0c0e12;
    --cc-success: #4ade80;
    --cc-danger: #f87171;
    --cc-dashboard: #b89aff;
    --cc-dashboard-soft: #2b2143;
    --cc-team: #45d6c3;
    --cc-team-soft: #10332f;
  }
  .create :global(:where(a, button, select):focus-visible) {
    outline: 2px solid var(--cc-primary);
    outline-offset: 2px;
  }
  .text-cc-ink {
    color: var(--cc-text-primary);
  }
  .text-cc-secondary {
    color: var(--cc-text-secondary);
  }
  .cc-select {
    min-height: 2.75rem;
    padding-inline: 0.75rem;
    background: var(--cc-surface);
    color: var(--cc-text-primary);
    border: 1px solid var(--cc-control-line);
    border-radius: var(--cc-radius-md);
  }
  .cc-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 9999px;
    font: var(--cc-caption);
    font-weight: 600;
    padding: 0.2rem 0.625rem;
    color: color-mix(in srgb, var(--cc-success) 90%, var(--cc-text-primary));
    background: color-mix(in srgb, var(--cc-success) 8%, var(--cc-surface));
  }
  .cc-notice {
    display: flex;
    gap: 0.75rem;
    align-items: center;
    background: var(--cc-surface-raised);
    color: var(--cc-text-primary);
    border: 1px solid var(--cc-border-default);
    border-inline-start: 4px solid var(--cc-danger);
    box-shadow: var(--cc-shadow-md);
    border-radius: var(--cc-radius-md);
    padding: 0.875rem 1rem;
    font: var(--cc-body-sm);
  }
  .cc-progress {
    display: block;
    width: 100%;
    height: 0.5rem;
    appearance: none;
    background: var(--cc-surface-muted);
    border: none;
    border-radius: 9999px;
    overflow: hidden;
  }
  .cc-progress::-webkit-progress-bar {
    background: var(--cc-surface-muted);
  }
  .cc-progress::-webkit-progress-value {
    background: var(--cc-primary);
  }
  .cc-progress::-moz-progress-bar {
    background: var(--cc-primary);
  }
  .picker {
    max-width: 50rem;
    padding-top: clamp(0.75rem, 12vh - 3rem, 6rem);
  }
  aside {
    border-color: var(--cc-border-default);
    font: var(--cc-caption);
  }
  h1 {
    font: 700 1.75rem/1.15 var(--cc-font);
    letter-spacing: -0.035em;
    scroll-margin-block-start: 10rem;
  }
  @media (min-width: 768px) {
    h1 {
      font-size: 2.25rem;
    }
  }
  h1:focus-visible {
    outline: none;
  }
  a {
    color: var(--cc-primary);
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
  @media (prefers-reduced-motion: no-preference) {
    .step {
      animation: reveal var(--cc-fast) ease-out;
    }
    @keyframes reveal {
      from {
        opacity: 0;
        transform: translateY(4px);
      }
    }
  }
</style>
