import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

/**
 * Application-wide provider configuration — the composition root.
 *
 * Every application-scoped provider is registered here so there is a single
 * place to look for how the app is assembled. Backend access will be added via
 * `provideHttpClient()` and interceptors once API integration begins.
 *
 * Keep this free of feature logic.
 */
export const appConfig: ApplicationConfig = {
  providers: [provideBrowserGlobalErrorListeners(), provideRouter(routes)],
};
