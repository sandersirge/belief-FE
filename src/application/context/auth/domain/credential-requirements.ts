// AI assistance: written by Sander Sirge with Claude (Anthropic), then reviewed and tested by the
// developer. See README.md#ai-usage.
//
import type { ValidatorFn } from '@angular/forms';

/** One named rule a credential must satisfy, shared by validation and the live checklist. */
export interface CredentialRequirement {
  /** Stable identifier for tracking and tests. */
  readonly id: string;
  /** User-facing description of the rule. */
  readonly label: string;
  /** Whether `value` satisfies the rule. */
  readonly test: (value: string) => boolean;
}

/** Username rules mirroring the backend: 3–32 ASCII letters, numbers or underscores. */
export const USERNAME_REQUIREMENTS: readonly CredentialRequirement[] = [
  {
    id: 'length',
    label: '3–32 characters',
    test: (value) => value.length >= 3 && value.length <= 32,
  },
  {
    id: 'characters',
    label: 'Only letters, numbers or underscores',
    test: (value) => /^[A-Za-z0-9_]+$/.test(value),
  },
];

/** Password rules mirroring the backend: length by code point, mixed case, digit and symbol. */
export const PASSWORD_REQUIREMENTS: readonly CredentialRequirement[] = [
  {
    id: 'length',
    label: '8–128 characters',
    test: (value) => {
      const length = Array.from(value).length;
      return length >= 8 && length <= 128;
    },
  },
  { id: 'lowercase', label: 'A lowercase letter', test: (value) => /[a-z]/.test(value) },
  { id: 'uppercase', label: 'An uppercase letter', test: (value) => /[A-Z]/.test(value) },
  { id: 'number', label: 'A number', test: (value) => /\p{Nd}/u.test(value) },
  { id: 'symbol', label: 'A symbol', test: (value) => /[^A-Za-z0-9]/.test(value) },
];

/**
 * Build a validator that fails when a non-empty value misses any requirement.
 *
 * Empty values are left to `Validators.required`.
 *
 * @param requirements - Rules the control value must all satisfy.
 * @param errorKey - Error key reported on failure.
 * @returns A form validator.
 */
export function requirementsValidator(
  requirements: readonly CredentialRequirement[],
  errorKey: string,
): ValidatorFn {
  return (control) => {
    const value: unknown = control.value;
    if (typeof value !== 'string' || value.length === 0) return null;
    return requirements.every((requirement) => requirement.test(value))
      ? null
      : { [errorKey]: true };
  };
}
