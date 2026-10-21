// AI assistance: developed by the team: Sander Sirge's changes made with Claude (Anthropic) and
// those by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6) assisting, then reviewed
// and tested by the team. See README.md#ai-usage.
//
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './application/belief-shell.config';
import { BeliefShell } from './application/belief-shell.component';

/**
 * Browser entry point.
 *
 * Bootstraps the root {@link BeliefShell} component with the providers declared
 * in {@link appConfig}. Bootstrap failures are logged rather than swallowed,
 * since nothing renders if this rejects.
 */
bootstrapApplication(BeliefShell, appConfig).catch((err) => console.error(err));
