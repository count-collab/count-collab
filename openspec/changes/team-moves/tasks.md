# Tasks

## 1. Moving on the Server

- [ ] 1.1 Let the existing transfer functions run inside a given transaction without changing their results.
- [ ] 1.2 Add `POST /api/teams/[id]/resources`; test permissions, the item limit, mixed types, dashboard counters, full rollback, event logging and room revocation.
- [ ] 1.3 Only return the move option to personal owners and acting team owners in both page loads; add tests for team admins and the global team permission.

## 2. Team Page

- [ ] 2.1 Replace the "New" buttons with "Add", offering "Create new" and "Move existing".
- [ ] 2.2 Build the selection dialog with search, multi-select, dashboard counters, confirmation, errors and an empty state.

## 3. Counter and Dashboard Pages

- [ ] 3.1 Move the option from both settings overlays to the page actions and offer team creation when no team is suitable.
- [ ] 3.2 Update the confirmations for moving in and out, including the direct warning for people who can't move it back.

## 4. Discovery

- [ ] 4.1 Add the team hint to member management of personal resources and a Teams link to the footer.

## 5. Integration

- [ ] 5.1 Add end-to-end tests for moving several counters from the team page, moving one from its own page, and hiding the option from a team Admin.
- [ ] 5.2 Run `bun run test`, `bun run fix`, `bun run lint` and `bun svelte-check`.
