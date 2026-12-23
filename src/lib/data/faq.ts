export interface FaqItem {
  question: string;
  answer: string;
}

export const faqItems: FaqItem[] = [
  {
    question: "What is Count Collab?",
    answer:
      "Count Collab is a free, collaborative counter platform. Create counters with different visibility and update permissions, then share them with the people who should access them. Counter state is shared live.",
  },
  {
    question: "Is Count Collab free?",
    answer:
      "Yes, Count Collab is free to use, including its account features. There is no fixed total limit on public counters, but creation and updates are rate-limited. Inactive public counters without an owner or team may be cleaned up.",
  },
  {
    question: "Do I need an account to use Count Collab?",
    answer:
      "Create and update public counters without an account. Sign in to create public read-only or private counters, manage counter settings and members, create dashboards, or create and join teams. Anyone can view a public read-only counter, but only signed-in members with counting access can update it. A valid private counter share link lets its holder view and count without signing in.",
  },
  {
    question: "How does real-time sync work?",
    answer:
      "Count Collab shares counter state live across connected devices. When someone makes an allowed update, other people viewing the counter see the shared state without refreshing.",
  },
  {
    question: "Can I make a counter private?",
    answer:
      "Yes, sign in to create or manage a private counter. Authorized members can access it according to their roles, and anyone with a valid private share link can view and change the count without signing in. Private does not mean team members only: forwarding that link grants the same viewing and counting access. Counters can count up, down, or both as configured.",
  },
  {
    question: "Who can use a private counter link?",
    answer:
      "Anyone holding a valid private counter share link can view and change the count without signing in, subject to the counter's direction and counting limits. The link does not grant permission to edit settings or manage members. Forwarding it gives the recipient the same viewing and counting access, so share it only with people you want to grant that access.",
  },
  {
    question: "What happens if I reset a private counter link?",
    answer:
      "Resetting the link invalidates the old link and removes the counter from the lists of people who saved it, ending access based on the old link or a save. Access granted separately through counter or team membership remains unchanged and still follows the member's role. People who manage the counter can reset the link under People with access.",
  },
  {
    question: "How much activity history can I see?",
    answer:
      'The counter page loads up to 20 of the most recent count changes with their timestamps. Usernames are shown when available; otherwise entries show "Someone". Changes made without signing in are not attributed to a named contributor. Older stored changes are not deleted just because they fall outside this view, but the current page does not offer full-history browsing.',
  },
  {
    question: "Can anonymous counters expire?",
    answer:
      "Yes. Public or public read-only counters with no owner and no team are eligible for cleanup after 30 days without a count change or settings update. Viewing a counter does not reset that timer. Account-owned, team-owned, and private counters are excluded from this inactivity cleanup rule; this is not a guarantee of permanent storage.",
  },
  {
    question: "What are dashboards?",
    answer:
      "Dashboards let you group multiple counters into a single organized view. Create a dashboard, add counters to it, and share the dashboard link so your team can monitor everything in one place.",
  },
  {
    question: "What are teams?",
    answer:
      "Teams let you share many counters and dashboards with the same group of people at once. Instead of inviting everyone to each counter individually, you create a team, add your members once, and every counter and dashboard owned by the team is automatically available to them. Teams require a free account.",
  },
  {
    question: "How do roles work in a team?",
    answer:
      "Team members have the same roles as counters — viewer, incrementer, editor, and admin — plus owner. A member's team role applies to every counter and dashboard the team owns: viewers can watch, incrementers can count, editors can create and edit team counters and dashboards, admins manage members, and owners have full control including deleting the team. Teams can have multiple owners.",
  },
  {
    question: "How do I add people to a team?",
    answer:
      "Team admins can invite people by their username, and the invitation shows up in their notifications. Alternatively, enable a join link and share it — anyone with an account who opens it joins with the role you picked (up to editor). You can reset the link at any time to stop it from working.",
  },
  {
    question: "Can I move my existing counters into a team?",
    answer:
      "Yes. You can move counters and dashboards you own into any team where you are an editor or higher, or create them directly in a team. When moving a dashboard, you can bring the counters on it along. Team counters start out private, and team pages are only visible to team members.",
  },
  {
    question: "Can multiple people update the same counter at once?",
    answer:
      "Yes, multiple people can contribute and accepted changes update the shared state live for connected viewers. Counting access, the counter's direction, and rate limits still apply. Live synchronization does not mean unlimited rapid taps: people on the same network may share a public counting limit, and a configured counter-wide cooldown can delay other participants.",
  },
  {
    question: "Is there a cooldown between counter updates?",
    answer:
      "By default, public and public read-only counters have platform cooldowns of 30 seconds for guests and 5 seconds for signed-in users. Administrators can change these defaults, and configured counter cooldowns may also apply. Private counters skip the public platform cooldown but still have a short counter-wide debounce and any configured counter cooldown. Other abuse-protection limits also apply. If an update is rejected, wait for the stated retry time before trying again.",
  },
];
