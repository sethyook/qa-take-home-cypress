/// <reference types="cypress" />
import type { Customer, CustomerInput } from '../utils/customer';
import { buildCustomer, TEST_EMAIL_DOMAIN } from '../utils/customerBuilder';
import { customersApi } from '../utils/customersApi';

// Custom commands are only for test data setup and teardown, done through the API.
// UI actions live in the page object (utils/pages/customersPage.ts).

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /** Creates a customer through the API (fast setup) and yields the saved record. */
      seedCustomer(overrides?: Partial<CustomerInput>): Chainable<Customer>;
      /** Deletes every customer whose email uses the test domain. */
      deleteTestCustomers(): Chainable<void>;
    }
  }
}

Cypress.Commands.add('seedCustomer', (overrides: Partial<CustomerInput> = {}) => {
  return customersApi.create(buildCustomer(overrides)).then((response) => {
    expect(response.status, 'seed customer via API').to.eq(201);
    return response.body as Customer;
  });
});

Cypress.Commands.add('deleteTestCustomers', () => {
  customersApi.list().then(({ body }) => {
    body
      .filter((customer) => customer.email.endsWith(`@${TEST_EMAIL_DOMAIN}`))
      .forEach((customer) => customersApi.remove(customer.id));
  });
});
