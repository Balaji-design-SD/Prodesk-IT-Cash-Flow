# Development Prompts Log (`PROMPTS.md`)

This document records the exact sequence of prompts and engineering milestones used during the development of **Cash-Flow – Salary & Expense Tracker** (Prodesk IT Week 2 Sprint 2).

---

## Prompt 1: Project Initialization & Requirements Analysis
> Build the complete Prodesk IT Week 2 Sprint 2 project: **Cash-Flow – Salary & Expense Tracker** in a separate project folder (`Prodesk-IT-Cash-Flow`) using HTML5, CSS3, Vanilla JavaScript, Chart.js (CDN), jsPDF (CDN), Frankfurter API, and Browser LocalStorage, following a TDD workflow with Vitest and full browser QA verification.

**Actions Taken:**
- Inspected Phase 1 (Base MVP), Phase 2 (LocalStorage, Delete, Chart.js), Phase 3 (jsPDF, Frankfurter API INR→USD, <10% Threshold Alert), and TDD/QA requirements.
- Initialized `package.json`, `vitest.config.mjs` (jsdom), and `eslint.config.mjs`.

---

## Prompt 2: TDD Test Suite First (`tests/cashflow.test.js`)
> Write the Vitest test suite first before implementing the application logic: test salary & expense calculations, expense addition/deletion, empty & negative input validation, LocalStorage JSON.stringify/JSON.parse persistence, <10% threshold alerts, and Frankfurter API currency conversion success/failure handling.

**Actions Taken:**
- Created `tests/cashflow.test.js` with 18 unit tests across all 6 core requirement areas.
- Ran `npm test` to confirm the initial TDD Red phase.

---

## Prompt 3: Core Logic, UI & Application Controller Implementation
> Implement `js/cashflow-core.js`, `index.html`, `css/styles.css`, and `js/app.js` using pure HTML5, CSS3, and Vanilla JS (with Chart.js and jsPDF via CDN and Frankfurter API for INR→USD conversion).

**Actions Taken:**
- Implemented pure business logic in `js/cashflow-core.js` (compatible with both browser globals and Vitest).
- Built semantic, keyboard-accessible HTML5 dashboard in `index.html` and responsive CSS3 in `css/styles.css`.
- Implemented DOM bindings, Chart.js `update()`/`destroy()` lifecycle, jsPDF report generation, and Frankfurter API fetch with timeout/fallback in `js/app.js`.
- Verified `npm test` (18/18 passed) and `npm run lint` (0 errors, 0 warnings).

---

## Prompt 4: Browser QA & Responsive Layout Fixes
> Run the application in a real browser, verify all interactive flows (validation, CRUD, LocalStorage reload, Chart.js, threshold alert, currency toggle, PDF export, responsive viewports), and fix any issues found.

**Actions Taken:**
- Initial browser QA identified a `/favicon.ico` 404 console error, horizontal overflow on `390x844` mobile due to Chart.js canvas/grid `min-width`, and `#currency-status` not resetting when clicking `INR (₹)` after a failed `USD ($)` fetch.
- Added an inline SVG favicon in `index.html`, `min-width: 0` + canvas `max-width: 100%` in `css/styles.css`, and status reset in `js/app.js`.
- Re-verified in browser: zero console errors on load, zero overflow on Mobile (`390x844`), Tablet (`768x1024`), and Desktop (`1280x800`), PDF download verified, LocalStorage persistence verified, and graceful error handling verified.

---

## Prompt 5: Final Documentation & Deliverables Check
> Finalize `README.md`, `PROMPTS.md`, and verify the final folder structure, test results, and QA checklist.
