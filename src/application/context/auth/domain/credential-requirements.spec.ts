// AI assistance: written by Sander Sirge with Claude (Anthropic), then reviewed and tested by the
// developer. See README.md#ai-usage.
//
import { FormControl } from '@angular/forms';
import {
  PASSWORD_REQUIREMENTS,
  USERNAME_REQUIREMENTS,
  requirementsValidator,
  type CredentialRequirement,
} from './credential-requirements';

const met = (requirements: readonly CredentialRequirement[], value: string) =>
  requirements
    .filter((requirement) => requirement.test(value))
    .map((requirement) => requirement.id);

describe('credential requirements', () => {
  it('checks username length at its 3 and 32 character boundaries', () => {
    expect(met(USERNAME_REQUIREMENTS, 'ab')).toEqual(['characters']);
    expect(met(USERNAME_REQUIREMENTS, 'abc')).toEqual(['length', 'characters']);
    expect(met(USERNAME_REQUIREMENTS, 'a'.repeat(32))).toEqual(['length', 'characters']);
    expect(met(USERNAME_REQUIREMENTS, 'a'.repeat(33))).toEqual(['characters']);
  });

  it('allows only ASCII letters, numbers and underscores in usernames', () => {
    expect(met(USERNAME_REQUIREMENTS, 'ada_99')).toContain('characters');
    expect(met(USERNAME_REQUIREMENTS, 'ada lovelace')).not.toContain('characters');
    expect(met(USERNAME_REQUIREMENTS, 'äda')).not.toContain('characters');
    expect(met(USERNAME_REQUIREMENTS, '')).toEqual([]);
  });

  it('reports each password rule independently', () => {
    expect(met(PASSWORD_REQUIREMENTS, '')).toEqual([]);
    expect(met(PASSWORD_REQUIREMENTS, 'a')).toEqual(['lowercase']);
    expect(met(PASSWORD_REQUIREMENTS, 'A')).toEqual(['uppercase']);
    expect(met(PASSWORD_REQUIREMENTS, '٣')).toEqual(['number', 'symbol']);
    expect(met(PASSWORD_REQUIREMENTS, '!')).toEqual(['symbol']);
    expect(met(PASSWORD_REQUIREMENTS, 'Strong1!')).toEqual([
      'length',
      'lowercase',
      'uppercase',
      'number',
      'symbol',
    ]);
  });

  it('counts password length in code points between 8 and 128', () => {
    const length = PASSWORD_REQUIREMENTS.find((requirement) => requirement.id === 'length')!;
    expect(length.test('a'.repeat(7))).toBe(false);
    expect(length.test('a'.repeat(8))).toBe(true);
    expect(length.test('a'.repeat(128))).toBe(true);
    expect(length.test('a'.repeat(129))).toBe(false);
    expect(length.test('😀'.repeat(8))).toBe(true);
  });

  it('builds validators that leave empty values to the required validator', () => {
    const validate = requirementsValidator(USERNAME_REQUIREMENTS, 'pattern');
    expect(validate(new FormControl(''))).toBeNull();
    expect(validate(new FormControl('ada'))).toBeNull();
    expect(validate(new FormControl('a'))).toEqual({ pattern: true });
  });
});
