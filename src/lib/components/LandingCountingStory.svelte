<script lang="ts">
  import type { Snippet } from "svelte";

  let { children }: { children?: Snippet } = $props();

  const steps = [
    {
      title: "Create",
      description:
        "Name your counter and start counting. Public counters need no account.",
    },
    {
      title: "Share",
      description:
        "Send the link to the people counting with you. No app to install.",
    },
    {
      title: "Count together",
      description:
        "Keep one total. Allowed changes update live for everyone with access.",
    },
  ];

  const features = [
    {
      icon: "pulse-outline",
      title: "Live updates",
      description: "Connected viewers see accepted changes without refreshing.",
    },
    {
      icon: "share-social-outline",
      title: "Shareable links",
      description:
        "Every counter has its own URL. Send it wherever your group meets.",
    },
    {
      icon: "grid-outline",
      title: "Dashboards",
      description:
        "Group related counters in one view. Sign in to create a dashboard.",
    },
    {
      icon: "time-outline",
      title: "Activity history",
      description:
        "See recent changes and timestamps, with names when available.",
    },
    {
      icon: "trending-up-outline",
      title: "Trends",
      description:
        "Follow your counting activity over time with visual charts.",
    },
    {
      icon: "people-outline",
      title: "Member roles",
      description:
        "Give collaborators viewing, counting, editing, or admin access.",
    },
    {
      icon: "lock-closed-outline",
      title: "Public or private",
      description:
        "Sign in to create read-only or private counters. Private share links grant viewing and counting access.",
    },
    {
      icon: "person-outline",
      title: "No account to get started",
      description: "Create and use public counters without signing up.",
    },
  ];
</script>

<section id="how-it-works" class="process" aria-labelledby="process-heading">
  <div class="section-inner">
    <header class="section-heading">
      <h2 id="process-heading">From a counter to a shared total.</h2>
      <p>Three steps. Nothing to install.</p>
    </header>

    <ol class="steps">
      {#each steps as step, index (step.title)}
        <li>
          <div class="step-illustration" aria-hidden="true">
            <svg viewBox="0 0 280 132" fill="none">
              {#if index === 0}
                <circle class="illustration-disc" cx="140" cy="66" r="29" />
                <path class="illustration-line" d="M132 66H148M140 58V74" />
              {:else if index === 1}
                <path
                  class="illustration-guide"
                  d="M113 66H155L194 32M155 66L194 100"
                />
                <circle class="illustration-disc" cx="84" cy="66" r="29" />
                <g class="illustration-line">
                  <path
                    d="M82 58L87 53A8 8 0 0 1 98 64L93 69M86 74L81 79A8 8 0 0 1 70 68L75 63M79 71L89 61"
                  />
                  <circle cx="208" cy="20" r="4" />
                  <circle cx="208" cy="104" r="4" />
                  <path
                    d="M198 32C198 21 218 21 218 32M198 116C198 105 218 105 218 116"
                  />
                </g>
                <circle class="illustration-node" cx="155" cy="66" r="4" />
              {:else}
                <path
                  class="illustration-guide"
                  d="M64 28C108 28 151 40 194 58M64 66H192M64 104C108 104 151 92 194 74"
                />
                <g class="illustration-line">
                  <circle cx="48" cy="21" r="4" />
                  <path d="M38 34C38 23 58 23 58 34" />
                  <circle cx="48" cy="59" r="4" />
                  <path d="M38 72C38 61 58 61 58 72" />
                  <circle cx="48" cy="97" r="4" />
                  <path d="M38 110C38 99 58 99 58 110" />
                </g>
                <circle class="illustration-disc" cx="220" cy="66" r="28" />
                <g class="shared-count">
                  <text class="count-digit count-zero" x="220" y="66">0</text>
                  <text class="count-digit count-one" x="220" y="66">1</text>
                  <text class="count-digit count-two" x="220" y="66">2</text>
                  <text class="count-digit count-final" x="220" y="66">3</text>
                </g>
                <g class="increment-token">
                  <g>
                    <circle class="increment-disc" cx="0" cy="0" r="6" />
                    <path d="M-4 0H4M0-4V4" />
                    <animateMotion
                      dur="5.4s"
                      repeatCount="indefinite"
                      path="M64 28C108 28 151 40 194 58"
                      keyPoints="0;0;1;1"
                      keyTimes="0;0.12;0.25;1"
                      calcMode="linear"
                    />
                    <animate
                      attributeName="opacity"
                      dur="5.4s"
                      repeatCount="indefinite"
                      values="0;1;1;0;0"
                      keyTimes="0;0.12;0.2;0.25;1"
                      calcMode="discrete"
                    />
                  </g>
                  <g>
                    <circle class="increment-disc" cx="0" cy="0" r="6" />
                    <path d="M-4 0H4M0-4V4" />
                    <animateMotion
                      dur="5.4s"
                      repeatCount="indefinite"
                      path="M64 66H192"
                      keyPoints="0;0;1;1"
                      keyTimes="0;0.37;0.5;1"
                      calcMode="linear"
                    />
                    <animate
                      attributeName="opacity"
                      dur="5.4s"
                      repeatCount="indefinite"
                      values="0;1;1;0;0"
                      keyTimes="0;0.37;0.45;0.5;1"
                      calcMode="discrete"
                    />
                  </g>
                  <g>
                    <circle class="increment-disc" cx="0" cy="0" r="6" />
                    <path d="M-4 0H4M0-4V4" />
                    <animateMotion
                      dur="5.4s"
                      repeatCount="indefinite"
                      path="M64 104C108 104 151 92 194 74"
                      keyPoints="0;0;1;1"
                      keyTimes="0;0.62;0.75;1"
                      calcMode="linear"
                    />
                    <animate
                      attributeName="opacity"
                      dur="5.4s"
                      repeatCount="indefinite"
                      values="0;1;1;0;0"
                      keyTimes="0;0.62;0.7;0.75;1"
                      calcMode="discrete"
                    />
                  </g>
                </g>
              {/if}
            </svg>
            {#if index < steps.length - 1}
              <span class="step-connector">&rarr;</span>
            {/if}
          </div>
          <h3>
            <span class="step-number" aria-hidden="true">0{index + 1}</span
            >{step.title}
          </h3>
          <p>{step.description}</p>
        </li>
      {/each}
    </ol>

    <div class="process-note">
      <p>Counting access and cooldowns still apply.</p>
      <a href="#faq">How access works <span aria-hidden="true">&rarr;</span></a>
    </div>
  </div>
</section>

{@render children?.()}

<section id="features" class="features" aria-labelledby="features-heading">
  <div class="section-inner">
    <header class="section-heading">
      <h2 id="features-heading">Simple to start. Room to organize.</h2>
      <p>The essentials for a quick count or a whole team's counters.</p>
    </header>

    <dl class="feature-list">
      {#each features as feature (feature.title)}
        <div class="feature-row">
          <dt>
            <ion-icon name={feature.icon} aria-hidden="true"></ion-icon>
            <span>{feature.title}</span>
          </dt>
          <dd>{feature.description}</dd>
        </div>
      {/each}
    </dl>
  </div>
</section>

<style>
  .process,
  .features {
    --section-ink: #172033;
    --section-muted: #526077;
    --section-line: #dce2ea;
    --section-accent: #2454d6;
    --section-surface: #ffffff;
    --illustration-fill: #e8efff;
    color: var(--section-ink);
  }

  :global(.dark) .process,
  :global(.dark) .features {
    --section-ink: #edf1f7;
    --section-muted: #a6b2c5;
    --section-line: #334155;
    --section-accent: #93b4ff;
    --section-surface: #111b2b;
    --illustration-fill: #1e3356;
  }

  .section-inner {
    max-width: 1152px;
    margin: 0 auto;
    padding: 64px 24px;
  }

  .section-heading {
    margin-bottom: 36px;
  }

  h2 {
    font-size: clamp(26px, 3vw, 34px);
    font-weight: 650;
    line-height: 1.25;
    letter-spacing: -0.035em;
    text-wrap: balance;
  }

  .section-heading p {
    margin-top: 12px;
    color: var(--section-muted);
    font-size: 15px;
    line-height: 1.6;
  }

  .steps {
    display: grid;
    list-style: none;
  }

  .steps li {
    position: relative;
    padding: 24px 0;
    border-top: 1px solid var(--section-line);
  }

  .step-illustration {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 148px;
    margin-bottom: 24px;
    background-image: radial-gradient(
      var(--section-line) 0.8px,
      transparent 0.8px
    );
    background-size: 16px 16px;
    border-radius: 4px;
  }

  .step-illustration svg {
    display: block;
    width: 100%;
    max-width: 280px;
    height: 132px;
  }

  .illustration-guide {
    stroke: var(--section-muted);
    stroke-width: 1.5;
    stroke-dasharray: 3 5;
    opacity: 0.5;
  }

  .count-digit {
    fill: var(--section-accent);
    text-anchor: middle;
    dominant-baseline: central;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .count-digit {
    font-size: 34px;
  }

  .shared-count .count-digit {
    font-weight: 400;
  }

  .count-one,
  .count-two,
  .count-zero {
    opacity: 0;
  }

  .increment-token {
    stroke: var(--section-accent);
    stroke-width: 1.75;
    stroke-linecap: round;
    opacity: 0;
  }

  .increment-disc {
    fill: var(--illustration-fill);
    stroke-width: 1.25;
  }

  .illustration-disc {
    fill: var(--illustration-fill);
    stroke: var(--section-accent);
    stroke-width: 1.5;
  }

  .illustration-line {
    stroke: var(--section-accent);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .illustration-node {
    fill: var(--section-accent);
  }

  @media (prefers-reduced-motion: no-preference) {
    .process .illustration-guide {
      animation: guide-flow 6s linear infinite;
    }

    .process .illustration-disc,
    .process .illustration-node {
      transform-box: fill-box;
      transform-origin: center;
      animation: count-pulse 6s ease-in-out infinite;
    }

    .process .count-zero {
      animation: count-zero-cycle 5.4s steps(1, end) infinite;
    }

    .process .count-one {
      animation: count-one-cycle 5.4s steps(1, end) infinite;
    }

    .process .count-two {
      animation: count-two-cycle 5.4s steps(1, end) infinite;
    }

    .process .count-final {
      animation: count-final-cycle 5.4s steps(1, end) infinite;
    }

    .process .increment-token {
      opacity: 1;
    }

    .process .steps li:nth-child(2) .illustration-disc,
    .process .steps li:nth-child(2) .illustration-node {
      animation-delay: 0.4s;
    }
  }

  @keyframes guide-flow {
    to {
      stroke-dashoffset: -16;
    }
  }

  @keyframes count-pulse {
    0%,
    75%,
    100% {
      transform: scale(1);
    }
    82% {
      transform: scale(1.08);
    }
  }

  @keyframes count-zero-cycle {
    0%,
    24.9% {
      opacity: 1;
    }
    25%,
    100% {
      opacity: 0;
    }
  }

  @keyframes count-one-cycle {
    0%,
    24.9%,
    50%,
    100% {
      opacity: 0;
    }
    25%,
    49.9% {
      opacity: 1;
    }
  }

  @keyframes count-two-cycle {
    0%,
    49.9%,
    75%,
    100% {
      opacity: 0;
    }
    50%,
    74.9% {
      opacity: 1;
    }
  }

  @keyframes count-final-cycle {
    0%,
    74.9%,
    100% {
      opacity: 0;
    }
    75%,
    99.9% {
      opacity: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .process .increment-token {
      display: none;
    }

    .process .count-zero,
    .process .count-one,
    .process .count-two {
      display: none;
    }

    .process .count-final {
      opacity: 1;
    }
  }

  .step-connector {
    display: none;
  }

  .step-number {
    font-size: 12px;
    font-weight: 600;
    line-height: 1;
    letter-spacing: 0;
    font-variant-numeric: tabular-nums;
    color: var(--section-accent);
  }

  h3 {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 18px;
    font-weight: 600;
    line-height: 1.4;
    letter-spacing: -0.02em;
  }

  .steps p {
    max-width: 300px;
    margin-top: 8px;
    font-size: 14px;
    line-height: 1.7;
    color: var(--section-muted);
  }

  .process-note {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 24px;
    margin-top: 20px;
    font-size: 12px;
    line-height: 1.6;
    color: var(--section-muted);
  }

  a {
    color: var(--section-accent);
    text-underline-offset: 4px;
  }

  a:hover {
    text-decoration: underline;
  }

  a:focus-visible {
    outline: 2px solid var(--section-accent);
    outline-offset: 4px;
  }

  .features {
    background: var(--section-surface);
    border-block: 1px solid var(--section-line);
  }

  .feature-list {
    display: grid;
  }

  .feature-row {
    display: grid;
    gap: 6px;
    padding: 20px 0;
    border-top: 1px solid var(--section-line);
    align-content: start;
  }

  dt {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.6;
  }

  dd {
    margin: 0;
    padding-left: 34px;
    font-size: 13px;
    line-height: 1.7;
    color: var(--section-muted);
  }

  ion-icon {
    flex-shrink: 0;
    margin-top: 1px;
    font-size: 22px;
    color: var(--section-accent);
  }

  @media (min-width: 640px) {
    .section-inner {
      padding: 72px 32px;
    }

    .steps {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 32px;
    }

    .steps li {
      padding-top: 28px;
    }

    .step-connector {
      display: block;
      position: absolute;
      right: -25px;
      top: 50%;
      transform: translateY(-50%);
      color: var(--section-muted);
      font-size: 20px;
    }

    .feature-row {
      grid-template-columns: 160px minmax(0, 1fr);
      gap: 16px;
    }

    dd {
      padding-left: 0;
    }
  }

  @media (min-width: 1024px) {
    .feature-list {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: 48px;
    }

    .feature-row {
      grid-template-columns: 170px minmax(0, 1fr);
    }
  }
</style>
