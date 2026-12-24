# Tasks

## 1. Collection Queries

- [x] 1.1 Add a filtered, paginated counter collection query with label and counting permission; test each access reason, label order, duplicates, private saves, team filters and excluded share tokens.
- [x] 1.2 Add the matching dashboard query with the same tests, except counting.

## 2. Collection Items

- [x] 2.1 Build the counter item with a link area, one label, lock and count button; test both directions, missing permission, cooldown, errors, and that counting doesn't navigate.
- [x] 2.2 Build the dashboard item with the same layout and without a count button.

## 3. Home

- [x] 3.1 Load the selected tab, filter and page from the URL for signed-in users, and keep the current data for signed-out visitors.
- [x] 3.2 Build the tabs, filters, pagination and empty states, and move the signed-out page into its own component without changing it.
- [x] 3.3 Keep counter and dashboard values on Home updated in real time.

## 4. Previous Pages

- [x] 4.1 Redirect `/my/counters`, `/my/dashboards` and `/my/teams`; update links, sign-in, and the destinations after leaving or deleting a team.
- [x] 4.2 Reduce My Overview to stats and activity and remove its tabs.

## 5. Save Wording

- [x] 5.1 Replace follow wording in the app and on the features, how-it-works and FAQ pages; keep tables, routes and analytics events unchanged.

## 6. Dashboards

- [x] 6.1 Move counting into a tile shared by Home and dashboards, with both directions on dashboards and layouts for narrow tiles.
- [x] 6.2 Add end-to-end tests for counting on a phone, live updates and layout editing.

## 7. Integration

- [x] 7.1 Add end-to-end tests at phone and desktop sizes for counting from Home, filtering by team across pages, and the first visit of a new user.
- [x] 7.2 Run `bun run test`, `bun run fix`, `bun run lint` and `bun svelte-check`.
