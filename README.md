# MyHR Web Automation

JavaScript browser tests powered by Playwright Test.

## Setup

```powershell
npm install
npx playwright install chromium
```

My Profile test settings are read from `data/myhr-profile-test.json` (URL,
employee code, and password). This file is excluded by `.gitignore` because it
contains credentials. Update it for your test account before running the suite.

The My Profile tests are in `tests/Home/MyProfile.spec.js`. They check the
profile-ready time (maximum 3,000 ms), Basic Details employee information,
Profile Details selection, and Pay Slip month/year controls and selection.

Leave Request page tests are in `tests/Home/LeaveRequest.spec.js`. They cover
form visibility, dynamic leave-type selection, required-field validation,
shared date-picker selection, half-day controls, reason length, and the Clear
button. They also compare selected leave balances with the Leave Details table
and submit one leave request to verify the success notification and updated
balance. Run these tests only with a test account because the submit test
creates a leave request.

Page objects inherit the common `selectDateRange(fromLocator, toLocator,
fromDate, toDate)` method from `Pages/BasePage.js`. Dates can be `Date` objects
or `YYYY-MM-DD` strings, and the method rejects a start date later than the end
date.

## Commands

- `npm test` — run all tests using the configured browser settings
- `npm run test:home` — run Home page tests
- `npm run test:leave` — run Leave Request tests
- `npm run test:profile` — run My Profile tests
- `npm run test:headed` — run tests with a visible browser
- `npm run test:ui` — open Playwright's interactive test runner
- `npm run test:report` — open the latest HTML report

Add test files under `tests/`. Playwright's `page`, `expect`, and other fixtures
are available from `@playwright/test`.
