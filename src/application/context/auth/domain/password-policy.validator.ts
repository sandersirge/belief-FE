// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting; Sander Sirge's shared-requirements refactor made with Claude (Anthropic). Reviewed
// and tested by the team. See README.md#ai-usage.
//
import { PASSWORD_REQUIREMENTS, requirementsValidator } from './credential-requirements';

/** Validate the backend's code-point length and Unicode digit password policy. */
export const passwordPolicy = requirementsValidator(PASSWORD_REQUIREMENTS, 'passwordPolicy');
