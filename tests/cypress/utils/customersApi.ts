import type { ApiError, Customer } from './customer';

export const CUSTOMERS_PATH = '/api/customers';

/** Success body or error body: which one depends on the status code. */
export type CustomerResponse = Customer & Partial<ApiError>;

/**
 * Thin, typed wrapper over the Customers REST API.
 * `failOnStatusCode: false` lets negative tests assert on 4xx responses.
 */
const send = <T>(method: Cypress.HttpMethod, url: string, body?: Cypress.RequestBody) =>
  cy.request<T>({ method, url, body, failOnStatusCode: false });

export const customersApi = {
  list: () => send<Customer[]>('GET', CUSTOMERS_PATH),

  // NOTE: the app serves this at /{id}/details, not /{id} as the spec says (see tests/README.md).
  get: (id: number | string) => send<CustomerResponse>('GET', `${CUSTOMERS_PATH}/${id}/details`),

  create: (body: Cypress.RequestBody) => send<CustomerResponse>('POST', CUSTOMERS_PATH, body),

  update: (id: number | string, body: Cypress.RequestBody) =>
    send<CustomerResponse>('PUT', `${CUSTOMERS_PATH}/${id}`, body),

  remove: (id: number | string) =>
    send<Partial<ApiError> & { message?: string }>('DELETE', `${CUSTOMERS_PATH}/${id}`),
};
