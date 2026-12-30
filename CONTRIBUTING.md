# Contributing

Thanks for helping improve LabCore. Please discuss substantial changes before starting implementation.

## Local setup

1. Use Node.js 20 or newer.
2. Run `npm ci`.
3. Copy `.env.example` to `.env.local` and configure only the values needed for your local setup.
4. Use a disposable local or test Supabase project and synthetic data. Do not use real patient information.

Keep credentials out of source, logs, screenshots, test fixtures, and pull requests. The Supabase service-role key belongs only in server-side environments and must never use a `NEXT_PUBLIC_` name.

## Changes and validation

- Keep changes focused and follow the existing patterns.
- Include or update focused tests for behavior changes.
- For database changes, add a versioned migration under `supabase/migrations/` and update related tests and documentation.
- Never apply migrations or seed data to a live customer database as part of development or review.
- Run the relevant checks before opening a pull request:

  ```sh
  npm run lint
  npm run typecheck
  npm test
  npm run build
  ```

In the pull request, summarize the change, testing performed, and any migration or configuration impact. Do not attach real credentials or patient records.
