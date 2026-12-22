# Spec Delta

## MODIFIED Requirements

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
