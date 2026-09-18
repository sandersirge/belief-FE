/**
 * Development environment configuration, used by `npm start` (the `development`
 * build configuration) via `fileReplacements` in `angular.json`.
 */
export const environment = {
  production: false,
  /** The backend's local dev server, started with `uvicorn main:app --reload`. */
  apiBaseUrl: 'http://127.0.0.1:8000',
};
