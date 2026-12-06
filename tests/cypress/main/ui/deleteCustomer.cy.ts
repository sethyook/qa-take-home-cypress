import type { Customer } from '../../utils/customer';
import { customersApi } from '../../utils/customersApi';
import { alias, customersPage } from '../../utils/pages/customersPage';
import { selectors } from '../../utils/selectors';

describe('Delete Customer', () => {
  let customer: Customer;

  beforeEach(() => {
    cy.seedCustomer().then((created) => {
      customer = created;
    });
    customersPage.visit();
  });

  it('asks for confirmation before deleting', () => {
    customersPage.clickDelete(customer.id);

    customersPage.modalHeader().should('have.text', 'Confirm Delete');
    cy.contains('Are you sure you want to delete this customer?').should('be.visible');
    cy.get(`${alias.deleteCustomer}.all`).should('have.length', 0);
  });

  it('deletes the customer when the user confirms', { tags: '@smoke' }, () => {
    customersPage.clickDelete(customer.id);
    customersPage.confirmDelete();

    cy.wait(alias.deleteCustomer).then(({ request, response }) => {
      expect(request.url).to.match(new RegExp(`/api/customers/${customer.id}$`));
      expect(response?.statusCode).to.eq(200);
    });
    customersPage.waitForTable();
    customersPage.row(customer.id).should('not.exist');
    customersApi.get(customer.id).its('status').should('eq', 404);
  });

  it('keeps the customer when the user selects "No"', () => {
    customersPage.clickDelete(customer.id);
    customersPage.cancelDelete();

    customersPage.assertModalClosed();
    customersPage.row(customer.id).should('be.visible');
    cy.get(`${alias.deleteCustomer}.all`).should('have.length', 0);
  });

  it('keeps the customer when the user clicks outside the confirmation', () => {
    customersPage.clickDelete(customer.id);
    cy.get(selectors.modal.container).click('topLeft');

    customersPage.assertModalClosed();
    customersPage.row(customer.id).should('be.visible');
    cy.get(`${alias.deleteCustomer}.all`).should('have.length', 0);
  });
});
