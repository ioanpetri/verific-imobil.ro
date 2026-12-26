# Verific Imobil v5.4.0 — public, account-free release

Removed login, registration, account recovery, account API and database integration. All visitors use the existing local workspace. Reports, comparison history and checklist state remain in the browser; persistent storage is opt-in. Existing guest storage keys are preserved. Existing server-side account data is not migrated or deleted by this release.

## Deployment
Use a clean checkout or remove obsolete files when applying this ZIP to an existing repository (including app/api/account, app/api/auth, app/api/recovery, app/components/Account.jsx, account-client.js, account-db.js, auth-server.js, recovery.js, db and scripts/migrate.mjs). Run npm ci, npm test, npm run build. Set OPENAI_API_KEY and optional comparables variables as in .env.example. No database or authentication variables are required. Remove unused authentication variables from the deployment configuration after confirming rollback requirements. Do not delete the old database without a separate retention/export decision. Consider rate limiting the public analysis endpoint to control API costs.

## Validation
35 existing non-authentication tests passed, including original algorithm/API preservation checks. JSX syntax checked separately. Production build and browser end-to-end testing were not completed because dependencies could not be installed in this environment. No live deployment was performed. Historical documentation and the legacy nested export are retained for preservation; use the root project only.
