# Deployment

Pipeline: `CI` (lint, vet, tests, govulncheck, frontend) → `Build Zego Images` (GHCR, amd64+arm64) → `Deploy Zego` (SSH to the OCI VPS, pull the SHA-tagged image, health-check over loopback and HTTPS). `Sonar` fails a PR/main build when SonarCloud has open issues.

| | Host | Container → host port |
|---|---|---|
| Frontend | `zego.imyourz.com` | `yourz-itinerary-frontend` → `127.0.0.1:3004` |
| Backend | `api-zego.imyourz.com` | `yourz-itinerary-backend` → `127.0.0.1:8084` |

Host nginx terminates TLS and proxies to those ports (`deploy/nginx-zego.conf`).

## One-time server setup (OCI VPS, arm64)

1. **DNS** (Cloudflare): `A zego` and `A api-zego` → the VPS IP.
2. **Certificate**: `sudo certbot certonly --webroot -w /var/www/letsencrypt -d zego.imyourz.com -d api-zego.imyourz.com`.
3. **nginx**: install `deploy/nginx-zego.conf` as `/etc/nginx/sites-available/zego`, symlink to `sites-enabled`, `sudo nginx -t && sudo systemctl reload nginx`.
4. **Database and firewall**: create a role and database for this app on the host Postgres, add a `pg_hba.conf` rule (`hostssl`) for the compose subnet (`172.23.0.0/16`, pinned in `compose.yaml`; check it is unused with `docker network ls`), a Redis ACL user using DB 1, and UFW rules letting that subnet reach `172.17.0.1` on ports 5432 and 6379 (without them the backend hangs on startup).
5. **Runtime env**: create `/opt/apps/yourz-itinerary/.env` (mode 600, root). Start from `.env.example`, and set at least:
   - `APP_ENV=production`, `PORT=8080`, `DB_HOST=host.docker.internal`, `REDIS_HOST=host.docker.internal`, `RUN_MIGRATION=true`, fresh `JWT_KEY`, `OTP_SECRET`, `RESET_SECRET`
   - `RESET_URL_TEMPLATE=https://zego.imyourz.com/reset-password?token={token}`
   - `INVITATION_URL_TEMPLATE=https://zego.imyourz.com/invitations/accept?token={token}`. Set this before deploying trip invitations. Invitation email requires the existing SMTP settings. Create and resend return HTTP 503 if either the link template or SMTP is missing.
   - `INVITATION_MAX_PENDING` (pending invitations per trip) and `INVITATION_MAX_SENDS_PER_HOUR` (sends per inviter per rolling hour) are optional and default to 10 each. Recreate the backend after changing them.
   - `INVITATION_SUBJECT` is optional. The default is `You're invited to a trip on {appName}`, using `AUTH_EMAIL_APP_NAME` for the app name.
   - Frontend runtime values used by `compose.yaml`: `FRONTEND_API_URL=https://api-zego.imyourz.com/api`, `FRONTEND_GOOGLE_CLIENT_ID`, `FRONTEND_GOOGLE_MAPS_API_KEY`, `FRONTEND_GOOGLE_MAPS_MAP_ID`, `FRONTEND_UNSPLASH_ACCESS_KEY`
6. **GHCR pull**: the images are `ghcr.io/zazhedho/yourz-itinerary-{backend,frontend}`; make them public or run `docker login ghcr.io` as root on the VPS.

## GitHub setup

- Environment `Production`, with secrets `OCI_VPS_HOST`, `OCI_VPS_USER`, `OCI_VPS_SSH_KEY` (repo or organization level).
- SonarCloud: import the repository so the project key is `zazhedho_yourz-itinerary`.
- Branch protection on `main`: require `CI` and `Sonar`.

## Operating

As with password reset, frontend access logs capture the token from the emailed accept link's page URL, and the token is single-use, bound to the invited email, and valid for 24 hours.

Migration 000007 runs at backend startup when `RUN_MIGRATION=true`.

- Deploy: merge to `main` (or run `Deploy Zego` manually on `main`).
- Roll back: run the deploy workflow for an earlier commit, or on the VPS set the image tag in a compose override and `docker compose up -d`.
- Logs: `/var/log/apps/yourz-itinerary-backend`, `docker logs yourz-itinerary-frontend`.
