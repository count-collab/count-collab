# home Specification

## Purpose

Give signed-in users quick access to everything they count with, and give signed-out visitors a view of what is happening on Count Collab.

## Requirements

### Requirement: Signed-out Home shows public activity
The system SHALL keep showing signed-out visitors the global total and the popular, newest and recently updated public counters.

#### Scenario: Visitor opens Home
- **WHEN** a signed-out visitor opens Home
- **THEN** the global total and the public counter lists are shown

### Requirement: Signed-in Home is the user's collection
The system SHALL show signed-in users their collection in Counters, Dashboards and Teams tabs. Counters and dashboards SHALL include those they own, can access directly or through a team, or have saved. Each SHALL appear once, with the most recently updated first.

#### Scenario: Open Home
- **WHEN** a signed-in user opens Home
- **THEN** the Counters tab shows their counters, most recently updated first

#### Scenario: Several reasons for access
- **WHEN** a counter is both saved by the user and available through their team
- **THEN** it appears once

#### Scenario: Return to a tab
- **WHEN** a user reloads or navigates back to a selected tab, filter and page
- **THEN** the same view is shown

### Requirement: Filters cover the whole collection
The system SHALL offer All, Owned, Saved and one filter per team on the Counters and Dashboards tabs. It SHALL offer Shared only when someone directly invited the user to at least one resource of that type. Filters SHALL apply to the whole collection, including items on other pages.

#### Scenario: Filter by team
- **WHEN** a user selects a team
- **THEN** all counters of that team can be reached, and no others are shown

#### Scenario: Nothing was shared directly
- **WHEN** nobody directly invited the user to a counter
- **THEN** the Counters tab does not offer Shared

### Requirement: Each item shows one label
Each counter and dashboard on signed-in Home SHALL show one label, using the first that applies: "Owned", the team name, or the owner's username. Saved resources SHALL be labelled the same way as shared ones. A resource without an owner to name SHALL show "Shared" or, if only saved, "Saved". Private items SHALL also show a lock. Descriptions SHALL NOT be shown.

#### Scenario: Direct invitation
- **WHEN** anna invited the user to her counter
- **THEN** its label is "@anna"

#### Scenario: Team counter created by the user
- **WHEN** a counter created by the user belongs to a team
- **THEN** its label is the team name

### Requirement: Count from Home
The system SHALL show count buttons on each counter on signed-in Home that the user is allowed to change: + for counters that count up, − for counters that count down, and both for counters that go both ways. − SHALL be red to set it apart from the blue +. Using a button SHALL NOT open the counter.

#### Scenario: Count up
- **WHEN** a user presses the button on a counter that can count up
- **THEN** its value increases by one and the user stays on Home

#### Scenario: Count-down counter
- **WHEN** a counter only counts down
- **THEN** its button subtracts one

#### Scenario: Counter goes both ways
- **WHEN** a counter can count up and down
- **THEN** a red − and a blue + are shown

#### Scenario: User may not count
- **WHEN** a user can view a counter but not change it
- **THEN** no count button is shown

#### Scenario: Cooldown
- **WHEN** the server asks the user to wait
- **THEN** the button is disabled and shows the remaining time

#### Scenario: Counting fails
- **WHEN** the server rejects the change or cannot be reached
- **THEN** the previous value stays and the reason is shown

### Requirement: Empty states help users start
The system SHALL show users with an empty collection a prompt to create a counter and a list of popular public counters. The Teams tab SHALL explain what teams are for and offer to create one when the user has none.

#### Scenario: New user
- **WHEN** a user without counters, dashboards or teams opens Home
- **THEN** a create prompt and popular counters are shown

#### Scenario: No teams
- **WHEN** a user without teams opens the Teams tab
- **THEN** it explains the benefit of teams and offers to create one

### Requirement: Previous personal pages lead to Home
The system SHALL redirect the personal counters, dashboards and teams pages to the matching Home tab, and SHALL open Home after sign-in unless another destination was requested.

#### Scenario: Old bookmark
- **WHEN** a signed-in user opens `/my/dashboards`
- **THEN** the Dashboards tab of Home opens

#### Scenario: Sign in
- **WHEN** a user signs in without a requested destination
- **THEN** Home opens
