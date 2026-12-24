# Tasks

## 1. Resource Search Queries

- [x] 1.1 Implement and test counter suggestions that include the current value and search matching owned, direct-member, and team-member counters before other public counters; verify accessible public counters are not duplicated and inaccessible private counters are excluded.
- [x] 1.2 Implement and test dashboard suggestions with the same access ordering and privacy guarantees, including each dashboard's counter count; verify public dashboards appear after owned/shared dashboards without duplicates and private counter details are not exposed.

## 2. Search API

- [x] 2.1 Add a server-side search endpoint supporting both resource types and a query; verify session-scoped access, anonymous public search, input validation, and bounded results with endpoint tests.

## 3. Spotlight Interface

- [x] 3.1 Build the search dialog with combined counter and dashboard live suggestions; verify query updates, counter values, dashboard counter counts, loading and empty states, and selecting a result with component tests.
- [x] 3.2 Add the expandable floating search button and Ctrl/Cmd+K shortcut in the app shell; verify Escape handling, focus restoration, and that editable controls do not trigger the shortcut.

## 4. Integration

- [x] 4.1 Verify the full search flow for both resource types, including accessible-before-public ordering and navigation to existing counter and dashboard routes, with the available integration or end-to-end test suite.
