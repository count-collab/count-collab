# Proposal

## Why

On phones, most of the app is hidden behind a burger menu. On all screens, the main links split public content by data type instead of by what people want to do. Personal pages are spread across an account menu, notifications, My Overview and a small settings page.

## What Changes

- Replace the burger menu with a bottom bar: Home, Browse, Create, Activity and Me.
- Use the same structure in the desktop top bar and remove the account dropdown.
- Combine the public counter and dashboard pages into Browse, with one search.
- Add Activity for invitations and what others did on the user's counters.
- Add Me for profile, stats and sign-out, with a gear icon that opens Settings.
- Move theme selection for signed-in users to Settings.
- Move search to the top bar on small screens.
- Redirect the previous page addresses.

## Capabilities

### New Capabilities
- `navigation`: Move between the main areas of the app on small and large screens.
- `browse`: Discover public counters and dashboards in one place.
- `activity`: See invitations and recent changes by other people.
- `profile`: See personal stats and manage the account and preferences.

### Modified Capabilities
- `search`: Open search from the top bar on small screens instead of a floating button.

## Impact

- App layout, search launcher, invitation hint and toast, footer, error pages and sitemap.
- New `/browse`, `/activity` and `/me` pages. `/counters`, `/dashboards`, `/invitations`, `/my` and `/my-counters` become redirects.
- A new grouped activity query on counter history. No schema change is expected.
- Depends on `home-collection`, which replaces the resource lists in My Overview.
- The `search` delta changes a requirement from `spotlight-search`, so archive that completed change first.
- Admin pages stay as they are.
