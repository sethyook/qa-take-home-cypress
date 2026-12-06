import type { CustomerField } from './customer';

const byTestId = (id: string): string => `[data-testid="${id}"]`;

/** The kebab-case fragment each field uses in its data-testid values. */
const FIELD_TEST_ID: Record<CustomerField, string> = {
  firstName: 'first-name',
  lastName: 'last-name',
  email: 'email',
  addressLine1: 'address-line-1',
  addressLine2: 'address-line-2',
  city: 'city',
  state: 'state',
  zip: 'zip',
  notes: 'notes',
};

/**
 * Every selector the suite uses lives here, so a markup change is a one-line fix.
 * Values come from the app's existing data-testid attributes, except under
 * `customerInfo`, which is ASSUMED for the pending "Customer Information" modal.
 */
export const selectors = {
  pageHeader: byTestId('page-header'),
  addCustomerButton: byTestId('add-customer-button'),
  searchInput: byTestId('search-input'),

  table: {
    root: byTestId('customer-table'),
    headerRow: byTestId('customer-header-row'),
    rows: '[data-testid^="customer-row-"]',
    row: (id: number) => byTestId(`customer-row-${id}`),
    cell: (field: CustomerField) => byTestId(`customer-${FIELD_TEST_ID[field]}-cell`),
    editButton: (id: number) => byTestId(`edit-customer-button-${id}`),
    deleteButton: (id: number) => byTestId(`delete-customer-button-${id}`),
  },

  modal: {
    container: byTestId('modal-container'),
    header: byTestId('modal-header'),
    closeButton: byTestId('close-button'),
  },

  form: {
    input: (field: CustomerField) => byTestId(`${FIELD_TEST_ID[field]}-input`),
    saveButton: byTestId('save-button'),
    // ASSUMED: the app has no error message yet (see the BUG tests in addCustomer.cy.ts).
    error: byTestId('form-error'),
  },

  confirmDelete: {
    yesButton: byTestId('confirm-delete-yes-button'),
    noButton: byTestId('confirm-delete-no-button'),
  },

  // ASSUMED selectors for the pending feature (not in the app yet).
  customerInfo: {
    modal: byTestId('customer-info-modal'),
    value: (field: CustomerField) => byTestId(`customer-info-${FIELD_TEST_ID[field]}`),
    editButton: byTestId('customer-info-edit-button'),
    removeButton: byTestId('remove-customer-button'),
  },
} as const;
