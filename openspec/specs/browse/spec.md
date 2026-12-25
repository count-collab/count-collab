# browse Specification

## Purpose

Help people discover public counters and dashboards in one place.

## Requirements

### Requirement: Browse public resources together
The system SHALL offer All, Counters and Dashboards in Browse, with one search field for all of them. It SHALL only show public resources.

#### Scenario: Open Browse
- **WHEN** a visitor opens Browse
- **THEN** All shows popular public counters and public dashboards in separate sections, each with a link to its full list

#### Scenario: Search everything
- **WHEN** a visitor searches under All
- **THEN** both sections only show matching resources

#### Scenario: Keep the search when switching
- **WHEN** a visitor switches from All to Dashboards during a search
- **THEN** the same search applies to dashboards

#### Scenario: Nothing matches
- **WHEN** no public resource matches the search
- **THEN** the page says so and offers to clear the search

### Requirement: Sort counters
The system SHALL offer Popular, Newest and Recently updated when Browse shows counters only.

#### Scenario: Sort by newest
- **WHEN** a visitor selects Counters and Newest
- **THEN** the newest public counters are shown first

#### Scenario: Switch type
- **WHEN** a visitor switches between All, Counters and Dashboards
- **THEN** the type filters and the content below the header do not move

### Requirement: Browse is for viewing
Browse SHALL NOT show count buttons in its lists.

#### Scenario: Public counter in the list
- **WHEN** a visitor sees a counter in Browse
- **THEN** choosing it opens its page, where it can be changed

### Requirement: Cards look the same as on Home
Counters and dashboards SHALL use the same card design and size as on Home. In place of Home's label, they SHALL show the description on one line. Dashboard cards in Browse SHALL also show how many people saved them, without changing the card size.

#### Scenario: Compare Home and Browse
- **WHEN** a user sees the same counter on Home and in Browse
- **THEN** both cards have the same design and size

#### Scenario: Saved dashboard
- **WHEN** a visitor sees a dashboard in Browse that three people saved
- **THEN** its card shows a bookmark icon with "3" below the title
