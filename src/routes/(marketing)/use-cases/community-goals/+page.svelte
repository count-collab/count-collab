<script lang="ts">
  import MetaTags from "$lib/components/MetaTags.svelte";
  import CallToAction from "$lib/components/marketing/CallToAction.svelte";
  import Hero from "$lib/components/marketing/Hero.svelte";
  import SectionLabel from "$lib/components/marketing/SectionLabel.svelte";
  import Steps from "$lib/components/marketing/Steps.svelte";
  import type { PageData } from "./$types";

  const { data }: { data: PageData } = $props();
  const createHref = $derived(
    data.session?.user
      ? "/create?type=counter"
      : "/login?redirectTo=%2Fcreate%3Ftype%3Dcounter",
  );

  const steps = [
    {
      number: "01",
      title: "Choose what counts",
      description:
        "Agree on one unit, such as a filled bag, and who records each one. Sign in, create a counter, and choose its visibility.",
    },
    {
      number: "02",
      title: "Pick a direction",
      description:
        "Choose increment only for additions, or both directions if contributors should be able to subtract an accidental addition.",
    },
    {
      number: "03",
      title: "Add milestones",
      description:
        "On the new counter, select Edit, enable counter goals, and add amounts and descriptions. Save your changes.",
    },
    {
      number: "04",
      title: "Share and count",
      description:
        "Share the counter with the right people. Contributors update the count; connected viewers see accepted changes live.",
    },
  ];
</script>

<MetaTags
  title="Community Goal Counter: Track Shared Progress | Count Collab"
  description="Set up a shared community goal counter, add milestones, and choose who can view or contribute to your group's progress."
  path="/use-cases/community-goals"
/>

<div class="overflow-hidden bg-slate-50 dark:bg-slate-900">
  <Hero
    label="Count Collab / Community goals"
    description="Give a shared effort one count to gather around. Track completed work together and mark the milestones along the way."
    primaryLabel="Create a goal counter"
    primaryHref={createHref}
    secondaryLabel="See the setup"
    secondaryHref="#setup"
    note="Sign in to manage a counter and add goals."
  >
    {#snippet title()}
      Small actions.<br />
      <span class="text-blue-600 dark:text-blue-400">Shared progress.</span>
    {/snippet}
    <div
      class="example-sheet mx-auto w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-800 sm:p-9"
    >
      <p
        class="font-mono text-xs font-bold uppercase tracking-widest text-blue-700 dark:text-blue-400"
      >
        Example / neighborhood cleanup
      </p>
      <p class="mt-6 text-sm font-semibold text-slate-500 dark:text-slate-400">
        Filled bags collected
      </p>
      <p
        class="mt-1 text-6xl font-extrabold tabular-nums tracking-tight text-slate-950 dark:text-white"
      >
        42 <span class="text-2xl font-medium text-slate-400">/ 100</span>
      </p>
      <div
        class="mt-6 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
        aria-hidden="true"
      >
        <div class="h-full w-[42%] rounded-full bg-blue-600"></div>
      </div>
      <div
        class="mt-7 divide-y divide-slate-100 border-y border-slate-100 dark:divide-slate-700 dark:border-slate-700"
      >
        <p class="flex justify-between gap-4 py-4 text-sm">
          <span class="font-semibold text-slate-800 dark:text-slate-200"
            >25 bags</span
          ><span class="text-emerald-700 dark:text-emerald-400">Reached</span>
        </p>
        <p class="flex justify-between gap-4 py-4 text-sm">
          <span class="font-semibold text-slate-800 dark:text-slate-200"
            >100 bags</span
          ><span class="text-slate-500 dark:text-slate-400">Next milestone</span
          >
        </p>
      </div>
      <p class="mt-4 text-xs text-slate-500 dark:text-slate-400">
        Illustrative example, not a live counter.
      </p>
    </div>
  </Hero>

  <section id="setup">
    <div class="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
      <SectionLabel text="A practical setup" />
      <h2
        class="mt-5 max-w-3xl text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl"
      >
        From a shared idea to a shared count.
      </h2>
      <p
        class="mt-5 max-w-2xl leading-relaxed text-slate-600 dark:text-slate-400"
      >
        For a cleanup, count each filled bag once. Set goals at 25 and 100 bags
        so volunteers can see the next milestone on the counter page.
      </p>
      <div class="mt-12"><Steps {steps} /></div>
    </div>
  </section>

  <section
    class="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20 lg:px-8"
  >
    <div>
      <SectionLabel text="Choose your audience" />
      <h2
        class="mt-5 text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl"
      >
        Decide who can do what.
      </h2>
      <p class="mt-5 leading-relaxed text-slate-600 dark:text-slate-400">
        Visibility determines whether the wider community can contribute or only
        follow along.
      </p>
    </div>
    <div
      class="divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-700 dark:border-slate-700"
    >
      <div class="py-6">
        <h3 class="font-bold text-slate-900 dark:text-slate-100">
          Public: open participation
        </h3>
        <p class="mt-2 leading-relaxed text-slate-600 dark:text-slate-400">
          Anyone can view and count in the configured direction, including
          people without an account. Public counters are not protected from
          unwanted contributions.
        </p>
      </div>
      <div class="py-6">
        <h3 class="font-bold text-slate-900 dark:text-slate-100">
          Public read-only: public progress, selected contributors
        </h3>
        <p class="mt-2 leading-relaxed text-slate-600 dark:text-slate-400">
          Anyone can view the progress. Invite signed-in members with counting
          access to update it. Sign in to create this type of counter.
        </p>
      </div>
      <div class="py-6">
        <h3 class="font-bold text-slate-900 dark:text-slate-100">
          Private: share with care
        </h3>
        <p class="mt-2 leading-relaxed text-slate-600 dark:text-slate-400">
          Members can access the counter, as can anyone with a valid private
          share link. That link allows viewing and counting without signing in
          and can be forwarded. It does not grant management access.
        </p>
      </div>
      <p
        class="py-6 text-sm leading-relaxed text-slate-600 dark:text-slate-400"
      >
        For public counters, default cooldowns are 30 seconds for guests and 5
        seconds for signed-in users; administrators can change them. Other
        limits apply. <a
          href="/faq"
          class="font-semibold text-blue-700 underline underline-offset-4 dark:text-blue-400"
          >Read the counting and sharing FAQ</a
        >.
      </p>
    </div>
  </section>

  <section>
    <div
      class="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-2 lg:gap-20 lg:px-8"
    >
      <div>
        <SectionLabel text="Keep the count meaningful" />
        <h2
          class="mt-5 text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl"
        >
          A milestone is not the whole story.
        </h2>
        <p class="mt-5 leading-relaxed text-slate-600 dark:text-slate-400">
          Agree on a counting process to avoid recording the same bag twice. A
          goal can become unreached if a count moves back below its threshold;
          check the current count as well as the milestone.
        </p>
      </div>
      <div class="space-y-5 leading-relaxed text-slate-600 dark:text-slate-400">
        <p>
          Need separate counts for different zones? Sign in to create a
          dashboard and arrange their counters together. It shows each total
          separately, not an automatic combined total. Each counter still has
          its own access rules.
        </p>
        <p>
          For a recurring group, a team can own its counters and dashboard;
          members receive access according to their team roles. <a
            href="/teams"
            class="font-semibold text-blue-700 underline underline-offset-4 dark:text-blue-400"
            >Explore team roles</a
          >.
        </p>
        <p>
          The counter page shows up to 20 recent changes, not a complete
          browsable history. Anonymous changes are not attributed to a named
          contributor.
        </p>
      </div>
    </div>
  </section>

  <CallToAction
    label="Your community / your goal"
    heading="Give your next milestone a shared count."
    description="Sign in, create a counter, and add your milestones in Edit."
    actionLabel="Create a goal counter"
    actionHref={createHref}
  />
</div>
