<script lang="ts">
  import { browser } from "$app/environment";
  import { invalidate } from "$app/navigation";
  import FaqAccordion from "$lib/components/FaqAccordion.svelte";
  import LandingCountingStory from "$lib/components/LandingCountingStory.svelte";
  import MetaTags from "$lib/components/MetaTags.svelte";
  import RollingNumber from "$lib/components/RollingNumber.svelte";
  import { faqItems } from "$lib/data/faq";
  import {
    onCounterCreated,
    onCounterUpdated,
    onStatsUpdated,
  } from "$lib/stores/counters";
  import { subscribeRoom } from "$lib/stores/socket";
  import type { PageData } from "./$types";

  const { data }: { data: PageData } = $props();

  const description =
    "Free shared counters with live updates. Public counting needs no account. Sign in for private counter management, teams, dashboards, and member roles.";

  const teamHighlights = [
    {
      icon: "people-outline",
      title: "One Team, Everything Shared",
      description:
        "Counters and dashboards owned by a team are available to every member automatically.",
    },
    {
      icon: "shield-outline",
      title: "Roles That Carry Over",
      description:
        "Viewer, incrementer, editor, admin, or owner — a member's team role applies to everything the team owns.",
    },
    {
      icon: "share-social-outline",
      title: "Invite or Share a Link",
      description:
        "Invite by username or share a join link with a role you choose. Reset it any time.",
    },
    {
      icon: "lock-closed-outline",
      title: "Private by Default",
      description:
        "Team counters start out private, and team pages are only visible to members.",
    },
  ];

  // Private-counter actions bump the total locally until the next load replaces it
  let liveActions = $state(0);
  const globalSum = $derived(data.globalSum + liveActions);
  $effect(() => {
    data.globalSum;
    liveActions = 0;
  });

  $effect(() => {
    if (!browser) return;

    const leaveFeed = subscribeRoom("feed");
    const unsubUpdate = onCounterUpdated(() => {
      invalidate("marketing:homepage-stats");
    });

    const unsubCreated = onCounterCreated(() => {
      invalidate("marketing:homepage-stats");
    });
    const unsubStats = onStatsUpdated(() => {
      liveActions += 1;
    });

    return () => {
      unsubUpdate();
      unsubCreated();
      unsubStats();
      leaveFeed();
    };
  });

  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: "Count Collab",
        url: "https://count-collab.cc",
        description,
        applicationCategory: "Productivity",
        operatingSystem: "All",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: faqItems.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
    ],
  });
</script>

<MetaTags
  title="Count Collab — Free Real-Time Shared Counters for Teams & Friends"
  {description}
  path="/"
/>

<svelte:head>
  {@html `<script type="application/ld+json">${jsonLd}</script>`}
</svelte:head>

<div class="relative">
  <!-- Background orbs -->
  <div
    class="pointer-events-none absolute top-0 left-0 h-[500px] w-[500px] rounded-full bg-blue-400/20 dark:bg-blue-500/10 blur-[120px]"
    aria-hidden="true"
  ></div>
  <div
    class="pointer-events-none absolute top-[40%] right-0 h-[400px] w-[400px] rounded-full bg-indigo-400/15 dark:bg-indigo-500/10 blur-[120px]"
    aria-hidden="true"
  ></div>

  <!-- HERO -->
  <section
    class="text-center px-4 pt-20 pb-24 sm:pt-28 sm:pb-32 max-w-5xl mx-auto"
  >
    <p
      class="mb-4 inline-block rounded-full bg-blue-100 dark:bg-blue-900 px-4 py-1 text-sm font-medium text-blue-700 dark:text-blue-300 tracking-wide"
    >
      Public counters &middot; No account needed &middot; Live updates
    </p>
    <h1
      class="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 leading-tight"
    >
      One shared tally,
      <span
        class="bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent"
      >
        updated live
      </span>
    </h1>
    <p
      class="mt-6 text-lg sm:text-xl text-slate-500 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed"
    >
      Create an online counter or tally, share it, and keep one total together.
      It updates live for everyone with access. Public counters can be created
      and used without an account.
    </p>

    <!-- Social proof stats -->
    <div class="mt-10 flex flex-col items-center gap-1">
      <p
        class="text-5xl sm:text-7xl font-extrabold text-blue-600 dark:text-blue-400"
      >
        <RollingNumber value={globalSum} />
      </p>
      <p
        class="text-base text-slate-500 dark:text-slate-400 inline-flex items-center gap-1"
      >
        total counts across
        <span class="font-semibold inline-flex items-center"
          ><RollingNumber value={data.counterCount} /></span
        >
        counters
      </p>
    </div>

    <!-- CTA buttons -->
    <div class="mt-10 flex flex-wrap gap-4 justify-center">
      <a
        href="/create?type=counter"
        class="group inline-flex items-center gap-2 rounded-xl bg-blue-600 px-7 py-3.5 text-white font-semibold shadow-lg shadow-blue-600/25 transition-all hover:bg-blue-700 hover:shadow-xl hover:shadow-blue-600/30 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
      >
        Create a Counter
        <span
          class="inline-block transition-transform group-hover:translate-x-0.5"
          >&rarr;</span
        >
      </a>
      <a
        href="/counters"
        class="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-7 py-3.5 font-semibold text-slate-700 dark:text-slate-300 shadow-sm transition-all hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
      >
        Browse Counters
      </a>
    </div>
  </section>

  <LandingCountingStory />

  <!-- TEAMS -->
  <section id="teams" class="px-4 py-20 sm:py-24 max-w-6xl mx-auto">
    <div
      class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-50 via-indigo-50 to-white dark:from-blue-950/40 dark:via-indigo-950/30 dark:to-slate-900 border border-blue-200/60 dark:border-blue-800/30 p-8 sm:p-12"
    >
      <div
        class="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-indigo-300/20 dark:bg-indigo-500/10 blur-3xl"
        aria-hidden="true"
      ></div>
      <div class="relative grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div>
          <p
            class="mb-4 inline-block rounded-full bg-blue-100 dark:bg-blue-900 px-4 py-1 text-sm font-medium text-blue-700 dark:text-blue-300 tracking-wide"
          >
            New &middot; Teams
          </p>
          <h2
            class="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100"
          >
            Share everything at once with Teams
          </h2>
          <p
            class="mt-4 text-lg text-slate-500 dark:text-slate-400 leading-relaxed"
          >
            Stop sharing counters one by one. Create a team, invite your people
            once, and every counter and dashboard the team owns is instantly
            available to them — with exactly the right permissions.
          </p>
          <div class="mt-8 flex flex-wrap gap-4">
            <a
              href="/create?type=team"
              class="group inline-flex items-center gap-2 rounded-xl bg-blue-600 px-7 py-3.5 text-white font-semibold shadow-lg shadow-blue-600/25 transition-all hover:bg-blue-700 hover:shadow-xl hover:shadow-blue-600/30 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              Create a Team
              <span
                class="inline-block transition-transform group-hover:translate-x-0.5"
                >&rarr;</span
              >
            </a>
            <a
              href="/teams"
              class="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-7 py-3.5 font-semibold text-slate-700 dark:text-slate-300 shadow-sm transition-all hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
            >
              Learn More
            </a>
          </div>
        </div>
        <ul class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {#each teamHighlights as highlight (highlight.title)}
            <li
              class="relative isolate overflow-hidden rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800/60 dark:ring-slate-700"
            >
              <ion-icon
                class="pointer-events-none absolute -bottom-4 -right-3 text-blue-600 opacity-[0.06] dark:text-blue-400 dark:opacity-[0.08]"
                name={highlight.icon}
                style="font-size: 120px;"
                aria-hidden="true"
              ></ion-icon>
              <div class="relative">
                <h3
                  class="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100"
                >
                  {highlight.title}
                </h3>
                <p
                  class="mt-2 text-base leading-relaxed text-slate-500 dark:text-slate-400"
                >
                  {highlight.description}
                </p>
              </div>
            </li>
          {/each}
        </ul>
      </div>
    </div>
  </section>

  <!-- USE CASES -->
  <section id="use-cases" class="px-4 py-20 sm:py-24 max-w-6xl mx-auto">
    <div class="text-center mb-16">
      <h2
        class="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100"
      >
        How Teams Use Count Collab
      </h2>
      <p
        class="mt-4 text-lg text-slate-500 dark:text-slate-400 max-w-2xl mx-auto"
      >
        From fitness challenges to inventory tracking — see how teams and
        communities use shared counters every day.
      </p>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      <div
        class="p-6 rounded-2xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 shadow-sm"
      >
        <div class="mb-3 text-3xl">🎟️</div>
        <h3 class="font-bold text-slate-900 dark:text-slate-100">
          Event Attendance
        </h3>
        <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Track headcount at events with a shared counter everyone can update in
          real time. Perfect for conferences, meetups, and venues.
        </p>
      </div>
      <div
        class="p-6 rounded-2xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 shadow-sm"
      >
        <div class="mb-3 text-3xl">💪</div>
        <h3 class="font-bold text-slate-900 dark:text-slate-100">
          Fitness &amp; Habit Tracking
        </h3>
        <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Count workouts, water intake, or steps with friends and stay
          accountable together. Real-time sync keeps everyone motivated.
        </p>
      </div>
      <div
        class="p-6 rounded-2xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 shadow-sm"
      >
        <div class="mb-3 text-3xl">📦</div>
        <h3 class="font-bold text-slate-900 dark:text-slate-100">
          Inventory &amp; Stock
        </h3>
        <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Keep a running tally of supplies, equipment, or stock across your team
          — no spreadsheet needed.
        </p>
      </div>
      <div
        class="p-6 rounded-2xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 shadow-sm"
      >
        <div class="mb-3 text-3xl">🎮</div>
        <h3 class="font-bold text-slate-900 dark:text-slate-100">
          Game Scoreboards
        </h3>
        <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Real-time scoreboards for board games, trivia nights, and
          competitions. Everyone sees the score update live.
        </p>
      </div>
      <div
        class="p-6 rounded-2xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 shadow-sm"
      >
        <div class="mb-3 text-3xl">🎯</div>
        <h3 class="font-bold text-slate-900 dark:text-slate-100">
          Community Goals
        </h3>
        <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Rally your community around a shared counting goal and watch progress
          in real time.
        </p>
        <a
          href="/use-cases/community-goals"
          class="mt-3 inline-block text-sm font-semibold text-blue-700 underline underline-offset-4 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
        >
          Explore community goals <span aria-hidden="true">&rarr;</span>
        </a>
      </div>
      <div
        class="p-6 rounded-2xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 shadow-sm"
      >
        <div class="mb-3 text-3xl">🏫</div>
        <h3 class="font-bold text-slate-900 dark:text-slate-100">
          Classroom &amp; Education
        </h3>
        <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Teachers track participation points, student progress, or class votes
          in real time with a shared counter.
        </p>
      </div>
    </div>
  </section>

  <!-- FAQ -->
  <section id="faq" class="px-4 py-20 sm:py-24 max-w-3xl mx-auto">
    <div class="text-center mb-12">
      <h2
        class="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100"
      >
        Frequently Asked Questions
      </h2>
      <p class="mt-4 text-lg text-slate-500 dark:text-slate-400">
        Everything you need to know about Count Collab.
      </p>
    </div>
    <FaqAccordion items={faqItems} />
  </section>

  <!-- SUPPORT -->
  <section class="px-4 py-16 sm:py-20">
    <div
      class="max-w-2xl mx-auto rounded-3xl bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 dark:from-amber-950/40 dark:via-orange-950/30 dark:to-yellow-950/20 border border-amber-200/60 dark:border-amber-800/30 p-8 sm:p-12 text-center relative overflow-hidden"
    >
      <div
        class="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full bg-amber-300/20 dark:bg-amber-500/10 blur-3xl"
        aria-hidden="true"
      ></div>
      <div
        class="pointer-events-none absolute -bottom-8 -left-8 h-32 w-32 rounded-full bg-orange-300/20 dark:bg-orange-500/10 blur-3xl"
        aria-hidden="true"
      ></div>
      <div class="relative">
        <span class="text-5xl leading-none">☕</span>
        <h2
          class="mt-5 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100"
        >
          Enjoying Count Collab?
        </h2>
        <p
          class="mt-3 text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed"
        >
          Count Collab is free and always will be. If you find it useful,
          consider supporting us — we like coffee.
        </p>
        <div class="mt-8 flex flex-col items-center gap-4">
          <a
            href="https://buymeacoffee.com/countcollab"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-7 py-3.5 text-white font-semibold shadow-lg shadow-amber-500/25 transition-all hover:bg-amber-600 hover:shadow-xl hover:shadow-amber-500/30 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
          >
            <ion-icon name="cafe-outline" style="font-size: 18px;"></ion-icon>
            Buy us a coffee
          </a>
          {#if data.coffeesCount > 0}
            <p
              class="text-sm text-amber-700/70 dark:text-amber-400/60 font-medium"
            >
              <span class="font-bold text-amber-700 dark:text-amber-400"
                ><RollingNumber value={data.coffeesCount} /></span
              > cups and counting
            </p>
          {/if}
        </div>
      </div>
    </div>
  </section>

  <!-- FOOTER CTA -->
  <section class="px-4 py-20 sm:py-24 text-center">
    <div class="max-w-2xl mx-auto">
      <h2
        class="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100"
      >
        Ready to Start Counting?
      </h2>
      <p class="mt-4 text-lg text-slate-500 dark:text-slate-400">
        Create a public counter without signing up. Sign in for private counter
        management, teams, and dashboards.
      </p>
      <div class="mt-8 flex flex-wrap gap-4 justify-center">
        <a
          href="/create?type=counter"
          class="group inline-flex items-center gap-2 rounded-xl bg-blue-600 px-7 py-3.5 text-white font-semibold shadow-lg shadow-blue-600/25 transition-all hover:bg-blue-700 hover:shadow-xl hover:shadow-blue-600/30 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          Create a Counter
          <span
            class="inline-block transition-transform group-hover:translate-x-0.5"
            >&rarr;</span
          >
        </a>
        <a
          href="/counters"
          class="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-7 py-3.5 font-semibold text-slate-700 dark:text-slate-300 shadow-sm transition-all hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
        >
          Browse Counters
        </a>
      </div>
    </div>
  </section>
</div>
