# Noctra Security Review

## Scope and assessment

This is a code-driven review of authentication and sessions, authorization, mutation routes, chapter access, storage, database use, and deployment configuration. The confirmed findings below have corresponding fixes in the current workspace. This was not an external penetration test or a production-environment assessment.

## Confirmed findings and remediation

### High

1. **Ad-gated chapter page references were returned before authentication.** `GET /api/manga/[id]/chapters/[chapterId]` now returns an unlock response with no page references for unauthenticated readers. Access to page content remains server-checked.
2. **State-changing API requests lacked consistent same-origin enforcement.** Mutation handlers in [src/lib/server/auth.ts](src/lib/server/auth.ts) now validate the request origin; logout follows the same checks.
3. **Chapter unlock did not consistently require a valid active advertisement.** `POST /api/manga/[id]/chapters/[chapterId]/unlock` now validates the advertisement and the signed, timed challenge.

### Medium

4. **Password changes and account bans left existing sessions active.** Password updates in `/api/profile/me` and account bans in `/api/admin/users/[userId]/status` now revoke the user's active sessions.
5. **Concurrent logins could exceed the three-session limit.** Database session creation and eviction in [src/lib/server/sessions.ts](src/lib/server/sessions.ts) now run in a serializable transaction.
6. **Administrators could delete users.** `DELETE /api/admin/users/[userId]` is owner-only and owner records are protected.
7. **Stored advertisement and media URLs allowed unsafe schemes.** Validation in the ad, manga, and profile APIs now restricts these fields to relative paths or HTTP(S) URLs.

### Low

8. **Development Compose exposed MySQL and MinIO ports on the host.** Those services are now private to the network in [docker-compose.dev.yml](docker-compose.dev.yml).
9. **The CSRF flow lacked an independent origin check.** Same-origin validation in [src/lib/server/auth.ts](src/lib/server/auth.ts) supplements the existing CSRF token handling.

## Regression coverage and limits

`tests/security.test.ts` currently checks text sanitization, unlock-challenge rejection, and storage-key shape. The unlock test calls verification before the minimum-age window expires, so it does not independently prove successful challenge binding after that window. Other focused tests cover rate limiting, storage behavior, sanitization, and watermark output.

The automated suite does not directly exercise all sensitive API routes against MySQL with multiple roles. Do not interpret passing unit tests as proof of full authorization coverage or as a penetration-test result.

## Remaining risks and operational actions

- Replace all example credentials and set unique production secrets before deployment.
- Keep MySQL and MinIO private; use encrypted off-host backups and periodically test restoration.
- The production MinIO credentials are supplied through Compose; use unique credentials and restrict access to the private bucket.
- Docker Compose could not be validated in the prior verification environment because Docker was unavailable.
- Distributed rate limiting may be needed if the application is horizontally scaled.
- Personalized watermarking aids traceability but cannot prevent screenshots.
