# Proposal

## Why

Signed-in users have to look for their own counters in two places: below a large global total on Home, and in My Overview, where stats come first. Counting always requires opening a counter. The labels "owner", "shared", "team" and "followed" are also more than most people need to understand why something is in their list.

## What Changes

- Turn Home for signed-in users into their collection, with Counters, Dashboards and Teams tabs.
- Let users filter by All, Owned, Shared, Saved or a team across the whole collection.
- Add a count button to counters on Home.
- Use the same tile with always visible count buttons on dashboards, where they only appeared on hover.
- Show one label per item: "Owned", the team name, the owner's username, or "Saved".
- Rename Follow to Save in the interface.
- Show new users a create prompt and popular counters.
- Keep the current Home for signed-out visitors.
- Send the personal counters, dashboards and teams pages to the matching Home tab.

## Capabilities

### New Capabilities
- `home`: Find and use your counters, dashboards and teams, or discover public counters when signed out.
- `saved-resources`: Save counters and dashboards you don't own to find them again.
- `dashboard-counting`: Count directly on a dashboard with the same controls as on Home.

### Modified Capabilities

## Impact

- Home page and load, counter and dashboard cards, and the `/my/*` pages.
- Collection queries for counters and dashboards, including filtering and pagination.
- Interface text that mentions following. Database tables, API routes and analytics event names stay the same.
- The app navigation still links to My Overview until `app-navigation` replaces it.
