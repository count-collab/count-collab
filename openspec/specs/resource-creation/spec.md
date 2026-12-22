# resource-creation Specification

## Purpose

Help people create counters, dashboards and teams with clear choices and accurate descriptions of who gets access.

## Requirements

### Requirement: Choosing an option moves to the next step
The create flow SHALL move to the next step when a user chooses an option and SHALL NOT show a separate Continue button on option steps. Back SHALL remain available after the first step, and the final step SHALL keep its own submit button.

#### Scenario: Choose an option
- **WHEN** a user chooses an option on a create step
- **THEN** the next step opens

#### Scenario: Choose the preselected option
- **WHEN** a user chooses the option that is already selected
- **THEN** the next step opens

#### Scenario: Use a keyboard
- **WHEN** a keyboard user activates an option with Enter or Space
- **THEN** the next step opens

#### Scenario: Choose a team as owner
- **WHEN** a user chooses Team as the owner
- **THEN** their teams appear, and choosing one opens the next step

### Requirement: Private access is described consistently
The system SHALL describe private counters and dashboards as "Only people you invite or share the link with" in the create flow and in their settings.

#### Scenario: Create a private counter
- **WHEN** a signed-in user reaches the visibility step
- **THEN** the private option says "Only people you invite or share the link with"

#### Scenario: Change visibility in settings
- **WHEN** an editor opens the visibility settings of a counter or dashboard
- **THEN** the private option uses the same text
