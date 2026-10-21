// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { vi } from 'vitest';
import { AccountDialog } from './account-dialog.component';
import { AuthActionsService } from '../state/auth-actions.service';
import { Subject } from 'rxjs';
import type { AuthActionResult } from '../state/auth-action-result.model';

describe('account dialog', () => {
  it('opens once, mounts forms, closes on Escape/backdrop and restores trigger focus', () => {
    const completed = new Subject<AuthActionResult>();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: AuthActionsService,
          useValue: {
            ready: signal(true),
            user: signal(null),
            loading: signal(false),
            error: signal(null),
            message: signal(null),
            clearFeedback: vi.fn(),
            actionCompleted: completed.asObservable(),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(AccountDialog);
    fixture.detectChanges();
    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('dialog');
    const show = vi.fn();
    const close = vi.fn();
    Object.defineProperty(dialog, 'showModal', { value: show });
    Object.defineProperty(dialog, 'close', { value: close });
    vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue({
      x: 100,
      y: 100,
      left: 100,
      top: 100,
      right: 400,
      bottom: 600,
      width: 300,
      height: 500,
      toJSON: () => undefined,
    });
    const trigger = document.createElement('button');
    document.body.append(trigger);
    const changes: boolean[] = [];
    fixture.componentInstance.openedChange.subscribe((open) => changes.push(open));
    fixture.componentInstance.open(trigger);
    fixture.componentInstance.open(trigger);
    fixture.detectChanges();
    expect(show).toHaveBeenCalledTimes(1);
    dialog.dispatchEvent(new Event('keydown'));
    expect(fixture.nativeElement.querySelector('app-auth-panel')).not.toBeNull();
    const controls = Array.from(dialog.querySelectorAll<HTMLElement>('button,input'));
    const first = controls[0];
    const last = controls.at(-1)!;
    const rectangles = vi
      .spyOn(HTMLElement.prototype, 'getClientRects')
      .mockReturnValue([dialog.getBoundingClientRect()] as unknown as DOMRectList);
    first.focus();
    dialog.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }),
    );
    expect(document.activeElement).toBe(last);
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(document.activeElement).toBe(first);
    controls[1].focus();
    for (const shiftKey of [false, true]) {
      dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true }));
      expect(document.activeElement).toBe(controls[1]);
    }
    dialog.focus();
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(document.activeElement).toBe(first);
    dialog.focus();
    dialog.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }),
    );
    expect(document.activeElement).toBe(last);
    rectangles.mockReturnValue([] as unknown as DOMRectList);
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(document.activeElement).toBe(dialog);
    rectangles.mockRestore();
    const password: HTMLInputElement = fixture.nativeElement.querySelector('#auth-password');
    password.value = 'Secret1!';
    password.dispatchEvent(new Event('input'));
    dialog.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 200, clientY: 200 }));
    expect(fixture.componentInstance.opened()).toBe(true);
    fixture.nativeElement.querySelector('h2').click();
    expect(fixture.componentInstance.opened()).toBe(true);
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.opened()).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(fixture.nativeElement.querySelector('app-auth-panel')).toBeNull();
    dialog.dispatchEvent(new Event('close'));
    expect(changes).toEqual([true, false]);
    fixture.componentInstance.open(trigger);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#auth-password').value).toBe('');
    dialog.dispatchEvent(new MouseEvent('click', { clientX: 1, clientY: 1 }));
    fixture.detectChanges();
    expect(fixture.componentInstance.opened()).toBe(false);
    fixture.componentInstance.open(trigger);
    fixture.detectChanges();
    dialog.dispatchEvent(new Event('cancel'));
    fixture.detectChanges();
    expect(fixture.componentInstance.opened()).toBe(false);
    expect(close).toHaveBeenCalledTimes(3);
    fixture.componentInstance.open(trigger);
    fixture.detectChanges();
    completed.next({ kind: 'error', message: 'Could not log in.' });
    fixture.detectChanges();
    expect(fixture.componentInstance.opened()).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(fixture.nativeElement.querySelector('app-auth-panel')).toBeNull();
    completed.next({ kind: 'info', message: 'Another completed action.' });
    expect(close).toHaveBeenCalledTimes(4);
    fixture.componentInstance.open(trigger);
    fixture.detectChanges();
    fixture.destroy();
    expect(close).toHaveBeenCalledTimes(5);
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });
});
