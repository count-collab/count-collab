# activity Specification

## Purpose

Show users what needs their attention and what other people did on their counters.

## Requirements

### Requirement: Invitations come first
Activity SHALL show pending invitations above other activity and let users accept or decline them. It SHALL require sign-in and return users to Activity afterwards.

#### Scenario: Accept an invitation
- **WHEN** a user accepts an invitation
- **THEN** it leaves the list, the badge updates and the resource or team is available on Home

#### Scenario: Invitation is no longer valid
- **WHEN** a user accepts an invitation whose sender may no longer invite people
- **THEN** it leaves the list and a message says that it is no longer valid

#### Scenario: Signed-out visitor
- **WHEN** a signed-out visitor opens Activity
- **THEN** sign-in opens, says that signing in shows activity on their counters and leads back to Activity

### Requirement: Show changes by other people
Activity SHALL show changes from the last 30 days that other people made on counters the user owns or can access directly or through a team, latest first. It SHALL NOT show the user's own changes or changes on counters they only saved.

#### Scenario: Someone counts on the user's counter
- **WHEN** Anna counts on a counter the user owns
- **THEN** Activity shows it with a link to the counter

#### Scenario: Guest counts on the user's counter
- **WHEN** a signed-out person counts on a public counter the user owns
- **THEN** Activity shows it as a change by a guest

#### Scenario: Saved counter
- **WHEN** another person counts on a counter the user only saved
- **THEN** Activity does not show it

#### Scenario: Access was removed
- **WHEN** a user no longer has access to a counter
- **THEN** its changes are not shown

### Requirement: Group repeated changes
Activity SHALL combine changes by the same person on the same counter on the same day into one entry with the number of changes. Changes by guests on one counter SHALL form one entry per day.

#### Scenario: Several changes
- **WHEN** Anna counts 12 times on the same counter in one day
- **THEN** one entry says that Anna counted 12 times

### Requirement: Explain an empty page
Activity SHALL explain what will appear when there are no invitations or changes.

#### Scenario: No activity
- **WHEN** a user has no invitations and no recent changes by others
- **THEN** the page explains that invitations and updates from others appear there
