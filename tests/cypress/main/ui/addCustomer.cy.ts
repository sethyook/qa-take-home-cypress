import {
  CUSTOMER_FIELDS,
  REQUIRED_FIELDS,
  type Customer,
  type CustomerInput,
} from '../../utils/customer';
import { buildCustomer, invalidEmail } from '../../utils/customerBuilder';
import { customersApi } from '../../utils/customersApi';
import { alias, customersPage } from '../../utils/pages/customersPage';
import { selectors } from '../../utils/selectors';

/** Saves the open form, checks the API created the customer, and yields it. */
const saveAndExpectCreated = (input: CustomerInput): Cypress.Chainable<Customer> => {
  customersPage.clickSave();
  return cy.wait(alias.createCustomer).then(({ request, response }) => {
    expect(request.body).to.include(input);
    expect(response?.statusCode).to.eq(201);
    return response?.body as Customer;
  });
};

describe('Add Customer', () => {
  beforeEach(() => {
    customersPage.visit();
  });

  it('opens an "Add Customer" modal with every field empty', () => {
    customersPage.openAddCustomerModal();

    CUSTOMER_FIELDS.forEach((field) => customersPage.input(field).should('have.value', ''));
  });

  it('adds a customer with every field filled in', { tags: '@smoke' }, () => {
    const customer = buildCustomer();

    customersPage.openAddCustomerModal();
    customersPage.fillForm(customer);

    saveAndExpectCreated(customer).then((created) => {
      customersPage.waitForTable();
      customersPage.assertModalClosed();
      customersPage.assertRowShows(created.id, customer);
    });
  });

  it('adds a customer with only the required fields', () => {
    const customer = buildCustomer({ addressLine2: '', notes: '' });

    customersPage.openAddCustomerModal();
    customersPage.fillForm(customer);

    saveAndExpectCreated(customer).then((created) => {
      customersPage.waitForTable();
      customersPage.assertRowShows(created.id, customer);
    });
  });

  it('saves names, addresses and notes with special characters exactly as typed', () => {
    const customer = buildCustomer({
      firstName: 'José',
      lastName: "O'Brien-Smith",
      addressLine1: '12 Rue de l’Église #3',
      notes: '<b>not bold</b> & "quoted" {curly}',
    });

    customersPage.openAddCustomerModal();
    customersPage.fillForm(customer);

    saveAndExpectCreated(customer).then((created) => {
      customersPage.waitForTable();
      customersPage.assertRowShows(created.id, customer);
    });
  });

  REQUIRED_FIELDS.forEach((field) => {
    it(`does not save when the required field "${field}" is empty`, () => {
      customersPage.openAddCustomerModal();
      customersPage.fillForm(buildCustomer({ [field]: '' }));
      customersPage.clickSave();

      customersPage
        .input(field)
        .then(($input) =>
          expect(($input[0] as HTMLInputElement).validity.valueMissing).to.eq(true),
        );
      cy.get(`${alias.createCustomer}.all`).should('have.length', 0);
      customersPage.modalHeader().should('have.text', 'Add Customer');
    });
  });

  it('does not add a customer whose email is already in use', () => {
    cy.seedCustomer().then((existing) => {
      customersPage.openAddCustomerModal();
      customersPage.fillForm(buildCustomer({ email: existing.email }));
      customersPage.clickSave();

      cy.wait(alias.createCustomer).its('response.statusCode').should('eq', 409);
      customersPage.modalHeader().should('be.visible');
      customersApi
        .list()
        .its('body')
        .then((customers) => {
          expect(customers.filter((customer) => customer.email === existing.email)).to.have.length(
            1,
          );
        });
    });
  });

  it('discards the entered data when the modal is closed', () => {
    const customer = buildCustomer();

    customersPage.openAddCustomerModal();
    customersPage.fillForm(customer);
    customersPage.closeModal();

    customersPage.waitForTable();
    customersPage.assertModalClosed();
    cy.get(`${alias.createCustomer}.all`).should('have.length', 0);
    cy.contains(customer.email).should('not.exist');
  });

  // BUG: a failed save (e.g. 409 duplicate email) only logs to the console; the user sees nothing.
  // Checks that an error is shown, not its wording, so any reasonable fix passes.
  it.skip('BUG: tells the user why a save failed', () => {
    cy.seedCustomer().then((existing) => {
      customersPage.openAddCustomerModal();
      customersPage.fillForm(buildCustomer({ email: existing.email }));
      customersPage.clickSave();

      cy.wait(alias.createCustomer).its('response.statusCode').should('eq', 409);
      cy.get(selectors.form.error).should('be.visible').and('not.be.empty');
    });
  });

  // BUG: the Email field is type="text" and any value saves.
  // ASSUMPTION: the spec doesn't define email rules; I expect a valid address to be required.
  // Checks the outcome (nothing saved), so it passes whether the fix is in the form or the API.
  it.skip('BUG: does not save an invalid email address', () => {
    const email = invalidEmail();

    customersPage.openAddCustomerModal();
    customersPage.fillForm(buildCustomer({ email }));
    customersPage.clickSave();

    customersApi
      .list()
      .its('body')
      .then((customers) => {
        expect(customers.map((customer) => customer.email)).not.to.include(email);
      });
  });
});
