# Systemaura Demo 4 · Business Operations & Employee Management

Ironwood Components is a fictional Melbourne manufacturer. Explore its operations dashboard, employee directory, roster, tasks, checklists, stock ledger, suppliers, purchasing, reports and automation. The app opens in Manager View with an optional interactive guided tour. Employee View simulates restricted workflows for a selected fictional employee.

## Run locally

Requirements are Node.js 22 or newer and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The production server uses `npm run build` followed by `npm start`.

## Checks

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm audit --audit-level=high
```

The browser suite starts the production build on port 3101 and exercises UI workflows, responsive layouts, keyboard controls, reduced motion, operational network isolation and focused axe scans. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to use a system Chromium executable. Screenshots and measured verification results live in `docs/`.

## Architecture

- `app/` provides static Next.js route shells, noindex metadata and shared design tokens.
- `src/demo.tsx` holds one state instance across the production routes and initialises it on the browser after mount.
- `src/domain.ts` defines the records, derived values, validation and transactional commands. Each command applies to a copy and publishes that copy only when validation succeeds.
- `src/fixtures.ts` seeds deterministic record IDs and dates relative to the initial Melbourne clock.
- `src/operations.tsx` and `src/supply.tsx` implement operational workflows. `src/overview.tsx`, `src/reports.tsx` and `src/tour.tsx` present the derived management data and interactive tour.
- `src/integrations.ts` contains the optional theme manifest and privacy-conscious metrics interfaces.

## Data and business rules

The initial dataset contains exactly 16 employees, 4 departments, 24 tasks, 6 checklist templates, 12 checklist runs, 35 SKUs, 2 stock locations, 8 suppliers, 10 purchase requests and 60 ledger movements. Adjust fixture generation in `src/fixtures.ts` and run the domain tests to verify counts and references. Dates are displayed in Australian English and Melbourne time. Purchase prices are integer AUD cents. Stock quantities use whole multiples of the recorded SKU unit.

- Managers assign employees and roster shifts. Cancelled shifts retain their history. Overlaps, including overnight intervals, are rejected. Coverage divides assigned slots by all required slots. Each non-cancelled shift record represents one slot.
- Tasks can move between active statuses or to Done. Completing requires a note. Reopening moves to To do and requires a reason. An employee can change their own tasks and department-level assignments.
- Checklist runs snapshot template content when created. A template, department and date combination is unique. All mandatory items are needed for submission and submitted runs are locked.
- Stock changes append immutable entries to the ledger. A transfer records both locations in one entry. A low-stock alert opens below the threshold and resolves at or above it. Re-enabling the rule reconciles current balances.
- Purchases progress from Draft to Submitted, then Approved or Rejected. An approved request can generate a single purchase order. Each receipt ID is unique across all orders. Receipt validation precedes committing any order or stock changes. Every line must be fully received for an order to reach Received.
- Time-stamped audit history records successful operational events. Filtered CSVs include a fiction marker and protect spreadsheet text fields from formula interpretation. Printed purchase orders carry “DEMO — Not sent.”

The operational clock is fixed at page load for overdue and current-day calculations. The audit records actual action timestamps. Ambiguous Melbourne daylight-saving times use the earlier occurrence. A nonexistent local time is rejected.

## Refresh and reset

Refresh, a new tab or a new session creates fresh fictional data. Internal navigation retains the current tab's state. **Settings → Reset demo** asks for confirmation and restores the original dataset, Manager View, dashboard, automation settings and default personalisation. The app uses no operational database or persistent browser storage. Logo previews are loaded into memory from local PNG, JPEG or WebP files of up to 2 MB.

## Optional integrations

The fictional business defaults to Ironwood Components and its built-in logo. Changes saved in **Settings → Business profile** update the header, dashboard, reports and simulated purchase orders for the current tab. Refreshing or resetting restores the original name and logo.

Systemaura Solutions is credited as the software provider. To configure a verified provider theme source, set `NEXT_PUBLIC_BRAND_MANIFEST_URL` to an HTTPS endpoint that permits the demo origin via CORS and returns JSON of this form.

```json
{"version":1,"name":"Systemaura","accent":"#653866"}
```

The adapter accepts version 1, a short display name and a hex accent with at least 4.5:1 contrast against the light branded surfaces. Fetching is read-only with omitted credentials, a timeout and local fallbacks. This only affects shared branding. The demo retains its plum and mauve theme. The repository ships without a source URL.

External analytics are disabled. With approval, set `NEXT_PUBLIC_ENABLE_DEMO_METRICS=true` and implement a reviewed listener for the in-page `systemaura-demo-metric` event. Events cover visits, recognised module paths, tour starts and completions, workflow types and contact actions. The payload has an event type and a closed list of optional contexts. An analytics provider, transport, collection policy and privacy review must be supplied separately. Never attach operational data or user-entered content to the event.

The contact link uses the supplied Systemaura website. Other demos should only be linked after their actual public URLs are verified.

## Vercel

Import the GitHub repository as a Next.js project and select the authorised release branch and Node.js 22 or newer. Use `npm ci` and `npm run build`. No backend, database or runtime credentials are necessary. Add optional public variables only if approved and rebuild when they change. Run the smoke tests on the intended release build before sharing an authorised deployment URL. Noindex metadata applies throughout this demo.
