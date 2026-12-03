<script lang="ts">
  const useCases = [
    {
      title: "Event Attendance",
      image: "events",
      description:
        "Track headcount at events with a shared counter everyone can update in real time. Perfect for conferences, meetups, and venues.",
    },
    {
      title: "Fitness & Habit Tracking",
      image: "fitness",
      description:
        "Count workouts, water intake, or steps with friends and stay accountable together. Real-time sync keeps everyone motivated.",
    },
    {
      title: "Inventory & Stock",
      image: "inventory",
      description:
        "Keep a running tally of supplies, equipment, or stock across your team — no spreadsheet needed.",
    },
    {
      title: "Game Scoreboards",
      image: "games",
      description:
        "Real-time scoreboards for board games, trivia nights, and competitions. Everyone sees the score update live.",
    },
    {
      title: "Community Goals",
      image: "community",
      description:
        "Rally your community around a shared counting goal and watch progress in real time.",
    },
    {
      title: "Classroom & Education",
      image: "classroom",
      description:
        "Teachers track participation points, student progress, or class votes in real time with a shared counter.",
    },
  ];
</script>

<div class="explorer" aria-label="Explore use cases">
  {#each useCases as useCase, index (useCase.title)}
    {#snippet cardContents()}
      <summary>
        <h3>
          <span class="compact-title">{useCase.title}</span>
          <span class="expanded-title" aria-hidden="true">{useCase.title}</span>
        </h3>
        <span class="indicator" aria-hidden="true">
          <svg viewBox="0 0 16 16" fill="none">
            <path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="2" />
          </svg>
        </span>
      </summary>
      <p>{useCase.description}</p>
    {/snippet}
    {#if index === 0}
      <details
        name="homepage-use-cases"
        open
        style:background-image="url('/images/use-cases/{useCase.image}.jpg')"
      >
        {@render cardContents()}
      </details>
    {:else}
      <details
        name="homepage-use-cases"
        style:background-image="url('/images/use-cases/{useCase.image}.jpg')"
      >
        {@render cardContents()}
      </details>
    {/if}
  {/each}
</div>
<div class="explorer-footer text-slate-500 dark:text-slate-400">
  <a
    href="/use-cases/community-goals"
    class="text-blue-700 dark:text-blue-400"
  >
    Explore community goals <span aria-hidden="true">&rarr;</span>
  </a>
</div>

<style>
  .explorer {
    display: flex;
    gap: 0.75rem;
    height: 28rem;
  }

  details {
    position: relative;
    flex: 1 1 0;
    min-width: 0;
    overflow: hidden;
    border-radius: 1.25rem;
    background-color: #1e293b;
    background-position: center;
    background-size: cover;
    color: white;
    transition: flex-grow 450ms cubic-bezier(0.2, 0.7, 0.2, 1);
  }

  details::before {
    position: absolute;
    inset: 0;
    content: "";
    pointer-events: none;
    background: linear-gradient(180deg, rgb(15 23 42 / 25%) 0%, rgb(15 23 42 / 45%) 40%, rgb(15 23 42 / 94%) 100%);
  }

  details::after {
    position: absolute;
    z-index: 1;
    inset: 0;
    content: "";
    pointer-events: none;
    background: rgb(15 23 42 / 24%);
    opacity: 1;
    transition: opacity 450ms cubic-bezier(0.2, 0.7, 0.2, 1);
  }

  details[open] {
    display: flex;
    flex-direction: column;
    flex-grow: 5;
  }

  details[open]::after {
    opacity: 0;
  }

  summary {
    position: absolute;
    z-index: 2;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: 1.75rem;
    cursor: pointer;
    list-style: none;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  summary:focus-visible {
    outline: 3px solid white;
    outline-offset: -5px;
    border-radius: 1.25rem;
  }

  h3 {
    position: relative;
    flex: 1;
    width: 100%;
    margin: 0;
    font-size: 1rem;
    font-weight: 700;
    line-height: 1.2;
  }

  .compact-title,
  .expanded-title {
    position: absolute;
    transition:
      opacity 220ms ease,
      transform 220ms ease;
  }

  .compact-title {
    bottom: 1rem;
    left: 50%;
    writing-mode: vertical-rl;
    transform: translateX(-50%) rotate(180deg);
  }

  .expanded-title {
    bottom: 0;
    left: 0;
    width: min(28rem, calc(50vw - 5rem));
    font-size: clamp(1.5rem, 2.4vw, 2.25rem);
    opacity: 0;
    transform: translateY(0.25rem);
  }

  details[open] .compact-title {
    opacity: 0;
    transform: translateX(-50%) rotate(180deg) translateY(-0.25rem);
  }

  details[open] .expanded-title {
    opacity: 1;
    transform: none;
  }

  .indicator {
    display: grid;
    width: 2rem;
    height: 2rem;
    place-items: center;
    border: 1px solid rgb(255 255 255 / 60%);
    border-radius: 50%;
  }

  .indicator svg {
    width: 1.125rem;
    height: 1.125rem;
  }

  details[open] summary {
    position: relative;
    flex: 1;
    align-items: flex-start;
    padding: 1.75rem 1.75rem 0;
  }

  details[open] .indicator {
    display: none;
  }

  details p {
    position: relative;
    z-index: 2;
    width: min(28rem, calc(50vw - 5rem));
    flex: none;
    margin: 0.75rem 1.75rem 1.75rem;
    color: #f1f5f9;
    font-size: 0.95rem;
    line-height: 1.6;
    pointer-events: none;
  }

  .explorer-footer {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.75rem;
    margin-top: 1rem;
    font-size: 0.875rem;
  }

  .explorer-footer a {
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 4px;
  }

  @media (max-width: 767px) {
    .explorer {
      height: auto;
      flex-direction: column;
    }

    details {
      flex: none;
      height: 4.5rem;
      transition: height 450ms cubic-bezier(0.2, 0.7, 0.2, 1);
    }

    details[open] {
      height: 19rem;
      overflow-y: auto;
    }

    summary {
      flex-direction: row;
      gap: 1rem;
      padding: 1rem 1.25rem;
    }

    h3 {
      align-self: stretch;
      width: auto;
    }

    .compact-title {
      bottom: 50%;
      left: 0;
      writing-mode: horizontal-tb;
      transform: translateY(50%);
    }

    .expanded-title {
      right: 0;
      width: auto;
      font-size: clamp(1.5rem, 2.4vw, 2.25rem);
    }

    details[open] .compact-title {
      transform: translateY(50%) translateX(-0.25rem);
    }

    details[open] summary {
      flex-direction: column;
      align-items: flex-start;
      padding: 1.25rem 1.25rem 0;
    }

    details p {
      width: auto;
      margin: 0.75rem 1.25rem 1.25rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    details {
      transition: none;
    }

    details::after {
      transition: none;
    }
  }
</style>
