import type { Customer } from '../../utils/customer';
import { uniqueId } from '../../utils/customerBuilder';
import { CUSTOMERS_PATH, customersApi } from '../../utils/customersApi';
import { alias, customersPage } from '../../utils/pages/customersPage';
import { selectors } from '../../utils/selectors';

const COLUMN_HEADERS = [
  'First Name',
  'Last Name',
  'Email',
  'Address Line 1',
  'Address Line 2',
  'City',
  'State',
  'Zip Code',
  'Notes',
  'Actions',
];

describe('View and search customers', () => {
  let alice: Customer;
  let bob: Customer;

  beforeEach(() => {
    cy.seedCustomer({ firstName: 'Alice', lastName: 'Nguyen', city: 'Denver', state: 'CO' }).then(
      (c) => {
        alice = c;
      },
    );
    cy.seedCustomer({ firstName: 'Bob', lastName: 'Martinez', city: 'Austin', state: 'TX' }).then(
      (c) => {
        bob = c;
      },
    );
    customersPage.visit();
  });

  describe('Customer table', () => {
    it('shows the page header and the columns in order', () => {
      cy.get(selectors.pageHeader).should('have.text', 'Customer Management');
      cy.get(`${selectors.table.headerRow} th`).then(($headers) => {
        expect(Cypress._.map($headers, 'innerText')).to.deep.equal(COLUMN_HEADERS);
      });
    });

    it('shows one row per customer returned by the API', { tags: '@smoke' }, () => {
      // Read the count from the API itself: the browser may answer the page's GET with a 304 and no body.
      customersApi
        .list()
        .its('body.length')
        .then((total) => {
          customersPage.rows().should('have.length', total);
        });
      customersPage.assertRowShows(alice.id, alice);
      customersPage.assertRowShows(bob.id, bob);
    });
  });

  describe('Search', () => {
    it('filters rows by first name', { tags: '@smoke' }, () => {
      customersPage.search('Alice');

      customersPage.row(alice.id).should('be.visible');
      customersPage.row(bob.id).should('not.exist');
    });

    it('filters rows by email', () => {
      customersPage.search(bob.email);

      customersPage.rows().should('have.length', 1);
      customersPage.row(bob.id).should('be.visible');
    });

    it('matches partial text regardless of case', () => {
      customersPage.search('dEnV');

      customersPage.row(alice.id).should('be.visible');
      customersPage.row(bob.id).should('not.exist');
    });

    it('shows no rows when nothing matches', () => {
      customersPage.search(`no-match-${uniqueId()}`);

      customersPage.rows().should('have.length', 0);
    });

    it('shows every row again when the search is cleared', () => {
      customersPage
        .rows()
        .its('length')
        .then((total) => {
          customersPage.search('Alice');
          customersPage.rows().should('have.length.lessThan', total);

          customersPage.search('');
          customersPage.rows().should('have.length', total);
        });
    });

    // BUG: search also matches the hidden id column, so "12" matches customer #12
    // even when nothing visible in that row contains "12".
    it('matches only the values shown in the table, not the hidden id');
  });
});

// Stubbed responses: no seeded data needed, so these don't share the beforeEach above.
describe('Customer table with stubbed API responses', () => {
  it('shows an empty table when there are no customers', () => {
    cy.intercept({ method: 'GET', pathname: CUSTOMERS_PATH }, { body: [] }).as('getCustomers');
    cy.visit('/');
    cy.wait(alias.getCustomers);

    cy.get(selectors.table.root).should('be.visible');
    customersPage.rows().should('have.length', 0);
  });

  // BUG: when loading fails the app shows an empty table and no error.
  it.skip('BUG: shows an error message when customers fail to load', () => {
    cy.intercept({ method: 'GET', pathname: CUSTOMERS_PATH }, { statusCode: 500 }).as(
      'getCustomers',
    );
    cy.visit('/');
    cy.wait(alias.getCustomers);

    cy.contains(/error|could not load/i).should('be.visible');
  });
});
