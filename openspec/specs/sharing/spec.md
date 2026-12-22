# sharing Specification

## Purpose

Let everyone who can open a counter or dashboard share it easily, without giving view-only members a way around their role.

## Requirements

### Requirement: Everyone who can open a page can share it
The system SHALL show a Share button on every counter and dashboard page to everyone who can open it, without requiring sign-in. On small screens the button SHALL be visible without opening a menu.

#### Scenario: Guest shares a counter they created
- **WHEN** a signed-out person creates a public counter and lands on its page
- **THEN** a Share button is visible

#### Scenario: Visitor shares a public counter
- **WHEN** a person without a role opens a public counter or dashboard
- **THEN** a Share button is visible

### Requirement: Quick share sheet
The Share button SHALL open a sheet that says what people with the link can do and offers Copy link. The sheet SHALL also offer the device's share menu when the browser supports it.

#### Scenario: Share with the device menu
- **WHEN** the browser supports sharing and the user chooses Share
- **THEN** the device's share menu opens with the title and link

#### Scenario: Device sharing is not supported
- **WHEN** the browser does not support sharing
- **THEN** the sheet offers Copy link and does not show the device share option

#### Scenario: Copy the link
- **WHEN** the user chooses Copy link
- **THEN** the link is copied and the sheet confirms it

#### Scenario: Explain access
- **WHEN** the sheet opens for a private counter with the full link
- **THEN** it says that anyone with the link can view and count

### Requirement: Private links respect view-only access
For private counters and dashboards, the system SHALL provide the full link, including the access key, to everyone with access except view-only members. View-only members SHALL get a link without the access key, labelled as working only for people who already have access. The system SHALL NOT send the access key to a view-only member's browser unless they opened the page with a valid key.

#### Scenario: Member who can count shares a private counter
- **WHEN** a member with the Incrementer role or higher shares a private counter
- **THEN** the link opens the counter for a person without any role

#### Scenario: Link visitor shares a private counter
- **WHEN** a person without a role opens a private counter with a valid link and shares it
- **THEN** the shared link includes the same access

#### Scenario: Person who saved a private counter shares it
- **WHEN** a person without a role opens a private counter they saved and shares it
- **THEN** the link opens the counter for a person without any role

#### Scenario: View-only member shares a private counter
- **WHEN** a Viewer opens a private counter without a valid key and shares it
- **THEN** the link has no access key
- **AND** the sheet says it only works for people who already have access

#### Scenario: Dashboard editor and viewer
- **WHEN** members share a private dashboard
- **THEN** Editors and Admins get the full link and Viewers get the limited link

#### Scenario: View-only team member
- **WHEN** a person's only access to a private counter is the Viewer role in its team
- **THEN** they get the limited link

### Requirement: Admins manage people from the share sheet
The share sheet SHALL show "People with access" only to users who can manage members, and it SHALL open the existing management of invitations, members and roles.

#### Scenario: Admin manages people
- **WHEN** a user who can manage members chooses "People with access"
- **THEN** the management screen opens with invitations, members and roles

#### Scenario: Remove a member from a private counter
- **WHEN** an admin removes a member from a private counter
- **THEN** the screen says that they may still have the link and that resetting it ends that access

#### Scenario: Other users
- **WHEN** a user who cannot manage members opens the share sheet
- **THEN** "People with access" is not shown

### Requirement: Admins can reset a private link
The system SHALL let users who can manage members reset the link of a private counter or dashboard. Before resetting, it SHALL say that the old link stops working and that people who saved the resource lose it. Members SHALL keep their access.

#### Scenario: Reset the link
- **WHEN** an admin confirms resetting a private link
- **THEN** the old link no longer opens the resource and the share sheet offers the new one

#### Scenario: Public resource
- **WHEN** a counter or dashboard is public
- **THEN** resetting the link is not offered

### Requirement: Leaving is a page action
Direct members who cannot manage members SHALL be able to leave a counter or dashboard from its actions, after confirming.

#### Scenario: Member leaves a counter
- **WHEN** a direct member chooses Leave in the counter's actions and confirms
- **THEN** their direct membership is removed

#### Scenario: Access through a team
- **WHEN** a person's only access comes from a team
- **THEN** Leave is not offered

### Requirement: Sharing is measured without exposing links
The system SHALL record an analytics event when a share succeeds, with the resource type, method, visibility, link type and the person's role. The event SHALL NOT include the title, link or access key.

#### Scenario: Link copied
- **WHEN** a user copies a counter link
- **THEN** one counter sharing event is recorded with the copy method

#### Scenario: Share cancelled
- **WHEN** a user closes the device's share menu without sharing
- **THEN** no sharing event is recorded and no error is shown
