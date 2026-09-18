/**
 * Production environment configuration.
 *
 * This is the file imported by application code (`environment.ts`); the
 * `development` build configuration swaps it out for `environment.development.ts`
 * via `fileReplacements` in `angular.json`, so this file's values are only ever
 * used in production builds.
 */
export const environment = {
  production: true,
  /**
   * Base URL of the BELIEF backend API. Empty string means "same origin as
   * the frontend" — update this once the backend is deployed to its own
   * origin.
   */
  apiBaseUrl: '',
};
