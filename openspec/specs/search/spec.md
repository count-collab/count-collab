# search Specification

## Purpose

Help users quickly find counters and dashboards from anywhere in the app, while prioritizing resources they own or can access over the broader public catalog.

## Requirements

### Requirement: Search is available from a floating button and keyboard
The system SHALL provide an app-wide search interface that searches counters and dashboards together and displays live suggestions as the search query changes. On screens narrower than 768 pixels, it SHALL open from a button in the top bar. On larger screens, it SHALL open from the bottom-right floating button.

#### Scenario: Open search from the floating button
- **WHEN** a user on a large screen activates the bottom-right floating search button
- **THEN** the system opens the search interface

#### Scenario: Open search on a small screen
- **WHEN** a user on a small screen activates the search button in the top bar
- **THEN** the system opens the search interface

#### Scenario: Search button does not cover the bottom bar
- **WHEN** the bottom bar is shown
- **THEN** no floating search button is shown

#### Scenario: Search without signing in
- **WHEN** a signed-out user searches
- **THEN** the system returns only matching public counters and dashboards, excluding all private resources

#### Scenario: Open search with keyboard shortcut
- **WHEN** a user presses Ctrl+K on Windows/Linux or Cmd+K on macOS
- **THEN** the system opens the search interface

#### Scenario: Reveal the search shortcut
- **WHEN** a user hovers over or keyboard-focuses the round floating search button
- **THEN** the button expands to show the search label and platform-appropriate shortcut

### Requirement: Search results include matching live suggestions
The system SHALL update suggestions as a user enters or changes a query, matching resource titles and descriptions.

#### Scenario: Update suggestions while typing
- **WHEN** a user enters a query that matches available resources
- **THEN** the system displays matching suggestions without requiring a separate search submission

#### Scenario: Refresh suggestions
- **WHEN** a new query is loading
- **THEN** the system retains previous suggestions and displays a subtle loading indicator

### Requirement: Search suggestions show resource summaries
The system SHALL display the current value beside each counter suggestion and the number of counters in each dashboard suggestion.

#### Scenario: Counter suggestion
- **WHEN** a counter appears in the suggestions
- **THEN** its current value is shown alongside it

#### Scenario: Dashboard suggestion
- **WHEN** a dashboard appears in the suggestions
- **THEN** the number of counters it contains is shown alongside it

### Requirement: Search prioritizes resources the user can access
The system SHALL show matching counters and dashboards owned by the user or accessible through direct or team membership before other matching public resources, and SHALL NOT include inaccessible private resources. Counters precede dashboards within each access group.

#### Scenario: Show owned and shared resources before public resources
- **WHEN** matching owned, shared, and other public resources exist
- **THEN** the system displays owned and shared resources before other public resources

#### Scenario: Do not duplicate accessible public resources
- **WHEN** a resource is both accessible to the user and public
- **THEN** the system displays it in the owned-and-shared results and omits it from the other-public results

#### Scenario: Exclude inaccessible private resources
- **WHEN** a private resource matches the query but the user neither owns it nor has direct or team access to it
- **THEN** the system does not display that resource
