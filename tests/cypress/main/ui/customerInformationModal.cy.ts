import { CUSTOMER_FIELDS, type Customer } from '../../utils/customer';
import { alias, customersPage } from '../../utils/pages/customersPage';
import { selectors } from '../../utils/selectors';

/**
 * PENDING FEATURE: the "Customer Information" modal is not built yet.
 * These tests are written against the documented behaviour and ASSUMED
 * data-testids (see `selectors.customerInfo`). Remove `.skip` once the feature ships.
 */
describe.skip('Customer Information modal (pending feature)', () => {
  let customer: Customer;

  beforeEach(() => {
    cy.seedCustomer().then((created) => {
      customer = created;
    });
    customersPage.visit();
  });

  it("opens when a table row is selected and shows all of the customer's information", () => {
    customersPage.openCustomerInfo(customer.id);

    customersPage.modalHeader().should('have.text', 'Customer Information');
    CUSTOMER_FIELDS.forEach((field) => {
      cy.get(selectors.customerInfo.value(field)).should('have.text', customer[field]);
    });
  });

  it('is read-only until the user selects "Edit"', () => {
    customersPage.openCustomerInfo(customer.id);

    cy.get(selectors.customerInfo.modal).find('input').should('not.exist');
  });

  it('updates the customer after "Edit" and "Save", then closes', () => {
    customersPage.openCustomerInfo(customer.id);
    cy.get(selectors.customerInfo.editButton).click();
    customersPage.fillForm({ city: 'Pittsburgh' });
    customersPage.clickSave();

    cy.wait(alias.updateCustomer).its('response.statusCode').should('eq', 200);
    cy.get(selectors.customerInfo.modal).should('not.exist');
    customersPage.assertRowShows(customer.id, { ...customer, city: 'Pittsburgh' });
  });

  it('deletes the customer after "Remove Customer" and "Yes"', () => {
    customersPage.openCustomerInfo(customer.id);
    cy.get(selectors.customerInfo.removeButton).click();
    customersPage.confirmDelete();

    cy.wait(alias.deleteCustomer).its('response.statusCode').should('eq', 200);
    customersPage.row(customer.id).should('not.exist');
  });

  it('keeps the customer when removal is cancelled', () => {
    customersPage.openCustomerInfo(customer.id);
    cy.get(selectors.customerInfo.removeButton).click();
    customersPage.cancelDelete();

    cy.get(`${alias.deleteCustomer}.all`).should('have.length', 0);
    customersPage.row(customer.id).should('exist');
  });

  it('closes without changes when the close button is selected', () => {
    customersPage.openCustomerInfo(customer.id);
    customersPage.closeModal();

    cy.get(selectors.customerInfo.modal).should('not.exist');
    cy.get(`${alias.updateCustomer}.all`).should('have.length', 0);
  });
});
