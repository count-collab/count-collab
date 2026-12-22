# Design

## Context

See `proposal.md` for the motivation. Home and the personal pages load owned, shared and saved resources with separate queries and combine them in the browser. The team filter only covers items that were already loaded, so it can miss results on other pages. Counter cards are links and don't know whether the user may count.

## Goals / Non-Goals

**Goals:**
- Give signed-in users one place for everything they own, share or saved.
- Make filters and pagination cover the whole collection.
- Keep list items simple enough for a phone.

**Non-Goals:**
- Change the counting rules or cooldowns, or how counting works on the counter page.
- Add count buttons to public lists or search.
- Change the signed-out Home or the public marketing pages.
- Move stats and activity. My Overview keeps them until `app-navigation`.

## Decisions

- **Load the collection with one query per type.** Join direct membership, team membership and saves, and return each item once with its label and whether the user may count. Filter, sort by last update and paginate in the database. Never select the share token.
- **Pick one label by a fixed order.** Owned, then team name, then the owner's username for direct invitations, then Saved. This keeps the label stable when several reasons apply. Fall back to "Shared" if there is no owner username.
- **Match the server's counting rules in the query.** Public counters can be counted by anyone. Read-only counters need ownership or the Incrementer role. Private counters need ownership, the Incrementer role, or a save without a member role. Check the global edit permission once per request. The API still makes the final decision.
- **Keep the tab, filter and page in the URL.** Use `/home?tab=dashboards&filter=saved&page=2`. The back button, reloads and redirects then work without extra state. Unknown values fall back to the defaults, and changing the tab or filter resets the page.
- **Make the count button a sibling of the link.** Nesting a button in a link is invalid and causes accidental navigation. Use a list item with a link area and a button of at least 44 by 44 pixels.
- **Show one action per counter on Home.** Counters that go both ways show +. Count-down-only counters show −. Counter pages and dashboards keep both buttons.
- **Share one tile between Home and dashboards.** `CounterTile` owns counting, cooldowns, errors and live values. It shows the new value at once, as dashboards already did, and restores the old one if the server rejects it. Dashboards no longer reload completely after every count. The layout reacts to the width of the tile, because dashboard columns can be narrow on wide screens.
- **Keep internal names for saves.** Renaming `follow` tables, routes and analytics events would add a migration and break comparisons with past data.

## Risks / Trade-offs

- [A wider query may be slow for large collections] -> Paginate in the database and check the query plan with a realistic data set before adding indexes.
- [The displayed permission can be outdated] -> The API rejects the action, and the item shows the reason.
- [Two overview pages exist for a while] -> Remove the resource lists from My Overview, so it only holds stats and activity.

## Migration Plan

No schema change. Use temporary redirects for `/my/counters`, `/my/dashboards` and `/my/teams` during rollout, then make them permanent once the new Home is stable. After sign-in, users go to Home unless another destination was requested.
