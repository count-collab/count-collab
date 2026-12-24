<script lang="ts">
  const {
    version,
    commit,
    compactOnMobile = false,
  }: { version: string; commit: string; compactOnMobile?: boolean } = $props();
</script>

<footer
  class="bg-slate-100 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 mt-12"
>
  <div
    class="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 {compactOnMobile
      ? 'py-5 md:pt-12 md:pb-8'
      : 'pt-12 pb-8'}"
  >
    <div
      class="md:grid-cols-5 gap-8 {compactOnMobile
        ? 'hidden md:grid'
        : 'grid grid-cols-2'}"
    >
      <div>
        <h3
          class="text-sm font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-4"
        >
          Product
        </h3>
        <ul class="space-y-2">
          <li>
            <a
              href="/?landing"
              class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition"
              >Landing Page</a
            >
          </li>
          <li>
            <a
              href="/features"
              class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition"
              >Features</a
            >
          </li>
          <li>
            <a
              href="/teams"
              class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition"
              >Teams</a
            >
          </li>
          <li>
            <a
              href="/use-cases"
              class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition"
              >Use Cases</a
            >
          </li>
          <li>
            <a
              href="/how-it-works"
              class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition"
              >How It Works</a
            >
          </li>
          <li>
            <a
              href="/faq"
              class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition"
              >FAQ</a
            >
          </li>
        </ul>
      </div>
      <div>
        <h3
          class="text-sm font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-4"
        >
          Explore
        </h3>
        <ul class="space-y-2">
          <li>
            <a
              href="/browse?type=counters"
              class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition"
              >Browse Counters</a
            >
          </li>
          <li>
            <a
              href="/browse?type=dashboards"
              class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition"
              >Browse Dashboards</a
            >
          </li>
          <li>
            <a
              href="/create?type=counter"
              class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition"
              >Create a Counter</a
            >
          </li>
        </ul>
      </div>
      <div>
        <h3
          class="text-sm font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-4"
        >
          Account
        </h3>
        <ul class="space-y-2">
          <li>
            <a
              href="/login"
              class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition"
              >Sign In</a
            >
          </li>
          <li>
            <a
              href="/home"
              class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition"
              >Home</a
            >
          </li>
        </ul>
      </div>
      <div>
        <h3
          class="text-sm font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-4"
        >
          Legal
        </h3>
        <ul class="space-y-2">
          <li>
            <a
              href="/imprint"
              class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition"
              >Imprint</a
            >
          </li>
          <li>
            <a
              href="/privacy"
              class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition"
              >Privacy Policy</a
            >
          </li>
          <li>
            <a
              href="/terms"
              class="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition"
              >Terms of Service</a
            >
          </li>
        </ul>
      </div>
      <div>
        <h3
          class="text-sm font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wider mb-4"
        >
          About
        </h3>
        <p class="text-sm text-slate-500 dark:text-slate-400">
          Count Collab is a free, real-time collaborative counter platform built
          for teams and communities.
        </p>
        <a
          href="https://buymeacoffee.com/countcollab"
          target="_blank"
          rel="noopener noreferrer"
          class="mt-4 inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 transition"
        >
          <ion-icon name="cafe-outline" style="font-size: 16px;"></ion-icon>
          Buy us a coffee
        </a>
      </div>
    </div>
    <div
      class="border-slate-200 dark:border-slate-800 text-center {compactOnMobile
        ? 'md:border-t md:mt-10 md:pt-8'
        : 'border-t mt-10 pt-8'}"
    >
      <p class="text-sm text-slate-500 dark:text-slate-500">
        &copy; 2026 Count Collab. Shared counts for everyone.
      </p>
      <p class="mt-1 text-xs text-slate-400 dark:text-slate-600">
        <a
          href="/imprint"
          class="hover:text-slate-600 dark:hover:text-slate-400 transition"
          >Imprint</a
        >
        &middot;
        <a
          href="/privacy"
          class="hover:text-slate-600 dark:hover:text-slate-400 transition"
          >Privacy</a
        >
        &middot;
        <a
          href="/terms"
          class="hover:text-slate-600 dark:hover:text-slate-400 transition"
          >Terms</a
        >
      </p>
      <p class="mt-1 text-xs text-slate-400 dark:text-slate-600">
        <a
          href="https://github.com/count-collab/count-collab"
          target="_blank"
          rel="noopener noreferrer"
          class="hover:text-slate-600 dark:hover:text-slate-400 transition"
        >
          v{version} · {commit}
        </a>
      </p>
    </div>
  </div>
</footer>
