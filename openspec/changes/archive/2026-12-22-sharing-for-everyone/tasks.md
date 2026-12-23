# Tasks

## 1. Private Link Rule

- [x] 1.1 Add the full-or-limited link decision to `share-token.ts` and test it for owners, managers, every counter and dashboard role, team roles, savers, valid-key visitors, and viewers with a valid key.
- [x] 1.2 Use it in the counter and dashboard page loads; verify in load tests that view-only members never receive the key and everyone else gets a working link.

## 2. Share Sheet

- [x] 2.1 Build the share sheet with the access description, device share menu and Copy link; test supported, unsupported, cancelled and failed sharing.
- [x] 2.2 Send `counter_shared` and `dashboard_shared` after a successful share; verify that no title, URL or key is included.
- [x] 2.3 Add "People with access" for managers and remove the link section from the management overlay; mention resetting the link when removing a member from a private resource.
- [x] 2.4 Add "Reset link" with a confirmation to the management overlay for private resources; test success, failure, and that the new link is offered afterwards.

## 3. Counter and Dashboard Pages

- [x] 3.1 Show the Share button to everyone on both pages, next to the actions menu on small screens.
- [x] 3.2 Move Leave from the sharing overlay to the page actions and keep its confirmation.

## 4. Create Flow and Wording

- [x] 4.1 Remove Continue from the option steps, keep Back, and update the create page tests.
- [x] 4.2 Use the new private description in the create flow and both settings overlays.

## 5. Small Screens

- [x] 5.1 Move both page headers into a shared component with "Show more" for tags, details and long text, and an always visible inactivity warning.
- [x] 5.2 Fit large counts to the screen; verify the layout end to end at 320 by 640 pixels.

## 6. Integration

- [x] 6.1 Add an end-to-end test where a guest creates and shares a counter, and one where a private link shared by an Incrementer opens for a signed-out person while a Viewer's link does not.
- [x] 6.2 Run `bun run test`, `bun run fix`, `bun run lint` and `bun svelte-check`.
