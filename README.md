# Customers Page: Cypress Test Suite

UI and API tests for the Customers app, written in Cypress and TypeScript. This is my submission for the QA Engineer take-home; the original brief is in [ASSIGNMENT.md](ASSIGNMENT.md).

**Latest run: 58 passing, 0 failing, 14 skipped on purpose.** The skipped tests cover bugs I found in the app and the Customer Information modal, which isn't built yet.

## Where to look

- [tests/README.md](tests/README.md) covers how to run the tests, how they're set up, a walkthrough of every test case, and the full list of bugs.
- [tests/cypress/main/](tests/cypress/main/) has the specs: one API spec and four UI specs, plus the skipped spec for the pending modal.
- [tests/cypress/utils/](tests/cypress/utils/) holds the page object, selectors, API client and test data builder.

## See it run

Adding a customer (all fields, required fields only, and special characters):

![Add Customer tests running](docs/media/add-customer.gif)

Validation: an empty required field blocks the save, and a duplicate email is rejected. Notice the modal just stays open with no message. That's one of the bugs I found.

![Add Customer validation tests running](docs/media/add-customer-validation.gif)

Editing a customer:

![Edit Customer tests running](docs/media/edit-customer.gif)

Viewing and searching the table:

![View and search tests running](docs/media/view-and-search.gif)

Deleting a customer:

![Delete Customer tests running](docs/media/delete-customer.gif)

These are recordings of the real headless run, slowed down so you can follow along.

## Test report

[docs/report/index.html](docs/report/index.html) is the full HTML report from the run above. It lists every test by spec, with its result and duration. GitHub shows the file's source rather than the page, so click **Download raw file** and open it in a browser.

Each CI run also attaches a fresh copy of the report. Open the run from the **Actions** tab and download `cypress-html-report`.

## Bugs I found

The ones I'd fix first:

1. When a save fails (for example, the email is already taken), the user isn't told. The error only goes to the console.
2. `GET /api/customers/{id}` returns 404. The app serves it at `/api/customers/{id}/details` instead.
3. Email and zip code formats aren't checked, in the form or the API.
4. If the customer list fails to load, the page shows an empty table and no error.
5. The app doesn't compile on Linux: `Button.tsx` imports `./button.css`, but the file is `Button.css`. I found this when CI first ran.

All 10 are listed in [tests/README.md](tests/README.md#bugs-and-spec-differences), and most have a skipped `BUG:` test that will pass once the bug is fixed.

## Running it yourself

```bash
npm install && npm run dev        # starts the app (keep this running)
cd tests && npm install && npm test
```
