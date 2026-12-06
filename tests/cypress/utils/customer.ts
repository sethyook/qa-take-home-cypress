/** Customer fields, in the order they appear in the form and the table. */
export const CUSTOMER_FIELDS = [
  'firstName',
  'lastName',
  'email',
  'addressLine1',
  'addressLine2',
  'city',
  'state',
  'zip',
  'notes',
] as const;

export type CustomerField = (typeof CUSTOMER_FIELDS)[number];

export const OPTIONAL_FIELDS: readonly CustomerField[] = ['addressLine2', 'notes'];

export const REQUIRED_FIELDS: readonly CustomerField[] = CUSTOMER_FIELDS.filter(
  (field) => !OPTIONAL_FIELDS.includes(field),
);

/** Request body for POST / PUT /api/customers. */
export type CustomerInput = Record<CustomerField, string>;

/** A customer as returned by the API. */
export type Customer = CustomerInput & { id: number };

/** Error body returned by the API on 400 / 404 / 409. */
export interface ApiError {
  error: string;
}
