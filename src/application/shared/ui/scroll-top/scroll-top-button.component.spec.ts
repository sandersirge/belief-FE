// AI assistance: written by Sander Sirge with Claude Code (Anthropic, Nov 2026), then reviewed and
// tested by the developer. See README.md#ai-usage.
//
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ScrollTopButton } from './scroll-top-button.component';

describe('ScrollTopButton', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
  });

  it('appears after the first scene and scrolls back to the top', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(ScrollTopButton);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('button')).toBeNull();

    Object.defineProperty(window, 'scrollY', { configurable: true, value: window.innerHeight });
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    const button = root.querySelector('button')!;
    expect(button.getAttribute('aria-label')).toBe('Scroll to top');

    button.click();
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    expect(root.querySelector('button')).toBeNull();
  });
});
