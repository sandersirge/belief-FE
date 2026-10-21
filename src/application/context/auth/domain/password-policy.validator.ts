// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import type { ValidatorFn } from '@angular/forms';

/** Validate the backend's code-point length and Unicode digit password policy. */
export const passwordPolicy: ValidatorFn = (control) => {
  const password: unknown = control.value;
  if (typeof password !== 'string' || password.length === 0) return null;
  const length = Array.from(password).length;
  return length >= 8 &&
    length <= 128 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\p{Nd}/u.test(password) &&
    /[^A-Za-z0-9]/.test(password)
    ? null
    : { passwordPolicy: true };
};
