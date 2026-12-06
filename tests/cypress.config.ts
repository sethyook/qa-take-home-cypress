import { defineConfig } from 'cypress';
import { plugin as cypressGrepPlugin } from '@cypress/grep/plugin';
import installLogsPrinter from 'cypress-terminal-report/src/installLogsPrinter';

// No type definitions ship for the reporter's plugin entry point.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const installHtmlReport = require('cypress-mochawesome-reporter/plugin');

export default defineConfig({
  reporter: 'cypress-mochawesome-reporter',
  reporterOptions: {
    reportDir: 'test-results/report',
    reportPageTitle: 'Customers Page: Cypress Test Results',
    charts: true,
    embeddedScreenshots: true,
    inlineAssets: true,
  },
  e2e: {
    // Vite dev server; it proxies /api to the Express server on :3000,
    // so both UI and API tests can use relative URLs.
    baseUrl: 'http://localhost:5173',
    specPattern: 'cypress/main/**/*.cy.ts',
    setupNodeEvents(on, config) {
      cypressGrepPlugin(config);
      // Print the command log of FAILED tests to the terminal (headless/CI only shows
      // the error otherwise), and save it to test-results/logs for the CI artifact.
      installLogsPrinter(on, {
        printLogsToConsole: 'onFail',
        printLogsToFile: 'onFail',
        outputRoot: 'test-results/logs',
        outputTarget: { 'failed-tests.txt': 'txt' },
      });
      // One self-contained HTML report per run: test-results/report/index.html
      installHtmlReport(on);
      return config;
    },
  },
  env: {
    // Lets `--env grepTags=@smoke` skip spec files with no matching tests.
    grepFilterSpecs: true,
    grepOmitFiltered: true,
  },
  // Retry once in headless runs to separate real failures from flakes;
  // never retry while authoring tests in `cypress open`.
  retries: { runMode: 1, openMode: 0 },
  // All generated output goes in one git-ignored folder, apart from the test code.
  screenshotsFolder: 'test-results/screenshots',
  videosFolder: 'test-results/videos',
  downloadsFolder: 'test-results/downloads',
  video: false,
  screenshotOnRunFailure: true,
  viewportWidth: 1440,
  viewportHeight: 900,
});
