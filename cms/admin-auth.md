# Admin authentication foundation

This service is not mounted as a public login route. Migration 002 adds separate
account and session tables without changing the publication flow from migration
001. Apply schema migrations with a designated migration identity; the runtime
identity should not have DDL privileges.

- Passwords must be at least 12 characters and at most 256 UTF-8 bytes. The
  provisioning function uses Node's built-in scrypt with a fresh 128-bit salt
  (`N=131072,r=8,p=1`), and login uses a constant-time digest comparison.
- Session credentials are generated with 256 random bits. Only SHA-256 token
  digests are stored; returned session credentials must never enter logs.
  Lookups enforce site, expiration and current account status. Logout revokes
  the token, not other sessions.
- Before any HTTP mount: protect the route by an independent access gate and
  HTTPS; set a distributed login rate limit and cap concurrent scrypt
  operations; require secure HttpOnly same-site cookies, origin/CSRF controls
  on writes, bounded body sizes and uniform public failure responses. Configure
  a session purge or server-side job with an expired-session-only predicate.
  Password resets must revoke the account's existing sessions.
- Do not send credential values through chat, commit, health endpoint or
  deployment output. No default accounts or destructive migrations are shipped.

SQL test only on an isolated loopback database server:
`GS_TEST_SQL_DISPOSABLE=yes GS_TEST_SQL_PORT=<disposable-port> node --test cms/admin-auth.integration.test.mjs`.
It creates and removes an isolated, randomized schema. The database account
used by that test is not the production runtime account.


## Isolated console panel (not mounted in production)

The staging adapter accepts an explicit `consoleEditorial` service alongside
`auth`, a same-origin HTTPS origin and a generated CSRF key. Only this explicit
attachment exposes `/admin/consoles/` and its browser program. The production
entry still supplies none of these objects; there is no production flag that
publishes a login or writes to the catalog. Do not change that until the
independent access, throttling and session-lifecycle gates above are met.

The inner panel reuses database-backed sessions and roles: the editor creates,
edits and submits a draft; a different publishing identity reviews it, can
return it, or publishes or archives it. Saves include the observed revision.
The app does not store authentication or CSRF values in local storage.
The stage covers only base console facts; sources, media and release/sales
tables are not editable here.

Run the disposable database suite, including the real browser panel:

```sh
GS_TEST_SQL_DISPOSABLE=yes GS_TEST_SQL_PORT=<loopback-fixture-port>   node --test cms/console-panel.browser.mjs
```

The panel test creates two throwaway accounts, a random test schema and an
ephemeral loopback TLS certificate. It runs in Chromium, removes its schema
and certificate afterwards, and checks publication/archive and public
visibility without a restart. Never use a production database with this test.
