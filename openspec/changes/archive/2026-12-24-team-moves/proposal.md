# Proposal

## Why

Moving a counter or dashboard into a team is hidden in its settings, and the team page doesn't offer it at all. The confirmation doesn't mention that only a team owner can move it out again. Team admins see a transfer option that the server always rejects. Many users may also never notice that teams exist.

## What Changes

- Let team editors move several of their own counters or dashboards into a team from the team page.
- Move the transfer option from settings to the counter's or dashboard's actions.
- Explain before moving in who gets access and who can move it out again.
- Only show moving out of a team to people who can do it.
- Point to teams from member management and the footer.

## Capabilities

### New Capabilities
- `teams`: Move counters and dashboards into and out of teams, and discover teams.

### Modified Capabilities

## Impact

- Team, counter and dashboard pages, both settings overlays, member management and the footer.
- A new endpoint to move several resources into a team in one transaction, built on the existing transfer rules.
- Counter and dashboard page loads, which decide who sees the move option.
- Builds on the share sheet from `sharing-for-everyone` and the Teams tab from `home-collection`.
