// AI assistance: developed by the team: Sander Sirge's changes made with Claude (Anthropic) and
// those by Georg Lumila with GitHub Copilot (auto mode, GPT-6) assisting, then reviewed and
// tested by the team. See README.md#ai-usage.
//
/**
 * Development environment configuration, used by `npm start` (the `development`
 * build configuration) via `fileReplacements` in `angular.json`.
 */
export const environment = {
  production: false,
  /** The backend's local dev server, started with `uvicorn main:app --reload`. */
  apiBaseUrl: 'http://localhost:8000',
};
