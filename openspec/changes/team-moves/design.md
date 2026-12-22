# Design

## Context

See `proposal.md` for the motivation. `transfer.ts` already checks and logs single moves. Personal resources can be moved by their owner to a team where they are at least Editor. Only a team owner can move a resource out of its team. The page loads offer the option to team admins too, which leads to a rejected request.

Moving in keeps direct members, saves and the private link. Moving out creates a new private link and removes all saves.

## Goals / Non-Goals

**Goals:**
- Make moving possible from both the team and the resource.
- Make the change of ownership clear before it happens.
- Only offer moves that will succeed.

**Non-Goals:**
- Change who may move resources.
- Share a personal resource with a team while keeping ownership. This needs a new access model and its own proposal.
- Move several resources out of a team at once.

## Decisions

- **Use "Move", not "Add" or "Transfer", for existing resources.** Adding sounds like sharing, but ownership changes. The team page's button is "Add", and its menu offers "Create new" and "Move existing".
- **Move several resources in one transaction.** Add `POST /api/teams/[id]/resources` with up to 100 counter and dashboard IDs. Change the existing transfer functions to accept a transaction, so both paths share the same checks, locks and event log. If one item fails, none is moved.
- **Only list personally owned resources.** Those are the ones the user can always move. Load them when the dialog opens, with search and pagination, so the team page stays fast.
- **Offer to move a dashboard's counters too.** Otherwise team members may see gaps in the dashboard. Include the user's own counters by default, as in the existing transfer dialog, and list them before confirming.
- **Limit moving out to team owners in the page loads.** Use `getActingTeamRole`, as the transfer check does, so admins with the global team permission keep the option.
- **Revoke live connections after moving.** Emit the existing room revocation for every moved resource, because access changes.

## Risks / Trade-offs

- [One invalid item blocks the whole move] -> Name the item only if the user can see it, keep the selection and let them try again.
- [Users may move something in by mistake] -> The confirmation names the team, the effect on access and whether they can undo it themselves.
- [Large moves hold locks longer] -> Limit requests to 100 items and lock rows in a fixed order to avoid deadlocks.

## Migration Plan

No data migration. The existing transfer endpoints stay for single moves. Rolling back removes the new endpoint and restores the option in settings.
