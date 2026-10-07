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
   * Same-origin API prefix, forwarded to FastAPI by the production Nginx server.
   */
  apiBaseUrl: '/api',
};
