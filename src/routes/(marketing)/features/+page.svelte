<script lang="ts">
  import MetaTags from "$lib/components/MetaTags.svelte";
</script>

<MetaTags
  title="Features — Count Collab"
  description="Explore all the features of Count Collab: real-time sync, shareable links, dashboards, teams, activity history, member roles, and more."
  path="/features"
/>

<div class="max-w-5xl mx-auto px-4 py-16 sm:py-24">
  <div class="text-center mb-16">
    <h1
      class="text-4xl sm:text-5xl font-extrabold text-slate-900 dark:text-slate-100"
    >
      Features
    </h1>
    <p
      class="mt-4 text-lg text-slate-500 dark:text-slate-400 max-w-2xl mx-auto"
    >
      Count Collab is packed with everything you need for seamless real-time
      collaboration. Here's what makes it stand out.
    </p>
  </div>

  <div class="space-y-16">
    <!-- Real-Time Sync -->
    <div class="flex flex-col md:flex-row gap-6 items-start">
      <div
        class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-400"
      >
        <ion-icon
          name="sparkles-outline"
          style="font-size: 28px;"
          aria-hidden="true"
        ></ion-icon>
      </div>
      <div>
        <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100">
          Real-Time Sync
        </h2>
        <p class="mt-2 text-slate-600 dark:text-slate-400 leading-relaxed">
          Accepted count changes update live for connected viewers with access
          using WebSocket technology (Socket.IO), without a manual refresh.
          Counting permissions, direction, cooldowns, and other rate limits
          still apply; live synchronization does not mean unlimited rapid taps.
        </p>
      </div>
    </div>

    <!-- Share via Link -->
    <div class="flex flex-col md:flex-row gap-6 items-start">
      <div
        class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400"
      >
        <ion-icon
          name="share-social-outline"
          style="font-size: 28px;"
          aria-hidden="true"
        ></ion-icon>
      </div>
      <div>
        <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100">
          Share via Link
        </h2>
        <p class="mt-2 text-slate-600 dark:text-slate-400 leading-relaxed">
          Each counter gets a unique URL. Anyone with a public counter link can
          view and change the count in its configured direction. For private
          counters, a valid share-token link grants access to view and change
          the count, even without signing in. Forwarding it grants the same
          access, not permission to edit settings or manage members.
          Resetting the link invalidates the old link and removes the counter
          from the lists of people who saved it;
          separately granted counter or team membership access is unchanged.
        </p>
      </div>
    </div>

    <!-- Dashboards -->
    <div class="flex flex-col md:flex-row gap-6 items-start">
      <div
        class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-400"
      >
        <ion-icon
          name="grid-outline"
          style="font-size: 28px;"
          aria-hidden="true"
        ></ion-icon>
      </div>
      <div>
        <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100">
          Dashboards
        </h2>
        <p class="mt-2 text-slate-600 dark:text-slate-400 leading-relaxed">
          Sign in to group related counters on a dashboard, such as one count
          for each cleanup zone. Arrange the cards and update counts directly
          where you have permission. Each counter keeps its own access rules:
          access to a dashboard does not grant access to a private counter on
          it. A dashboard shows individual totals; it does not automatically add
          them together.
        </p>
      </div>
    </div>

    <!-- Teams -->
    <div id="teams" class="flex flex-col md:flex-row gap-6 items-start">
      <div
        class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-orange-100 dark:bg-orange-900 text-orange-600 dark:text-orange-400"
      >
        <ion-icon
          name="people-circle-outline"
          style="font-size: 28px;"
          aria-hidden="true"
        ></ion-icon>
      </div>
      <div>
        <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100">
          Teams
        </h2>
        <p class="mt-2 text-slate-600 dark:text-slate-400 leading-relaxed">
          Stop sharing counters one by one. Create a team, add your people once,
          and every counter and dashboard the team owns is instantly available
          to all of its members. Team roles — <strong>viewer</strong>,
          <strong>incrementer</strong>, <strong>editor</strong>,
          <strong>admin</strong>, and <strong>owner</strong> — carry over to everything
          the team owns, so permissions stay consistent. Invite members by username
          or share a join link for viewer, incrementer, or editor access, move your
          existing counters and dashboards into a team whenever you like, and keep
          things private: team counters start out private and team pages are only
          visible to members. Individual resource visibility and private share links
          can grant access beyond the team.
        </p>
        <a
          href="/teams"
          class="mt-4 inline-flex items-center gap-2 font-semibold text-blue-700 underline underline-offset-4 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
        >
          Explore Teams <span aria-hidden="true">&rarr;</span>
        </a>
      </div>
    </div>

    <!-- Goals -->
    <div id="goals" class="flex flex-col md:flex-row gap-6 items-start">
      <div
        class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-400"
      >
        <ion-icon
          name="trophy-outline"
          style="font-size: 28px;"
          aria-hidden="true"
        ></ion-icon>
      </div>
      <div>
        <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100">
          Shared Goals
        </h2>
        <p class="mt-2 text-slate-600 dark:text-slate-400 leading-relaxed">
          Add milestones to a counter, such as 25 and 100 bags collected. Sign
          in to create and manage a counter, then use Edit to enable goals and
          add their amounts and descriptions. Viewers can follow progress on the
          counter page. Goals can be positive or negative; their reached state
          depends on the count and direction, and can change if the count moves
          back across a threshold.
        </p>
        <a
          href="/use-cases/community-goals"
          class="mt-4 inline-flex items-center gap-2 font-semibold text-blue-700 underline underline-offset-4 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
        >
          Follow the community goals guide <span aria-hidden="true">&rarr;</span
          >
        </a>
      </div>
    </div>

    <!-- Activity History -->
    <div class="flex flex-col md:flex-row gap-6 items-start">
      <div
        class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-900 text-amber-600 dark:text-amber-400"
      >
        <ion-icon
          name="time-outline"
          style="font-size: 28px;"
          aria-hidden="true"
        ></ion-icon>
      </div>
      <div>
        <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100">
          Activity History
        </h2>
        <p class="mt-2 text-slate-600 dark:text-slate-400 leading-relaxed">
          Review up to 20 of the most recent count changes and their timestamps
          on the counter page. Usernames are shown when available; otherwise
          entries show "Someone". Changes made without signing in are not
          attributed to a named contributor. The display limit does not delete
          older stored changes, but the current view is not full-history
          browsing.
        </p>
      </div>
    </div>

    <!-- Trends -->
    <div class="flex flex-col md:flex-row gap-6 items-start">
      <div
        class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-rose-100 dark:bg-rose-900 text-rose-600 dark:text-rose-400"
      >
        <ion-icon
          name="trending-up-outline"
          style="font-size: 28px;"
          aria-hidden="true"
        ></ion-icon>
      </div>
      <div>
        <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100">
          Trends
        </h2>
        <p class="mt-2 text-slate-600 dark:text-slate-400 leading-relaxed">
          Visual trend charts appear on every counter card, showing activity
          patterns at a glance. Spot trends, identify peak activity times, and
          understand how your counters are being used — all without navigating
          away from the overview.
        </p>
      </div>
    </div>

    <!-- Public & Private -->
    <div class="flex flex-col md:flex-row gap-6 items-start">
      <div
        class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-violet-100 dark:bg-violet-900 text-violet-600 dark:text-violet-400"
      >
        <ion-icon
          name="shield-outline"
          style="font-size: 28px;"
          aria-hidden="true"
        ></ion-icon>
      </div>
      <div>
        <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100">
          Public &amp; Private Counters
        </h2>
        <p class="mt-2 text-slate-600 dark:text-slate-400 leading-relaxed">
          Choose from three visibility modes: <strong>public</strong> (anyone
          can view and change the count), <strong>public read-only</strong>
          (anyone can view; members with counting access can change it), and
          <strong>private</strong> (members can access; anyone with a valid share-token
          link can also view and change the count without signing in). Sharing that
          link grants access, including when it is forwarded. Private does not mean
          team members only. Sign in to create public read-only or private counters.
          Each counter can count up, down, or both as configured.
        </p>
      </div>
    </div>

    <!-- No Account Required -->
    <div class="flex flex-col md:flex-row gap-6 items-start">
      <div
        class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-100 dark:bg-teal-900 text-teal-600 dark:text-teal-400"
      >
        <ion-icon
          name="person-outline"
          style="font-size: 28px;"
          aria-hidden="true"
        ></ion-icon>
      </div>
      <div>
        <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100">
          Public Counting, No Account
        </h2>
        <p class="mt-2 text-slate-600 dark:text-slate-400 leading-relaxed">
          Create and use public counters without an account. Signing in is
          required to create public read-only or private counters, manage
          settings and members, create dashboards, or create and join teams.
          Recipients with a valid private-counter share link can access it
          without signing in.
        </p>
      </div>
    </div>

    <!-- Member Roles -->
    <div class="flex flex-col md:flex-row gap-6 items-start">
      <div
        class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-cyan-100 dark:bg-cyan-900 text-cyan-600 dark:text-cyan-400"
      >
        <ion-icon
          name="people-outline"
          style="font-size: 28px;"
          aria-hidden="true"
        ></ion-icon>
      </div>
      <div>
        <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100">
          Member Roles
        </h2>
        <p class="mt-2 text-slate-600 dark:text-slate-400 leading-relaxed">
          Invite collaborators and assign granular roles: <strong>viewer</strong
          >
          (read-only access), <strong>incrementer</strong> (can modify the
          count), <strong>editor</strong> (can update counter details), or
          <strong>admin</strong> (full management access). This role-based access
          control helps give each collaborator the appropriate access. Counter and
          dashboard memberships have their own roles; dashboards do not have an incrementer
          role. Team roles also apply to resources the team owns.
        </p>
      </div>
    </div>
  </div>

  <!-- CTA -->
  <div class="text-center mt-20">
    <a
      href="/create?type=counter"
      class="group inline-flex items-center gap-2 rounded-xl bg-blue-600 px-7 py-3.5 text-white font-semibold shadow-lg shadow-blue-600/25 transition-all hover:bg-blue-700 hover:shadow-xl hover:shadow-blue-600/30 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
    >
      Try It Now — Create a Counter
      <span
        class="inline-block transition-transform group-hover:translate-x-0.5"
        >&rarr;</span
      >
    </a>
  </div>
</div>
