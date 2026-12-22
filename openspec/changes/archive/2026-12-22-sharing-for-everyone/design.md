# Design

## Context

See `proposal.md` for the motivation. The page loads return `shareToken` only to users who can manage members, while the Share button is shown to every member. A valid key grants viewing and counting on a private counter, and viewing on a private dashboard. Private counters inside a dashboard stay hidden from people without access to them.

People can only save a private resource with a valid key, and saving keeps their access without the key in the URL.

## Goals / Non-Goals

**Goals:**
- Make sharing one tap away for everyone who can open a page.
- Never give a view-only member a key that lets them, or others, count.
- Keep member management available without crowding the quick share.

**Non-Goals:**
- Change roles, invitations, or how keys are generated and reset on the server.
- Open the share sheet automatically after creation.
- Change the order or number of create steps.

## Decisions

- **Decide on the server who gets the full link.** Add one pure function in `share-token.ts`, used by both page loads. For private resources the full link goes to:
  - owners and people who can manage members
  - counter members with the Incrementer role or higher, and dashboard members with the Editor role or higher, directly or through a team
  - anyone who opened the page with a valid key
  - people who saved the resource and have no member role

  Everyone else with access is view-only and gets the limited link. The load returns no key in that case, so it never reaches the browser.
- **Let a valid key win over a view-only role.** Someone who opened the full link already has it, so hiding it from them protects nothing.
- **Build the share sheet on `Modal`.** It is already a bottom sheet on small screens and a centred dialog on larger ones. The existing full-screen overlay keeps invitations, members and roles, but loses its link section. The sheet closes before the overlay opens, so two dialogs are never stacked.
- **Add "Reset link" to the management overlay.** Call the existing `share-token/regenerate` endpoints. Confirm first, because the old link stops working and everyone who saved the resource loses it. This matters more now that more roles receive the full link.
- **Offer the device share menu only where `navigator.share` exists.** Check after mount to avoid a server/client mismatch. Copy link is always available.
- **Send `counter_shared` and `dashboard_shared`.** This matches the existing event names. Properties are `method` (`share_menu` or `copy`), `visibility`, `role` and `link` (`full` or `limited`). Do not send the title, URL or key. Send the event only after the copy or share succeeds, so cancelled shares don't count.
- **Share one header between counter and dashboard pages.** `ResourceHeader` places the same elements with grid areas, so larger screens keep their layout. "Show more" is always offered on small screens, because it also holds the tags and details. The description is measured after loading and only fades when it is taller than three lines. The fade is a mask on the text, so it works on any background. Share is an icon on small screens to leave room for the title.
- **Calculate the size of the count from its digits.** This works during server rendering and keeps the current size for every number that already fits.
- **Remove Continue on every screen size.** Buttons already react to keyboard activation. Choosing a preselected option also moves on, so no step becomes a dead end.

## Risks / Trade-offs

- [Removed members may still have the full link] -> This already applies to admins and link visitors, and now to more roles. Admins can reset the link in the management overlay, which also mentions this when they remove a member from a private resource.
- [Desktop share menus vary by browser] -> Copy link stays visible next to the share menu button.
- [Existing tests press Continue] -> Update them to choose options instead.

## Migration Plan

No data migration. Existing private links keep working. Rolling back restores the previous button and overlay.
