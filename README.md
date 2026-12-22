# Cash-Flow – Salary & Expense Tracker

Prodesk IT Week 2 Sprint 2 project built with **HTML5**, **CSS3**, **Vanilla JavaScript**, **Chart.js (CDN)**, **jsPDF (CDN)**, **Frankfurter API**, and **Browser LocalStorage**.

## Features

- **Phase 1 – Base MVP**
  - Set Total Salary and add Expenses (Name + Amount).
  - Real-time calculation of `Remaining Balance = Total Salary - Total Expenses`.
  - Strict validation rejecting empty, non-numeric, zero, and negative inputs with clear inline error messages and red field highlighting.
- **Phase 2 – Data Persistence & Visualization**
  - Automatic persistence in `localStorage` using `JSON.stringify()` and `JSON.parse()` on load.
  - Per-expense delete action updating the DOM, `localStorage`, and remaining balance immediately.
  - Dynamic **Chart.js** Pie Chart comparing **Remaining Balance vs Total Expenses**, updated via `update()` / `destroy()` without duplicate chart instances.
- **Phase 3 – Stretch Goals**
  - **PDF Export** via **jsPDF** (`Download Report` button exports salary, expenses, balance, alert status, and itemized breakdown to `cash-flow-report.pdf`).
  - **Currency Conversion (INR ↔ USD)** via the free **Frankfurter API** (`https://api.frankfurter.app/latest?from=INR&to=USD`) with timeout handling and graceful fallback on network/API errors.
  - **Critical Threshold Alert**: When remaining balance falls below 10% of total salary, the balance text turns red and a critical alert banner is displayed.

## Project Structure

```text
Prodesk-IT-Cash-Flow/
├── css/
│   └── styles.css          # Responsive CSS3 layout & accessible focus/error styles
├── js/
│   ├── cashflow-core.js    # Pure business logic, validation, storage, currency & threshold helpers
│   └── app.js              # DOM controller, Chart.js lifecycle, jsPDF & Frankfurter integration
├── tests/
│   └── cashflow.test.js    # Vitest + jsdom TDD unit test suite (18 tests)
├── eslint.config.mjs       # ESLint flat config
├── index.html              # Semantic HTML5 dashboard
├── package.json            # Dev scripts (test, lint)
├── PROMPTS.md              # Sequence of development prompts
├── README.md               # Project documentation
└── vitest.config.mjs       # Vitest jsdom configuration
```

## Running Locally

Because the app uses plain HTML5, CSS3, and Vanilla JS with CDN libraries, you can serve it with any static HTTP server:

```bash
python3 -m http.server 4173
```

Then open `http://localhost:4173` in your browser.

## Testing & Linting

Install devDependencies (Vitest, jsdom, ESLint) and run the suite:

```bash
npm install
npm test
npm run lint
```
