import type { CustomerInput } from './customer';

/**
 * Every customer created by the tests uses this email domain, which lets the
 * global cleanup hook find and delete test data without touching real records.
 */
export const TEST_EMAIL_DOMAIN = 'cypress.test';

export const uniqueId = (): string => `${Date.now()}${Cypress._.random(100, 999)}`;

export const uniqueEmail = (prefix = 'customer'): string =>
  `${prefix}.${uniqueId()}@${TEST_EMAIL_DOMAIN}`;

/**
 * Builds a valid customer. The email is unique on every call, so tests never
 * collide on the API's duplicate-email rule. Pass overrides for the fields a
 * test cares about.
 */
export const buildCustomer = (overrides: Partial<CustomerInput> = {}): CustomerInput => ({
  firstName: 'John',
  lastName: 'Appleseed',
  email: uniqueEmail('john.appleseed'),
  addressLine1: '400 Market St',
  addressLine2: 'Suite 825',
  city: 'Philadelphia',
  state: 'PA',
  zip: '19106',
  notes: 'This is a sample note.',
  ...overrides,
});

/**
 * An email with spaces in it, so it's not a valid address, but it still ends in the
 * test domain, so the cleanup hook deletes it if a test saves it while the bug exists.
 */
export const invalidEmail = (): string => `not an email ${uniqueId()}@${TEST_EMAIL_DOMAIN}`;
