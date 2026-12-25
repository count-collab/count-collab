# resource-page Specification

## Purpose

Keep counter and dashboard pages easy to read and use on small screens, whatever their title, description or value.

## Requirements

### Requirement: Owner actions are in a menu
On every screen size, counter and dashboard pages SHALL offer Edit, moving and Delete in a menu behind a three-dot button, to those allowed to use them. Moving SHALL be labelled "Move to team" for a personal resource and "Move to…" for a team resource. On screens narrower than 640 pixels, the menu SHALL also hold Save, Leave and, on dashboards, Edit Layout. While a dashboard layout is being edited on such a screen, a primary "Done" button SHALL replace the Share button.

#### Scenario: Owner opens a counter or dashboard
- **WHEN** the owner opens their counter or dashboard on a large screen
- **THEN** Edit, moving and Delete are in the menu rather than separate buttons

### Requirement: Long text leaves room for the content
On screens narrower than 640 pixels, counter and dashboard pages SHALL show the title next to compact actions and the description below at full width. They SHALL shorten long titles to three lines and fade out long descriptions beneath a "Show more" button. "Show more" SHALL remove the fade and reveal the full text, the tags and the details, such as when the page was created and updated.

#### Scenario: Count without scrolling
- **WHEN** a counter with a long title and description opens on a 320 by 640 pixel screen
- **THEN** the count button is fully visible without scrolling

#### Scenario: Read everything
- **WHEN** a user chooses "Show more"
- **THEN** the fade disappears, and the full title, description, tags and details are shown without a separate scroll area

#### Scenario: Short description
- **WHEN** a description fits in three lines
- **THEN** it is shown without a fade, and "Show more" sits below it

#### Scenario: Inactivity warning
- **WHEN** a counter will soon be deleted because of inactivity
- **THEN** the warning is visible without choosing "Show more"

### Requirement: Large counts fit the screen
A counter page SHALL show every digit of its value on any screen from 320 pixels wide, making the number smaller only when it would not fit otherwise.

#### Scenario: Very large value
- **WHEN** a counter with the largest supported value opens on a 320 pixel wide screen
- **THEN** all its digits are visible
