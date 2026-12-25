# saved-resources Specification

## Purpose

Let signed-in users keep counters and dashboards they don't own so they can find them again.

## Requirements

### Requirement: Saving replaces following in the interface
The system SHALL use "Save" for keeping a counter or dashboard in the user's collection, and SHALL NOT use "Follow" for this in the interface. Access rules for saving SHALL stay the same.

#### Scenario: Save a public counter
- **WHEN** a signed-in user without a role chooses Save on a public counter
- **THEN** the button shows "Saved" and the counter appears under Saved on Home

#### Scenario: Remove a save
- **WHEN** a user chooses Saved on a saved counter
- **THEN** it is removed from Saved

#### Scenario: Show how many people saved it
- **WHEN** three people saved a counter
- **THEN** its page shows a bookmark icon with "3", which screen readers announce as "Saved by 3 people"

#### Scenario: Existing follows
- **WHEN** a user followed a counter before this change
- **THEN** it appears under Saved
