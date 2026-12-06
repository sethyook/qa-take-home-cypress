import { CUSTOMER_FIELDS, type CustomerInput } from '../customer';
import { CUSTOMERS_PATH } from '../customersApi';
import { selectors } from '../selectors';

/**
 * Network aliases registered by `customersPage.visit()`. Specs wait on these
 * instead of sleeping, e.g. `cy.wait(alias.createCustomer)`.
 */
export const alias = {
  getCustomers: '@getCustomers',
  getCustomer: '@getCustomer',
  createCustomer: '@createCustomer',
  updateCustomer: '@updateCustomer',
  deleteCustomer: '@deleteCustomer',
} as const;

const interceptCustomersApi = (): void => {
  cy.intercept({ method: 'GET', pathname: CUSTOMERS_PATH }).as('getCustomers');
  cy.intercept({ method: 'GET', pathname: `${CUSTOMERS_PATH}/*/details` }).as('getCustomer');
  cy.intercept({ method: 'POST', pathname: CUSTOMERS_PATH }).as('createCustomer');
  cy.intercept({ method: 'PUT', pathname: `${CUSTOMERS_PATH}/*` }).as('updateCustomer');
  cy.intercept({ method: 'DELETE', pathname: `${CUSTOMERS_PATH}/*` }).as('deleteCustomer');
};

/** Page object for the Customers page. UI actions and UI assertions only. */
export const customersPage = {
  /** Opens the page and waits until the table has loaded from the API. */
  visit(): void {
    interceptCustomersApi();
    cy.visit('/');
    this.waitForTable();
  },

  /** Saving or closing a modal reloads the page, so wait for the table to load again. */
  waitForTable(): void {
    cy.wait(alias.getCustomers);
    cy.get(selectors.table.root).should('be.visible');
  },

  // ---- Table ----

  rows: () => cy.get(selectors.table.rows),

  row: (id: number) => cy.get(selectors.table.row(id)),

  assertRowShows(id: number, customer: CustomerInput): void {
    cy.get(selectors.table.row(id)).within(() => {
      CUSTOMER_FIELDS.forEach((field) => {
        cy.get(selectors.table.cell(field)).should('have.text', customer[field]);
      });
    });
  },

  search(term: string): void {
    cy.get(selectors.searchInput).clear();
    if (term) cy.get(selectors.searchInput).type(term);
  },

  // ---- Add / Edit modal ----

  modalHeader: () => cy.get(selectors.modal.header),

  assertModalClosed(): void {
    cy.get(selectors.modal.container).should('not.exist');
  },

  openAddCustomerModal(): void {
    cy.get(selectors.addCustomerButton).click();
    cy.get(selectors.modal.header).should('have.text', 'Add Customer');
  },

  openEditCustomerModal(id: number): void {
    cy.get(selectors.table.editButton(id)).click();
    cy.wait(alias.getCustomer);
    cy.get(selectors.modal.header).should('have.text', 'Edit Customer');
  },

  input: (field: keyof CustomerInput) => cy.get(selectors.form.input(field)),

  /** Replaces the value of every field given. An empty string leaves the field blank. */
  fillForm(data: Partial<CustomerInput>): void {
    Object.entries(data).forEach(([field, value]) => {
      const selector = selectors.form.input(field as keyof CustomerInput);
      cy.get(selector).clear();
      if (value) cy.get(selector).type(value, { delay: 0, parseSpecialCharSequences: false });
    });
  },

  assertFormShows(customer: CustomerInput): void {
    CUSTOMER_FIELDS.forEach((field) => {
      cy.get(selectors.form.input(field)).should('have.value', customer[field]);
    });
  },

  clickSave(): void {
    cy.get(selectors.form.saveButton).click();
  },

  closeModal(): void {
    cy.get(selectors.modal.closeButton).click();
  },

  // ---- Delete ----

  clickDelete(id: number): void {
    cy.get(selectors.table.deleteButton(id)).click();
  },

  confirmDelete(): void {
    cy.get(selectors.confirmDelete.yesButton).click();
  },

  cancelDelete(): void {
    cy.get(selectors.confirmDelete.noButton).click();
  },

  // ---- Customer Information modal (PENDING FEATURE, assumed behaviour) ----

  openCustomerInfo(id: number): void {
    cy.get(selectors.table.row(id)).click();
    cy.get(selectors.customerInfo.modal).should('be.visible');
  },
};
