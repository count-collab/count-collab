# navigation Specification

## Purpose

Let people reach the main areas of Count Collab quickly on any screen size.

## Requirements

### Requirement: Bottom bar on small screens
On screens narrower than 768 pixels, the system SHALL show a fixed bottom bar on every app page, including counter pages. It SHALL show signed-in users Home, Browse, Create, Activity and Me, and signed-out visitors Home, Browse, Create, Activity and Sign in. Create SHALL stand out visually. The burger menu SHALL be removed.

#### Scenario: Signed-in user on a phone
- **WHEN** a signed-in user opens an app page on a phone
- **THEN** Home, Browse, Create, Activity and Me are visible without opening a menu

#### Scenario: Signed-out visitor opens a shared counter
- **WHEN** a signed-out visitor opens a counter on a phone
- **THEN** Home, Browse, Create, Activity and Sign in are visible

#### Scenario: Content is not covered
- **WHEN** a user scrolls to the end of a page
- **THEN** all content and actions are visible above the bar

#### Scenario: Phone with a home indicator
- **WHEN** the device reserves space at the bottom of the screen
- **THEN** the bar's items stay above that space

#### Scenario: Dialog is open
- **WHEN** a dialog or full-screen view is open
- **THEN** it covers the bar

### Requirement: Same structure on large screens
On screens of at least 768 pixels, the top bar SHALL offer Home, Browse and Create to everyone. It SHALL also offer Activity and a menu named after the user to signed-in users, and Sign in and the theme button to signed-out visitors. The user menu SHALL contain Profile, which opens Me, Settings, the theme button and Sign out.

#### Scenario: Open Me on desktop
- **WHEN** a signed-in user opens the user menu in the top bar and chooses Profile
- **THEN** Me opens and the menu closes

#### Scenario: Change the theme from the user menu
- **WHEN** a signed-in user chooses the theme button in the user menu
- **THEN** the theme changes and the menu stays open

### Requirement: Current area is marked
The navigation SHALL mark the current area visually and for assistive technology. Each bottom bar item SHALL have a visible name or an accessible name, and a touch area of at least 44 by 44 pixels.

#### Scenario: Browse is open
- **WHEN** a user is on Browse
- **THEN** Browse is marked as the current page

#### Scenario: Signed-out visitor opens Activity on a phone
- **WHEN** a signed-out visitor chooses Activity in the bottom bar
- **THEN** Activity is marked on the sign-in page, and Sign in is not

### Requirement: Create sheet
On small screens, Create SHALL open a sheet with Counter, Dashboard and Team, each with a short description.

#### Scenario: Create a dashboard
- **WHEN** a signed-in user chooses Dashboard
- **THEN** the create flow opens for a dashboard without asking for the type again

#### Scenario: Signed-out visitor chooses Team
- **WHEN** a signed-out visitor chooses Dashboard or Team
- **THEN** sign-in opens and leads to that create flow afterwards

### Requirement: Invitation badge
The Activity item SHALL show the number of pending invitations and update it when invitations change. It SHALL NOT include other activity.

#### Scenario: Pending invitations
- **WHEN** a user has two pending invitations
- **THEN** Activity shows 2 and announces it to assistive technology

#### Scenario: Many invitations
- **WHEN** a user has more than nine pending invitations
- **THEN** Activity shows "9+"

#### Scenario: No invitations
- **WHEN** a user has no pending invitations
- **THEN** Activity has no badge

### Requirement: Previous addresses keep working
The system SHALL permanently redirect `/counters` and `/dashboards` to Browse with the matching type, `/invitations` to Activity, and `/my` and `/my-counters` to Home. Search, sort and page values SHALL be kept.

#### Scenario: Old search link
- **WHEN** a visitor opens `/counters?q=coffee&sort=newest`
- **THEN** Browse opens with counters matching "coffee", newest first

### Requirement: Live updates do not interrupt navigation
The system SHALL finish a navigation the user started before refreshing data because of a live update.

#### Scenario: Someone counts while a page is opening
- **WHEN** a user chooses a link and a live update arrives before the next page has loaded
- **THEN** the next page still opens
