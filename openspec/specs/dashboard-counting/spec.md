# dashboard-counting Specification

## Purpose

Let people count directly on a dashboard, on any device, with the same controls as on Home.

## Requirements

### Requirement: Count directly on a dashboard
Dashboards SHALL always show a count button on every counter the viewer may change, without hovering or tapping first. Counters that go both ways SHALL show both − and +. Cooldowns and errors SHALL behave as on Home.

#### Scenario: Count on a phone
- **WHEN** a user opens a dashboard on a phone
- **THEN** the count buttons are visible, and pressing one changes the count without leaving the dashboard

#### Scenario: Counter goes both ways
- **WHEN** a counter can count up and down
- **THEN** its tile offers − and +

#### Scenario: Viewer may not count
- **WHEN** a viewer can see a counter but not change it
- **THEN** its tile has no count button

#### Scenario: Someone else counts
- **WHEN** another person changes a counter on an open dashboard
- **THEN** its new value appears without a reload

#### Scenario: Narrow tile
- **WHEN** a dashboard has narrow columns
- **THEN** the full value and the count buttons stay visible

### Requirement: Arranging a dashboard does not change counts
While the layout is being edited, tiles SHALL show the size and remove controls instead of the count buttons, and SHALL NOT open the counter.

#### Scenario: Edit the layout
- **WHEN** an editor starts editing the layout
- **THEN** the count buttons are hidden until editing is done
