import {
  CUSTOMER_FIELDS,
  REQUIRED_FIELDS,
  type Customer,
  type CustomerInput,
} from '../../utils/customer';
import { buildCustomer, invalidEmail } from '../../utils/customerBuilder';
import { CUSTOMERS_PATH, customersApi } from '../../utils/customersApi';

const NON_EXISTENT_ID = 999_999_999;

/** The API returns exactly the input fields plus a numeric id: nothing more, nothing less. */
const expectCustomer = (actual: Customer, expected: CustomerInput): void => {
  expect(actual.id, 'id').to.be.a('number');
  expect(Cypress._.omit(actual, 'id')).to.deep.equal(expected);
};

describe('Customers API', () => {
  describe('POST /api/customers', () => {
    it('creates a customer and returns 201 with the saved record', { tags: '@smoke' }, () => {
      const input = buildCustomer();

      customersApi.create(input).then((response) => {
        expect(response.status).to.eq(201);
        expectCustomer(response.body, input);
      });
    });

    it('defaults omitted optional fields to empty strings', () => {
      const input = buildCustomer();

      customersApi.create(Cypress._.omit(input, ['addressLine2', 'notes'])).then((response) => {
        expect(response.status).to.eq(201);
        expectCustomer(response.body, { ...input, addressLine2: '', notes: '' });
      });
    });

    it('ignores a client-supplied id and unknown fields', () => {
      const input = buildCustomer();

      customersApi.create({ ...input, id: 1, isAdmin: true }).then((response) => {
        expect(response.status).to.eq(201);
        expect(response.body.id).not.to.eq(1);
        expectCustomer(response.body, input);
      });
    });

    REQUIRED_FIELDS.forEach((field) => {
      it(`returns 400 and names the field when ${field} is missing`, () => {
        customersApi.create(Cypress._.omit(buildCustomer(), field)).then((response) => {
          expect(response.status).to.eq(400);
          expect(response.body.error).to.contain(field);
        });
      });
    });

    it('returns 400 when a required field is only whitespace', () => {
      customersApi.create(buildCustomer({ city: '   ' })).then((response) => {
        expect(response.status).to.eq(400);
        expect(response.body.error).to.contain('city');
      });
    });

    it('returns 400 when a required field is not a string', () => {
      customersApi.create({ ...buildCustomer(), zip: 19106 }).then((response) => {
        expect(response.status).to.eq(400);
        expect(response.body.error).to.contain('zip');
      });
    });

    it('returns 409 when the email already belongs to another customer', () => {
      cy.seedCustomer().then((existing) => {
        customersApi.create(buildCustomer({ email: existing.email })).then((response) => {
          expect(response.status).to.eq(409);
          expect(response.body.error).to.match(/already exists/i);
        });
      });
    });

    // BUG: the API stores any string as an email or zip code.
    it.skip('BUG: returns 400 for an invalid email format', () => {
      customersApi.create(buildCustomer({ email: invalidEmail() })).then((response) => {
        expect(response.status).to.eq(400);
      });
    });

    it.skip('BUG: returns 400 for an invalid zip code', () => {
      customersApi.create(buildCustomer({ zip: 'ABCDE' })).then((response) => {
        expect(response.status).to.eq(400);
      });
    });
  });

  describe('GET /api/customers', () => {
    it('returns 200 and a list that includes a newly created customer', { tags: '@smoke' }, () => {
      cy.seedCustomer().then((created) => {
        customersApi.list().then((response) => {
          expect(response.status).to.eq(200);
          expect(response.body).to.be.an('array');
          expect(response.body.find((customer) => customer.id === created.id)).to.deep.equal(
            created,
          );
        });
      });
    });

    it('returns every customer with the documented fields as strings', () => {
      cy.seedCustomer();

      customersApi.list().then(({ body }) => {
        expect(body).to.have.length.greaterThan(0);
        body.forEach((customer) => {
          expect(customer).to.have.all.keys('id', ...CUSTOMER_FIELDS);
          CUSTOMER_FIELDS.forEach((field) => expect(customer[field], field).to.be.a('string'));
        });
      });
    });
  });

  describe('GET /api/customers/{id}', () => {
    it('returns 200 with the matching customer', { tags: '@smoke' }, () => {
      cy.seedCustomer().then((created) => {
        customersApi.get(created.id).then((response) => {
          expect(response.status).to.eq(200);
          expect(response.body).to.deep.equal(created);
        });
      });
    });

    it('returns 404 for an id that does not exist', () => {
      customersApi.get(NON_EXISTENT_ID).then((response) => {
        expect(response.status).to.eq(404);
        expect(response.body.error).to.eq('Customer not found');
      });
    });

    it('returns 404 for a non-numeric id', () => {
      customersApi.get('abc').then((response) => {
        expect(response.status).to.eq(404);
      });
    });

    // BUG: the spec documents GET /api/customers/{id}, but the app only serves /{id}/details.
    it.skip('BUG: is served at the documented path /api/customers/{id}', () => {
      cy.seedCustomer().then((created) => {
        cy.request<Customer>(`${CUSTOMERS_PATH}/${created.id}`).then((response) => {
          expect(response.status).to.eq(200);
          expect(response.body).to.deep.equal(created);
        });
      });
    });
  });

  describe('PUT /api/customers/{id}', () => {
    it('updates every field, returns 200 and persists the change', { tags: '@smoke' }, () => {
      const changes = buildCustomer({
        firstName: 'Jane',
        city: 'Austin',
        state: 'TX',
        zip: '73301',
      });

      cy.seedCustomer().then((created) => {
        customersApi.update(created.id, changes).then((response) => {
          expect(response.status).to.eq(200);
          expect(response.body).to.deep.equal({ ...changes, id: created.id });
        });

        customersApi
          .get(created.id)
          .its('body')
          .should('deep.equal', { ...changes, id: created.id });
      });
    });

    it('allows a customer to keep their own email', () => {
      cy.seedCustomer().then((created) => {
        customersApi.update(created.id, { ...created, notes: 'Updated note' }).then((response) => {
          expect(response.status).to.eq(200);
          expect(response.body.notes).to.eq('Updated note');
        });
      });
    });

    it('does not let the request body change the id', () => {
      cy.seedCustomer().then((created) => {
        customersApi.update(created.id, { ...created, id: NON_EXISTENT_ID }).then((response) => {
          expect(response.status).to.eq(200);
          expect(response.body.id).to.eq(created.id);
        });
      });
    });

    it('returns 404 for an id that does not exist', () => {
      customersApi.update(NON_EXISTENT_ID, buildCustomer()).then((response) => {
        expect(response.status).to.eq(404);
      });
    });

    it('returns 400 and leaves the customer unchanged when a required field is missing', () => {
      cy.seedCustomer().then((created) => {
        customersApi.update(created.id, Cypress._.omit(created, 'lastName')).then((response) => {
          expect(response.status).to.eq(400);
          expect(response.body.error).to.contain('lastName');
        });

        customersApi.get(created.id).its('body').should('deep.equal', created);
      });
    });

    it('returns 409 when the new email belongs to another customer', () => {
      cy.seedCustomer().then((other) => {
        cy.seedCustomer().then((created) => {
          customersApi.update(created.id, { ...created, email: other.email }).then((response) => {
            expect(response.status).to.eq(409);
          });

          customersApi.get(created.id).its('body.email').should('eq', created.email);
        });
      });
    });
  });

  describe('DELETE /api/customers/{id}', () => {
    it('deletes the customer and returns 200', { tags: '@smoke' }, () => {
      cy.seedCustomer().then((created) => {
        customersApi.remove(created.id).then((response) => {
          expect(response.status).to.eq(200);
        });

        customersApi.get(created.id).its('status').should('eq', 404);
      });
    });

    it('returns 404 when the customer was already deleted', () => {
      cy.seedCustomer().then((created) => {
        customersApi.remove(created.id);
        customersApi.remove(created.id).its('status').should('eq', 404);
      });
    });

    it('returns 404 for an id that does not exist', () => {
      customersApi.remove(NON_EXISTENT_ID).its('status').should('eq', 404);
    });

    // BUG: the spec says DELETE returns the customer; the app returns { message: 'Customer deleted' }.
    it.skip('BUG: returns the deleted customer in the response body', () => {
      cy.seedCustomer().then((created) => {
        customersApi.remove(created.id).its('body').should('deep.equal', created);
      });
    });
  });
});
