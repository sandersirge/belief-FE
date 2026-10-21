// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import { FormControl } from '@angular/forms';
import { passwordPolicy } from './password-policy.validator';

describe('password policy', () => {
  it('matches backend Unicode code-point lengths and digit policy', () => {
    for (const value of ['', null, 3, 'Strong1!', 'Aa١!xxxx', `Aa1!${'😀'.repeat(124)}`]) {
      expect(passwordPolicy(new FormControl(value))).toBeNull();
    }
    for (const value of [
      'short1!',
      'lowercase1!',
      'UPPERCASE1!',
      'NoDigits!!',
      'NoSymbol12',
      `Aa1!${'😀'.repeat(125)}`,
    ]) {
      expect(passwordPolicy(new FormControl(value))).toEqual({ passwordPolicy: true });
    }
  });
});
