import type { Customer } from '../../utils/customer';
import { buildCustomer } from '../../utils/customerBuilder';
import { customersApi } from '../../utils/customersApi';
import { alias, customersPage } from '../../utils/pages/customersPage';

describe('Edit Customer', () => {
  let customer: Customer;

  beforeEach(() => {
    cy.seedCustomer().then((created) => {
      customer = created;
    });
    customersPage.visit();
  });

  it('opens an "Edit Customer" modal filled in with the current values', () => {
    customersPage.openEditCustomerModal(customer.id);

    customersPage.assertFormShows(customer);
  });

  it('updates a single field and leaves the others unchanged', { tags: '@smoke' }, () => {
    customersPage.openEditCustomerModal(customer.id);
    customersPage.fillForm({ city: 'Pittsburgh' });
    customersPage.clickSave();

    cy.wait(alias.updateCustomer).then(({ request, response }) => {
      expect(request.url).to.match(new RegExp(`/api/customers/${customer.id}$`));
      expect(request.body).to.include({ city: 'Pittsburgh' });
      expect(response?.statusCode).to.eq(200);
    });
    customersPage.waitForTable();
    customersPage.assertRowShows(customer.id, { ...customer, city: 'Pittsburgh' });
  });

  it('updates every field', () => {
    const changes = buildCustomer({
      firstName: 'Jane',
      lastName: 'Doe',
      addressLine1: '1 Elm St',
      addressLine2: 'Apt 2',
      city: 'Austin',
      state: 'TX',
      zip: '73301',
      notes: 'Moved to Texas',
    });

    customersPage.openEditCustomerModal(customer.id);
    customersPage.fillForm(changes);
    customersPage.clickSave();

    cy.wait(alias.updateCustomer).its('response.statusCode').should('eq', 200);
    customersPage.waitForTable();
    customersPage.assertRowShows(customer.id, changes);
  });

  it('does not save when a required field is cleared', () => {
    customersPage.openEditCustomerModal(customer.id);
    customersPage.fillForm({ lastName: '' });
    customersPage.clickSave();

    cy.get(`${alias.updateCustomer}.all`).should('have.length', 0);
    customersPage.modalHeader().should('have.text', 'Edit Customer');
  });

  it('does not save an email that belongs to another customer', () => {
    cy.seedCustomer().then((other) => {
      customersPage.openEditCustomerModal(customer.id);
      customersPage.fillForm({ email: other.email });
      customersPage.clickSave();

      cy.wait(alias.updateCustomer).its('response.statusCode').should('eq', 409);
      customersApi.get(customer.id).its('body.email').should('eq', customer.email);
    });
  });

  it('discards changes when the modal is closed without saving', () => {
    customersPage.openEditCustomerModal(customer.id);
    customersPage.fillForm({ city: 'Pittsburgh' });
    customersPage.closeModal();

    customersPage.waitForTable();
    cy.get(`${alias.updateCustomer}.all`).should('have.length', 0);
    customersPage.assertRowShows(customer.id, customer);
  });
});
