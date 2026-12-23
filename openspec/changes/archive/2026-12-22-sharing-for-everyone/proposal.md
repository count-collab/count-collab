# Proposal

## Why

Sharing is the core of Count Collab, but only managers and members see a Share button. Guests don't get one even for a counter they just created. Members who aren't admins can copy a link to a private counter, but it lacks the access key and leads to "not found". The private option also says that only invited members have access, although anyone with the private link can view and count.

## What Changes

- Show a Share button on every counter and dashboard page, including to signed-out visitors.
- Open a small share sheet with the access level, the device's share menu and Copy link. Admins reach member management from it.
- Give the full private link to everyone except view-only members, who get a link labelled as working only for people who already have access.
- Let admins reset a private link. The server supports this and the FAQ describes it, but the app has no button for it.
- Move "Leave" out of the sharing screen into the counter's or dashboard's actions.
- Record a PostHog event when someone shares.
- Describe private access the same way everywhere.
- Remove the Continue button from the create steps, because choosing an option already moves on.
- On small screens, put tags, details and long text behind "Show more", and fit large counts to the screen.

## Capabilities

### New Capabilities
- `sharing`: Share counters and dashboards, decide who can pass on a private link, and reach member management.
- `resource-creation`: Choose options in the create flow and understand what private access means.
- `resource-page`: Keep counter and dashboard pages readable on small screens.

### Modified Capabilities

## Impact

- Counter and dashboard pages, their server loads, and the existing sharing overlay.
- Create page and the counter and dashboard settings overlays.
- Share-token rules: more roles receive the private access key.
- The existing endpoints for resetting private links get a button. No database or API changes.
