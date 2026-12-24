# teams Specification

## Purpose

Let people bring counters and dashboards into a team with a clear understanding of what changes.

## Requirements

### Requirement: Move existing resources from the team page
The team page SHALL let members with the Editor role or higher create a new counter or dashboard, or move existing ones they personally own into the team. They SHALL be able to search and select up to 100 items at once.

#### Scenario: Move several counters
- **WHEN** an Editor selects three of their counters and confirms
- **THEN** all three belong to the team and appear on its page

#### Scenario: One item cannot be moved
- **WHEN** one of the selected items can no longer be moved
- **THEN** none is moved and the reason is shown

#### Scenario: Member cannot add resources
- **WHEN** a Viewer or Incrementer opens the team page
- **THEN** no option to create or move resources is shown

#### Scenario: Nothing to move
- **WHEN** an Editor has no personal counters
- **THEN** the dialog says so and offers to create one in the team

### Requirement: Bring a dashboard's counters along
When moving dashboards into a team, the system SHALL list the user's own counters on them and include them by default. It SHALL explain that team members only see other private counters if they already have access.

#### Scenario: Keep a counter personal
- **WHEN** a user deselects one of their counters before moving a dashboard
- **THEN** the dashboard and the remaining selected counters move, and that counter stays personal

### Requirement: Move from a counter or dashboard
The system SHALL offer moving in the actions of a counter or dashboard instead of its settings. It SHALL be shown to the owner of a personal resource and to owners of the team that owns it.

#### Scenario: Owner moves a personal counter
- **WHEN** the owner chooses "Move to team" and one of their teams
- **THEN** the counter belongs to that team after they confirm

#### Scenario: Owner has no suitable team
- **WHEN** the owner is not at least Editor in any team
- **THEN** the dialog explains this and offers to create a team

#### Scenario: Team admin
- **WHEN** a team Admin who is not an owner opens a team counter
- **THEN** no option to move it is shown

### Requirement: Explain the effect before moving
Before moving a resource into a team, the system SHALL say that the team will own it, that all team members get access according to their role, and that only a team owner can move it out again. It SHALL say so directly when the user is not an owner of that team. Before moving a resource out, it SHALL say that the team loses access, the private link changes and saves are removed.

#### Scenario: Editor moves a counter in
- **WHEN** an Editor is about to move a counter into a team
- **THEN** the confirmation says that they won't be able to move it back themselves

#### Scenario: Team owner moves a counter out
- **WHEN** a team owner is about to move a private counter out of the team
- **THEN** the confirmation says that the current link stops working and people who saved it lose it

### Requirement: Teams are easy to discover
The system SHALL mention teams in member management of personal resources, with a way to move the resource to a team or create one. On screens of at least 768 pixels, the footer SHALL link to the public Teams page; smaller screens show only the legal and version footer.

#### Scenario: Owner manages people
- **WHEN** the owner of a personal counter opens "People with access"
- **THEN** a hint suggests using a team for groups that share several counters

#### Scenario: Visitor looks for teams
- **WHEN** a visitor opens the footer's Teams link on a large screen
- **THEN** the public Teams page opens

### Requirement: Count from the team page
The team page SHALL show the same count buttons as Home on every counter the user may change, considering both their team role and any direct role on the counter. Using it SHALL NOT open the counter.

#### Scenario: Member counts
- **WHEN** a member with the Incrementer role or higher presses the button on a team counter
- **THEN** its value changes and they stay on the team page

#### Scenario: Viewer
- **WHEN** a Viewer without a direct role opens the team page
- **THEN** private and read-only counters have no count button, and their values update live

### Requirement: Compact team header on small screens
On screens narrower than 640 pixels, the team page SHALL show its name next to an actions menu with Settings and Leave team, and SHALL handle long descriptions and details like counter and dashboard pages.

#### Scenario: Long description
- **WHEN** a team with a long description opens on a phone
- **THEN** the description fades out beneath "Show more", and the actions are in the menu
