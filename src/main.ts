import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

/**
 * Browser entry point.
 *
 * Bootstraps the root {@link App} component with the providers declared in
 * {@link appConfig}. Bootstrap failures are logged rather than swallowed, since
 * nothing renders if this rejects.
 */
bootstrapApplication(App, appConfig).catch((err) => console.error(err));
