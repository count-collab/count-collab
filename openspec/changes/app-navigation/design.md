# Design

## Context

See `proposal.md` for the motivation. The app layout contains separate desktop, account and mobile menus. The search button floats in the bottom-right corner, where the new bar goes. Marketing pages use their own layout and are not affected. `app.html` does not set `viewport-fit=cover`, so safe-area spacing currently has no effect on iPhones.

## Goals / Non-Goals

**Goals:**
- Reach every main area with one tap on a phone.
- Use the same names and structure on all screen sizes.
- Keep existing links and bookmarks working.

**Non-Goals:**
- Redesign the admin or marketing pages.
- Mark activity as read, or count it in the badge.
- Update the activity list in real time.
- Mix counters and dashboards in one ranked list. Dashboards have no comparable popularity value.

## Decisions

- **Define the destinations once.** The bottom bar and top bar read the same list, so names, active states and the badge can't drift apart. The bottom bar shows below 768 pixels, the existing breakpoint.
- **Keep the bottom bar on every app page, including counters.** People who open a shared link can then find the rest of the app. Add matching space below the page content, and keep dialogs above the bar.
- **Respect the safe area.** Set `viewport-fit=cover` and include the bottom inset in the bar's height. Check the existing top bar and dialogs in landscape, because this setting affects the whole page.
- **Open a create sheet on small screens.** Its options link to `/create?type=…`, which already skips the first step. The button is a normal link to `/create`, so it still works before scripts load. Desktop keeps that link.
- **Show signed-out visitors four destinations.** Home, Browse, Create and Sign in. Activity and Me would only lead to a sign-in page. The theme button stays in the top bar for them, because they can't open Settings.
- **Link the desktop avatar to Me.** Settings, Admin and Sign out are on that page, so the dropdown is no longer needed.
- **Show two sections under All in Browse.** Load a few popular counters and dashboards, each with a link to its full list. Keep search, type, sort and page in the URL. Reuse the existing list queries and their visibility rules.
- **Group activity in the database.** Group counter history by counter, person and UTC day, limited to the last 30 days and the 30 latest groups. Exclude the user's own changes with `IS DISTINCT FROM`, because a plain `<>` would also drop guest changes, which have no user. All guests on a counter form one group.
- **Leave saved counters out of Activity.** They belong to other people, and busy public counters would hide relevant updates.
- **Keep `/settings`.** The terms page links to it for account deletion.

## Risks / Trade-offs

- [The bar may be pressed by accident while counting quickly] -> Keep clear space between the count buttons and the bar, and test at 320 by 640 pixels.
- [Activity may be slow for busy counters] -> The 30-day limit can use the existing index on counter and time. Check the query plan with realistic history first.
- [Search engines know the old addresses] -> Use permanent redirects that keep the search, sort and page, and list `/browse` in the sitemap.
- [The user's own recent changes are no longer listed] -> They were part of My Overview, but Activity focuses on other people. Each counter page still shows its full recent history.

## Migration Plan

Deploy the new pages, navigation and redirects together, so no menu item leads to a missing page. No data migration is needed. Permanent redirects may stay cached in browsers, so confirm the new addresses before release.
