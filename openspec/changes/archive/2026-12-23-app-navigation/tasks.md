# Tasks

## 1. Preparation

- [x] 1.1 Archive `spotlight-search` so its `search` spec exists before this change modifies it.

## 2. Browse

- [x] 2.1 Build `/browse` with All, Counters and Dashboards, shared search, sorting and pagination; test each type, search, empty results and public-only results.
- [x] 2.2 Redirect `/counters` and `/dashboards` with their search, sort and page; update links, canonical addresses and the sitemap.

## 3. Activity

- [x] 3.1 Add the grouped activity query; test grouping, guests, own changes, saved counters, team access, removed access and the 30-day limit, and check its query plan.
- [x] 3.2 Build `/activity` with invitations first, grouped changes and an empty state.
- [x] 3.3 Redirect `/invitations` and update the invitation hint, toast and tests.

## 4. Me and Settings

- [x] 4.1 Build `/me` with profile, stats, Settings, Admin and sign-out.
- [x] 4.2 Add the theme choice to Settings and keep account details and deletion.
- [x] 4.3 Remove My Overview and redirect `/my` and `/my-counters` to Home.

## 5. Navigation

- [x] 5.1 Define the shared destinations and build the bottom bar with active state, badge, safe area and content spacing.
- [x] 5.2 Build the create sheet, including sign-in for signed-out visitors.
- [x] 5.3 Update the desktop top bar and remove the burger menu and account dropdown.
- [x] 5.4 Move the search button to the top bar on small screens and keep the shortcut and focus behavior.

## 6. Integration

- [x] 6.1 Rewrite the navigation end-to-end tests for signed-in, signed-out and admin users at 320 by 640 and 1200 by 800 pixels, including the space around the count buttons.
- [x] 6.2 Update the homepage, spotlight search and team end-to-end tests that use the old addresses.
- [ ] 6.3 Check the bar on a real iPhone, in portrait and landscape.
- [x] 6.4 Run `bun run test`, `bun run test:e2e`, `bun run fix`, `bun run lint` and `bun svelte-check`.
