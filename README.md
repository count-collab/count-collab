# Count Collab

Count Collab is a lightweight, shareable counter app. Create a counter, send the link, and let anyone increment it in real time.

## Scope

- Create counters with title + description
- Public counters listed on the landing page and browser
- Private counters accessible via a shareable link
- No login for the MVP

## Getting Started

Install dependencies:

```bash
bun install
```

Run the dev server:

```bash
bun run dev
```

Type checking:

```bash
bun run check
```

Formatting:

```bash
bun run format
```

## Configuration

Create a `.env` file if you want to use the database layer locally:

```bash
DATABASE_URL=postgres://user:password@localhost:5432/count_collab
```

## Search

Open search using the floating button or press **Ctrl+K** (**Cmd+K**
on macOS). The button expands on hover or keyboard focus to show the shortcut.
Search returns both counters and dashboards, with owned and shared resources
before other public results. Counter suggestions show their current
value, and dashboard suggestions show their counter count. These summaries
reflect the search response, rather than live updates while the dialog is open.
Signed-out users can search public counters and dashboards; signed-in users also
see resources they own or can access through direct or team membership.

Use the arrow keys and Enter to open a result, or Escape to close search.
The shortcut does not activate while typing in another editable control.

## Docs

- [Specification](./SPECIFICATION.md)
- [Development Guidelines](./DEVELOPMENT.md)
