# Customers Page Tests

Cypress + TypeScript tests for the Customers page, covering both the UI and the API.

## Running the tests

Start the app from the repo root:

```bash
npm install
npm run dev
```

Then, in another terminal:

```bash
cd tests
npm install
npm test           # run everything headless
npm run cy:open    # open the Cypress runner
```

There are a few narrower scripts too. `npm run test:ui` and `npm run test:api` run one half of the suite. `npm run test:smoke` runs only the tests tagged `@smoke`, which is the main happy path for each feature and finishes in a few seconds. `npm run typecheck` runs the TypeScript compiler over the test code.

When a test fails in a headless run, the terminal prints that test's full command log: every Cypress command, API request and response, and any browser console errors leading up to the failure. The same log is saved to `test-results/logs/failed-tests.txt`, next to the failure screenshots in `test-results/screenshots/`. This comes from `cypress-terminal-report`. Passing tests stay quiet.

Every run also writes an HTML report to `test-results/report/index.html`. It's a single file you can open in a browser, with every test grouped by spec, its result and duration, and screenshots of any failures. To record videos of a run as well, use `npx cypress run --config video=true`; they end up in `test-results/videos/`.

I also added a GitHub Actions workflow (`.github/workflows/cypress.yml`). It starts the app and runs the suite on every push and pull request. Each run posts a results table on its summary page and attaches the HTML report as a download. I haven't run it on GitHub yet.

## Layout

```
cypress/
  main/
    api/customers.api.cy.ts
    ui/addCustomer.cy.ts
    ui/editCustomer.cy.ts
    ui/deleteCustomer.cy.ts
    ui/viewAndSearchCustomers.cy.ts
    ui/customerInformationModal.cy.ts
  support/                 loaded by Cypress before every spec
    e2e.ts                 global setup and cleanup
    commands.ts            cy.seedCustomer / cy.deleteTestCustomers
  utils/                   helpers the specs import
    customer.ts            types and field lists
    customerBuilder.ts     builds test customers
    customersApi.ts        helpers for calling the API
    selectors.ts           all data-testid selectors
    pages/customersPage.ts page object for the Customers page
```

## How the tests are set up

The UI tests create whatever data they need through the API, then use the browser only for the thing they're testing. Clicking through the Add form just to get a customer into the table for a delete test would be slow, and if it broke, the delete test would fail for the wrong reason.

Test isolation took the most thought. The backend keeps customers in memory, and every test talks to the same server, so one test's leftovers can break the next. My fix: every customer the tests create gets an email ending in `@cypress.test`, and a global `beforeEach` deletes anything with that domain. The cleanup runs before each test instead of after, so a crashed run can't poison the next one. The two sample customers the app ships with are never touched. Emails are also unique per test, so the API's duplicate-email check never fires by accident.

There are no fixed waits. Tests wait on the actual network call through `cy.intercept`, and most of them check the request and response as well as the screen.

Selectors are all `data-testid` and live in one file. UI actions go through a page object, and custom commands are only for data setup.

Bugs I found are written as skipped tests named `BUG: …`. They're skipped because the app is wrong, not the tests. Each one checks the outcome the fix should produce rather than how it's built, so it passes whether the fix lands in the form or the API. I ran each one without `.skip` to make sure it fails for the right reason today.

The Customer Information modal doesn't exist yet. Its tests are written and skipped, using `data-testid` values I made up (see `selectors.customerInfo`).

## How each test works

### The shared flow

Before every test, UI or API, the hook in `support/e2e.ts` deletes any customer with an `@cypress.test` email. Each test starts against a clean server.

A UI test then goes like this:

1. Seed whatever customers it needs through the API with `cy.seedCustomer()`.
2. Open the page with `customersPage.visit()`. That sets up the network aliases and waits for the table to load.
3. Click and type through the page object.
4. Wait for the real request (e.g. `cy.wait('@updateCustomer')`) and check what was sent and what came back.
5. Check the page. A few tests also confirm the result through the API.

API tests are simpler: seed a customer if needed, call the endpoint through `customersApi`, then check the status and body. The ones that change data read it back afterwards to make sure the change stuck, or didn't, for rejected requests.

Tests tagged `@smoke` are marked (smoke) below. Skipped tests for known bugs are listed after each section.

### Add Customer (`addCustomer.cy.ts`)

Nothing gets seeded here, because creating the customer is what's being tested.

1. Opening the modal shows "Add Customer" with all 9 fields empty.
2. Filling in every field and saving sends a POST that returns 201. The modal closes and the new row shows every value. (smoke)
3. Leaving Address Line 2 and Notes blank still saves.
4. Names and notes with special characters (`José`, `O'Brien-Smith`, HTML) show up exactly as typed.
5. Leaving any required field empty blocks the submit, so no POST goes out. There's one test per field, 7 in total.
6. Using an email that's already taken returns 409. The modal stays open and there's still only one customer with that email.
7. Closing the modal without saving sends nothing, and the customer doesn't show up.

Skipped bugs: no error message when a save fails, and invalid emails are accepted.

### Edit Customer (`editCustomer.cy.ts`)

Each test seeds one customer first.

1. Clicking Edit opens "Edit Customer" with the current values filled in.
2. Changing the city sends a PUT to the right id that returns 200. Only the city changes in the row. (smoke)
3. Changing every field updates all 9 values in the row.
4. Clearing Last Name blocks the save, so no PUT goes out.
5. Using another customer's email returns 409, and the API still has the old email.
6. Closing without saving sends nothing and leaves the row unchanged.

### Delete Customer (`deleteCustomer.cy.ts`)

Each test seeds one customer first.

1. Clicking Delete shows "Confirm Delete", and nothing has been sent yet.
2. Clicking Yes sends a DELETE that returns 200. The row goes away, and the API returns 404 for that id. (smoke)
3. Clicking No closes the dialog and keeps the row.
4. Clicking outside the dialog does the same as No.

### View and search (`viewAndSearchCustomers.cy.ts`)

Each test seeds two customers: Alice in Denver and Bob in Austin.

1. The page title is right and the 10 columns are in order.
2. The table has the same number of rows as the API returns, and Alice and Bob show every field. (smoke)
3. Searching "Alice" shows Alice and hides Bob. (smoke)
4. Searching Bob's email leaves only Bob's row.
5. Searching "dEnV" finds Alice by her city, so partial and mixed-case searches both work.
6. Searching for nonsense shows no rows.
7. Clearing the search brings every row back.
8. When the customer list is stubbed as empty, the table renders with no rows.

Skipped bugs: no error when the list fails to load, and search matches the hidden id.

### Customer Information modal (`customerInformationModal.cy.ts`)

This feature isn't built yet, so the whole file is skipped. Once it exists, these tests check that:

1. Clicking a row opens a read-only modal with all the customer's details.
2. The modal has no editable fields until you click Edit.
3. Edit then Save updates the customer and closes the modal.
4. Remove Customer then Yes deletes the customer.
5. Remove Customer then No keeps them.
6. The close button closes the modal without changing anything.

### API (`customers.api.cy.ts`)

`POST /api/customers`

1. A valid customer returns 201, and the body matches what was sent, plus a numeric id. (smoke)
2. Leaving out the optional fields saves them as empty strings.
3. An id or extra fields sent by the client are ignored.
4. Each missing required field returns 400 with that field named in the error (7 tests).
5. Whitespace-only values and non-string values return 400.
6. A duplicate email returns 409.

`GET /api/customers`

1. Returns 200 and a list that includes a newly created customer. (smoke)
2. Every customer has exactly the 9 fields plus `id`.

`GET /api/customers/{id}`

1. Returns 200 and the right customer. (smoke)
2. An id that doesn't exist, or isn't a number, returns 404.

`PUT /api/customers/{id}`

1. Returns 200, and a follow-up GET shows the change was saved. (smoke)
2. A customer can keep their own email.
3. An id in the request body is ignored.
4. An unknown id returns 404.
5. A missing field returns 400, and the customer is left unchanged.
6. Another customer's email returns 409, and the customer is left unchanged.

`DELETE /api/customers/{id}`

1. Returns 200, and a GET afterwards returns 404. (smoke)
2. Deleting the same customer twice returns 404.
3. An unknown id returns 404.

Skipped bugs: invalid email and zip should return 400, `GET /api/customers/{id}` should work without `/details`, and DELETE should return the deleted customer.

## Bugs and spec differences

1. When a save fails, for example because the email is already taken, the user isn't told. The error goes to the console and the modal just sits there. This is the one I'd fix first.
2. `GET /api/customers/{id}` returns 404. The app actually serves it at `/api/customers/{id}/details`.
3. There's no format check on email or zip code, in the form or the API. `not-an-email` and `ABCDE` both save fine. The spec doesn't actually define rules for these fields, so treating this as a bug is my assumption and worth confirming with product.
4. If the customer list fails to load, you get an empty table and no error.
5. `DELETE` returns `{ message: 'Customer deleted' }`, but the spec says it returns the deleted customer.
6. Search matches the customer's id, which isn't shown anywhere. Typing "12" brings up customer 12 even when nothing visible in that row contains "12".
7. The modal is titled "Add Customer", while the spec calls it the "New Customer" modal. Small, but worth confirming with product.
8. The app's `package-lock.json` is out of sync with its `package.json`, so a clean `npm ci` fails. I found this when CI first ran. The workflow installs the app with `npm install` to work around it.
9. `src/Button.tsx` imports `./button.css`, but the file is `Button.css`. macOS ignores the case difference, so the app runs on a Mac, but on Linux (including GitHub's CI runners) it fails to compile and the page never loads. CI copies the file to the lowercase name as a workaround.
10. Minor: the Add form sends `id: 0` in the POST body, and saving or closing any modal reloads the whole page.

## If I had more time

The first thing I'd add is a test-only reset endpoint, so every run starts from a known state instead of relying on the email-domain cleanup. After that: accessibility checks with `cypress-axe`, schema validation on API responses, cross-browser and parallel runs in CI, and `eslint-plugin-cypress` with a proper test reporter.
