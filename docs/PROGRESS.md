# LabCore completion progress

## Completed

- Added recoverable error states for patient report and print routes, and dashboard setup/error handling with its page-grant check.
- Implemented Supabase Auth password recovery, tenant-scoped low-stock alerts, and the dashboard stock count.
- Preserved the existing LabCore logo and made the login columns equal-width with four feature cards.
- Added authenticated patient and platform Help routes and completed the captured application routes for the seeded roles.
- Added local-only capture and resume support. Fake credentials remain in ignored `parity/accounts.local.json`.
- Verified the low-stock notification against one local synthetic reagent: badge count `1`, one alert, screenshot captured, and link navigation to `/lab/reagent-stock`.
- Kept migration files 001–017 unchanged. Migration 017 already exists; new schema work must start at 018.

## Validation

- `npm run lint`: passed.
- `npm run typecheck`: passed.
- Isolated Next.js 16 production build: passed.
- `npm run test:integration`: passed (2 SQL files, 15 pgTAP tests).

## Parity status

- Captured 408 prototype states and all 400 available application page states. The developer Demo route is intentionally omitted because it would rely on shared demo credentials; its eight prototype states remain unverified.
- `parity/report.md` and `parity/report.json` contain the screenshot comparison and feature inventory. The app still has substantial verified visual differences across dashboards, billing, samples, patient detail, reports, analytics, settings, and other modules; this is not full visual parity.
- The stock-alert interaction screenshot is `parity/output/app/lab-admin-stock-alert-menu.png`.

## Remaining

1. Finish refreshing the comparison and audit docs with final counts.
2. Rerun lint, typecheck, build, and integration tests after the final edits.
3. Review the intended Git changes, commit them, and push `main` only after validation. Never force-push.
