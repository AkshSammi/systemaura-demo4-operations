# Release verification

The application was checked in Codex Cloud with Node.js 24.22.3, Next.js 16.5.3, Playwright and headless Chromium 156.0.8078.79. The browser suite uses the production build and isolates each scenario in a fresh browser context.

## Commands and evidence

The final run passed lint, TypeScript and the production build. All 7 domain tests and all 7 browser tests passed. The measured mobile LCP was 808 ms and the dashboard interaction took 291 ms. Both met the specified targets.

| Check | Command | Coverage |
| --- | --- | --- |
| Lint | `npm run lint` | Next.js and TypeScript ESLint rules |
| Type checking | `npm run typecheck` | Application and test sources |
| Domain tests | `npm test` | Fixture integrity, role boundaries, task transitions, checklist snapshots, duplicate prevention, stock and PO arithmetic, overnight shifts, Melbourne dates and theme validation |
| Production build | `npm run build` | All nine application routes and static assets |
| Browser suite | `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e` | Task-to-checklist workflow, staged purchasing and transfers, roster conflicts, dashboard customisation, reset, tour navigation, report export, accessibility and performance |
| Dependency scan | `npm audit --audit-level=high` | npm reported zero vulnerabilities |
| Secret scan | Source pattern search | No common GitHub token, AWS access-key, private-key or live payment-key patterns found |

The BRK-100 acceptance path verifies 15 → 8 after issuing seven, 8 → 20 after receiving 12, and 20 → 28 after receiving the final eight. A 29-unit issue and a duplicate receipt are rejected. A five-unit transfer preserves combined stock. In the mobile purchasing scenario the browser made zero requests to other origins. The browser refresh tests confirmed that mutated state is replaced by the seed and the task workflow left local storage, session storage and cookies empty.

The responsive suite visited all nine routes at 360, 390, 768, 1024 and 1440 CSS pixels and checked viewport overflow. Axe scanned the dashboard at 390 and 1440 pixels. The browser suite also checked keyboard focus, reduced-motion styles and tour controls. These checks are scoped to Chromium and do not constitute formal accessibility certification.

The branding browser test verified that a personalised name and uploaded logo appeared in the header, dashboard, reports and a simulated purchase order. A refresh restored the Ironwood Components identity.

## Performance

See [the measured result](performance.json). A fresh Chromium context emulates a Pixel 7 with 4× CPU slowdown, 40 ms network latency, 1.6 Mbps download and 750 kbps upload. The test measures Largest Contentful Paint on the local production build and times the dashboard customisation interaction through two animation frames. This is laboratory evidence for one representative run.

## Screenshots

- [Desktop overview](screenshots/overview-1440.png)
- [Mobile overview](screenshots/overview-390.png)
- [Desktop Team & Shift Hub](screenshots/team-shift-hub-1440.png)
- [Mobile Team & Shift Hub](screenshots/team-shift-hub-390.png)

The dashboard and scheduling screens use the supplied Template C reference for the plum-and-mauve palette, raised cards, horizontal desktop dock and staff summary. The mobile roster adapts to a scrollable agenda and the dock provides a More menu.

## Integration scope

The demo was verified locally. Live theme synchronisation requires a verified manifest URL. Analytics provider transport and deployment require separate configuration and authorisation. No sibling demo deployment URLs were provided.
