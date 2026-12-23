# Tasks

## 1. Moving on the Server

- [x] 1.1 Let the existing transfer functions run inside a given transaction without changing their results.
- [x] 1.2 Add `POST /api/teams/[id]/resources`; test permissions, the item limit, mixed types, dashboard counters, full rollback, event logging and room revocation.
- [x] 1.3 Only return the move option to personal owners and acting team owners in both page loads; add tests for team admins and the global team permission.

## 2. Team Page

- [x] 2.1 Show "Move existing" next to the "New" buttons, and keep all tabs visible on phones.
- [x] 2.2 Build the selection dialog with search, multi-select, dashboard counters, confirmation, errors and an empty state.
- [x] 2.3 Use the shared counting tile on the team page, with permissions from team and direct roles.
- [x] 2.4 Use the shared page header with an actions menu and "Show more" on phones.

## 3. Counter and Dashboard Pages

- [x] 3.1 Move the option from both settings overlays to the page actions and offer team creation when no team is suitable.
- [x] 3.2 Update the confirmations for moving in and out, including the direct warning for people who can't move it back.

## 4. Discovery

- [x] 4.1 Add the team hint to member management of personal resources and a Teams link to the footer.

## 5. Integration

- [x] 5.1 Add end-to-end tests for moving several counters from the team page, moving one from its own page, and hiding the option from a team Admin.
- [x] 5.2 Run `bun run test`, `bun run fix`, `bun run lint` and `bun svelte-check`.
