// AI assistance: first version generated with Claude (Anthropic), then reviewed, run and tested
// by the developer; later changes by the team, those by Georg Lumila made with GitHub Copilot
// (auto mode, GPT-6) assisting. See README.md#ai-usage.
//
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { routes } from './belief-shell.routes';

/**
 * Application-wide provider configuration — the composition root.
 *
 * Every application-scoped provider is registered here so there is a single
 * place to look for how the app is assembled. `provideHttpClient()` enables
 * the backend calls made by `PostsDataAccessService` (see
 * `src/application/context/posts/data-access/`); interceptors (e.g. for error
 * handling) can be added here as a second argument once needed.
 *
 * Keep this free of feature logic.
 */
export const appConfig: ApplicationConfig = {
  providers: [provideBrowserGlobalErrorListeners(), provideRouter(routes), provideHttpClient()],
};
