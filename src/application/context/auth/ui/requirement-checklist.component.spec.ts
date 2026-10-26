// AI assistance: written by Sander Sirge with Claude (Anthropic), then reviewed and tested by the
// developer. See README.md#ai-usage.
//
import { TestBed } from '@angular/core/testing';
import { RequirementChecklist } from './requirement-checklist.component';
import { PASSWORD_REQUIREMENTS } from '../domain/credential-requirements';

describe('RequirementChecklist', () => {
  it('ticks satisfied rules and reports progress as the value changes', () => {
    const fixture = TestBed.createComponent(RequirementChecklist);
    fixture.componentRef.setInput('requirements', PASSWORD_REQUIREMENTS);
    fixture.componentRef.setInput('label', 'Password');
    fixture.componentRef.setInput('listId', 'password-policy');
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const progress = root.querySelector<HTMLElement>('[role="progressbar"]')!;
    const fill = root.querySelector<HTMLElement>('.fill')!;

    expect(progress.getAttribute('aria-label')).toBe('Password requirements met');
    expect(progress.getAttribute('aria-valuemax')).toBe('5');
    expect(progress.getAttribute('aria-valuenow')).toBe('0');
    expect(root.querySelector('ul')?.id).toBe('password-policy');
    expect(root.querySelectorAll('li.met')).toHaveLength(0);

    fixture.componentRef.setInput('value', 'abcD');
    fixture.detectChanges();
    expect(progress.getAttribute('aria-valuenow')).toBe('2');
    expect(progress.classList).toContain('partial');
    expect(fill.style.width).toBe('40%');
    expect(root.querySelectorAll('li.met')).toHaveLength(2);
    expect(root.textContent).toContain('A lowercase letter (met)');
    expect(root.textContent).toContain('A symbol (not met)');

    fixture.componentRef.setInput('value', 'abcD123!');
    fixture.detectChanges();
    expect(progress.getAttribute('aria-valuenow')).toBe('5');
    expect(progress.classList).toContain('complete');
    expect(fill.style.width).toBe('100%');
    expect(Array.from(root.querySelectorAll('.mark')).map((mark) => mark.textContent)).toEqual(
      Array(5).fill('✓'),
    );
  });
});
