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
