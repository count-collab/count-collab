# Design

## Context

See `proposal.md` for the motivation and `specs/search/spec.md` for the behavior contract. The app shell already owns the main navigation and global key handling. Public counter and dashboard browsing currently search separately, while personal pages load owned and shared resources using direct and team membership.

## Goals / Non-Goals

**Goals:**
- Keep search available while navigating the app.
- Query both resource types on the server and return only resources visible to the signed-in user.
- Present accessible counters and dashboards before other public results, without duplicates.

**Non-Goals:**
- Replace the existing counter and dashboard browse pages.
- Add search for teams, users, or activity.
- Change resource visibility or membership rules.

## Decisions

- **Place the search dialog in the app shell.** A bottom-right floating button and Ctrl/Cmd+K provide consistent access across app routes. The button is round at rest and expands on hover or keyboard focus to reveal the search label and shortcut. It hides while the dialog is open. Handle the shortcut only when focus is not in an editable control; Escape closes the dialog and focus returns to its opener.
- **Search both resource types together.** Display your counters, your dashboards, public counters, and public dashboards in that order.
- **Fetch suggestions through a server-side search endpoint.** Debounce typing using the existing 250 ms browse-search pattern, query both resource types concurrently, and return a bounded set per type. Retain the previous results while the next query loads.
- **Include a resource-specific summary in each suggestion.** Return the counter's current value or an aggregate count of counters in the dashboard with each result. Respect existing dashboard and counter visibility rules; do not expose private counter details through the aggregate. Values reflect the search response; a live subscription while the dialog is open is not specified.
- **Apply access and priority in the database query.** For signed-in users, collect owned resources and resources accessible through direct or team membership, then include other public resources. Exclude accessible-public duplicates from the latter group and never return private resources without access. Preserve the existing public visibility rules, including read-only public counters.
- **Allow public search without signing in.** Show the launcher to everyone. Use the authenticated session ID when available; without one, omit membership joins and return public resources only.
- **Navigate suggestions to existing resource routes.** Reuse the current counter and dashboard destinations instead of adding a separate result-detail flow.

## Risks / Trade-offs

- [Access-control joins may accidentally expose private resources] -> Keep ownership, direct membership, team membership, and public visibility predicates on the server; cover each result class and inaccessible private resources in endpoint tests.
- [Substring search may become expensive as the public catalog grows] -> Bound suggestion counts and begin with the existing title/description matching approach; profile real query performance before adding database-specific search infrastructure.
- [The shortcut may conflict with browser or input behavior] -> Use the platform-appropriate modifier, ignore editable targets, and test keyboard open/close and focus restoration.

## Migration Plan

No schema migration is expected. Deploy the search endpoint and app-shell dialog together. If the feature needs to be rolled back, remove the dialog and endpoint; existing browse-page searches remain available.
