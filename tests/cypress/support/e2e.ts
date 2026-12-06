import { register as registerCypressGrep } from '@cypress/grep';
import installLogsCollector from 'cypress-terminal-report/src/installLogsCollector';
import 'cypress-mochawesome-reporter/register';
import './commands';

registerCypressGrep();

// Collect each test's Cypress commands, requests and browser console errors,
// so a failure in CI shows the steps that led up to it (see cypress.config.ts).
installLogsCollector({
  collectTypes: ['cy:command', 'cy:request', 'cy:intercept', 'cy:log', 'cons:error', 'cons:warn'],
});

// The API keeps data in memory and every spec shares it. Clean up BEFORE each test
// (Cypress's recommended pattern), so a crashed or aborted run can't break the next.
beforeEach(() => {
  cy.deleteTestCustomers();
});
