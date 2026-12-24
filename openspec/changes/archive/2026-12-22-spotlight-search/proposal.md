# Proposal

## Why

Finding a counter currently means navigating to a separate public browser or to the personal counters page, and those searches do not combine resources a user owns or has been invited to with the public catalog. A single Spotlight-style search would make counters and dashboards easier to find from anywhere in the app.

## What Changes

- Add an app-wide search overlay that opens from a bottom-right floating button and with Ctrl/Cmd+K.
- Search counters and dashboards together, showing owned and directly or team-shared items before other public items.
- Avoid duplicating accessible items in the public results group.
- Provide live suggestions as the user types.
- Allow signed-out users to search public counters and dashboards.

## Capabilities

### New Capabilities
- `search`: Search counters and dashboards available to the user, prioritizing owned and shared resources over other public resources.

### Modified Capabilities

## Impact

- The app-wide navigation/layout and a new search overlay component.
- Search endpoints and server-side queries for counters and dashboards, including access checks for owned, direct-member, and team-member resources.
- Existing public counter and dashboard browsing/search behavior.
