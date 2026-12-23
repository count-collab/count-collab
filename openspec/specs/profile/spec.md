# profile Specification

## Purpose

Give users one place for their profile and stats, and a separate one for preferences and account management.

## Requirements

### Requirement: Me shows the profile
Me SHALL show the user's picture and username, a small set of stats, a gear icon that opens Settings, and sign-out. It SHALL show the admin link only to admins and SHALL require sign-in.

#### Scenario: Open Me
- **WHEN** a signed-in user opens Me
- **THEN** their profile, total counting actions and numbers of counters, dashboards and saved items are shown

#### Scenario: Open Settings
- **WHEN** a user chooses the gear icon
- **THEN** Settings opens

#### Scenario: Admin
- **WHEN** an admin opens Me
- **THEN** a link to the admin area is shown

### Requirement: Settings holds preferences and account management
Settings SHALL let users choose a light, dark or automatic theme, see their account details and delete their account. It SHALL keep its current address and the existing deletion safeguards.

#### Scenario: Change the theme
- **WHEN** a user selects Dark
- **THEN** the app becomes dark immediately and stays dark on the next visit

#### Scenario: Delete the account
- **WHEN** a user starts deleting their account
- **THEN** the existing warnings and username confirmation are required
