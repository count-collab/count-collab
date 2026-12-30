# Conventions

Rules that aren't obvious from the code. Don't add file listings, schemas, or route overviews here, because they go stale. If this file and `openspec/specs/` disagree, the spec is right.

## Access control and private data

- Take the user from `event.locals.auth()`. Never trust user IDs, roles, or permissions sent by the client.
- Check both sign-in and authorization on the server. Hiding something in the UI is not protection. Use the helpers in `authorize.ts`, `dashboard-authorize.ts`, and `team-authorize.ts` in `src/lib/server/` instead of writing your own checks.
- When a counter or dashboard has a `teamId`, the team owns it. `ownerId` then only records who created it and grants no rights. Personal ownership means `ownerId` is the user **and** `teamId` is null.
- A person's role on a resource is the higher of their direct role and their mapped team role (`src/lib/roles.ts`).
- Share tokens give access to private resources. Leave them out of data sent to the browser (`src/lib/server/public-columns.ts`) unless that person may share the full link, and never log them or send them to analytics.
- Pass login redirect targets through `safeRedirectPath()`.

## Server

- Validate request bodies and parameters with Zod before using them.
- Return generic error messages. Log the details with `src/lib/server/logger.ts`, without tokens or secrets.
- Put queries in `src/lib/server/` instead of route files, and use raw SQL only when Drizzle can't express the query.
- Never use `{@html}` with user content.

## Database migrations

Deployments run migrations before the new version starts, and roll back to the previous version if its health check fails. **Every migration must therefore work with both the old and the new version of the app.**

- Safe in one deployment: new tables, nullable columns, columns with a default, and indexes.
- Needs two deployments: dropping or renaming a table or column, changing a type, adding `NOT NULL` to an existing column, or removing a default. First add the new structure and write to both. Remove the old one in a later deployment, once nothing uses it.
- After changing `src/lib/db/schema.ts`, run `bun run db:generate` and review the generated SQL. Commit it with the schema. `db:push` creates no migration, so the change would never reach production.
- Use `withTimezone: true` for new timestamps, and choose `onDelete` deliberately for foreign keys.
- Tables used by Auth.js must stay compatible with `@auth/drizzle-adapter`.

## Realtime

- Send events only to the rooms in `src/lib/utils/socket-rooms.ts`. A global `io.emit` would leak private data.
- Development starts Socket.IO from `vite.config.ts` and production from `server.js`. Changes must work in both.
- Clients can miss events while disconnected, so they need to reload their state after reconnecting.

## UI

- Use Svelte 5 runes, not Svelte 4 syntax, and prefer `$derived` to `$effect`.
- Style with Tailwind utilities, and support dark mode and phones.
- Use semantic elements, and make everything usable by keyboard.
- Reuse the dialogs: `FullscreenOverlay` for tasks and settings, `Modal` for confirmations.

## Tests

- Unit tests sit next to the code as `<name>.test.ts`. Mock the database, sessions, sockets, and network.
- E2E tests live in `e2e/`. Sign in with `e2e/auth-helpers.ts`, never with a real OAuth provider. Each test creates and removes its own data.
- Find elements by role, label, or test ID. Wait for a condition instead of a fixed time.
- Never run E2E tests against the development database. `.github/agents/verifier.agent.md` has the command for a disposable one.
- Save screenshots in `screenshots/`, which Git ignores.
