<script lang="ts">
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
                  <circle cx="208" cy="24" r="13" />
                  <circle cx="208" cy="108" r="13" />
                  <path d="M204 24H212M208 20V28M204 108H212M208 104V112" />
                </g>
                <circle class="illustration-node" cx="155" cy="66" r="4" />
              {:else}
                <path
                  class="illustration-guide"
                  d="M74 28L121 66M74 66H157M74 104L121 66"
                />
                <g class="illustration-line">
                  <circle cx="60" cy="28" r="16" />
                  <circle cx="60" cy="66" r="16" />
                  <circle cx="60" cy="104" r="16" />
                  <path d="M149 58L157 66L149 74" />
                </g>
                <text class="contribution-number" x="60" y="28">2</text>
                <text class="contribution-number" x="60" y="66">2</text>
                <text class="contribution-number" x="60" y="104">1</text>
                <text class="count-number" x="205" y="69">5</text>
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

  .count-number,
  .contribution-number {
    fill: var(--section-accent);
    text-anchor: middle;
    dominant-baseline: central;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .count-number {
    font-size: 64px;
  }

  .contribution-number {
    font-size: 17px;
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

    .process .count-number {
      animation: count-emphasis 6s ease-in-out infinite;
    }

    .process .steps li:nth-child(2) .illustration-disc,
    .process .steps li:nth-child(2) .illustration-node {
      animation-delay: 0.4s;
    }

    .process .steps li:nth-child(3) .count-number {
      animation-delay: 0.8s;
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

  @keyframes count-emphasis {
    0%,
    75%,
    100% {
      opacity: 1;
    }
    82% {
      opacity: 0.65;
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
