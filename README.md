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

## Docs

- [Specification](./SPECIFICATION.md)
- [Development Guidelines](./DEVELOPMENT.md)

## Analytics and privacy operations

PostHog runs in cookieless mode. Automatic click capture, campaign parameter
collection, and session replay are disabled. Events include controlled action properties and resource identifiers;
the browser removes URL queries, fragments, and counter/team name slugs before
capture. Historical PostHog data may still contain previously captured titles
and usernames. The server forwards the client IP to the PostHog EU ingestion
endpoint.

The current PostHog event retention is one year; expired events may be deleted
later. Person profiles are retained until deleted. Before processing production
user data, sign the PostHog DPA, confirm the legal basis and required
consent/objection mechanism with a qualified reviewer, verify retention and
transfer safeguards, and update the privacy notice accordingly.

Account deletion does not automatically delete PostHog data. For an authenticated
user's verified deletion request, obtain their internal user ID before deleting
the account when possible, and use it to locate their
PostHog person and request deletion of both the person and associated events in
PostHog. Check for other identifiable historical data, exports, and backups
according to the provider's deletion documentation. Cookieless browser events
may not be attributable to a particular person. Record and follow up on the
request without putting personal data into analytics. If the account was already
deleted, investigate whether the restricted platform `user_deleted` event can
identify the user ID; if identity cannot be verified or linked, escalate the
request rather than claiming deletion succeeded.
