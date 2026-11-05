// AI assistance: written by Sander Sirge with Claude Code (Anthropic, Nov 2026), then reviewed and
// tested by the developer. See README.md#ai-usage.
//
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SplashState } from '../../../shared/ui/splash/splash-state.service';
import {
  FeedIntro,
  INTRO_REWIND_VIEWPORTS,
  INTRO_TYPING_INTERVAL_MS,
} from './feed-intro.component';

describe('FeedIntro', () => {
  beforeEach(() => vi.useFakeTimers());

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
  });

  function setup() {
    const fixture = TestBed.createComponent(FeedIntro);
    fixture.componentRef.setInput('rows', ['Hi', 'Yo']);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const typed = () =>
      Array.from(root.querySelectorAll('span[aria-hidden="true"]')).map((row) =>
        Array.from(row.querySelectorAll('.letter.shown'))
          .map((letter) => letter.textContent)
          .join(''),
      );
    const advance = (characters: number) => {
      vi.advanceTimersByTime(characters * INTRO_TYPING_INTERVAL_MS);
      fixture.detectChanges();
    };
    return { fixture, root, typed, advance };
  }

  it('keeps the full text available and waits for the loading screen', () => {
    const { root, typed, advance } = setup();

    expect(root.querySelector('h2 .visually-hidden')?.textContent).toBe('Hi');
    expect(root.querySelector('p .visually-hidden')?.textContent).toBe('Yo');
    advance(4);
    expect(typed()[0]).toBe('');
  });

  it('reveals letters row by row, top to bottom, without a caret', () => {
    const { fixture, typed, advance } = setup();
    TestBed.inject(SplashState).visible.set(false);
    fixture.detectChanges();

    advance(1);
    expect(typed()).toEqual(['H', '']);
    advance(2);
    expect(typed()).toEqual(['Hi', 'Y']);
    advance(5);
    expect(typed()).toEqual(['Hi', 'Yo']);
    expect(fixture.nativeElement.querySelector('.caret')).toBeNull();
  });

  it('brings in the scroll arrow only after every row has appeared', () => {
    const { fixture, root, advance } = setup();
    const arrow = () => root.querySelector('.scroll-arrow')?.classList.contains('shown');
    TestBed.inject(SplashState).visible.set(false);
    fixture.detectChanges();

    expect(arrow()).toBe(false);
    advance(3);
    expect(arrow()).toBe(false);
    advance(1);
    expect(arrow()).toBe(true);
  });

  it('rewinds when scrolled away and types again on the way back', () => {
    const { fixture, typed, advance } = setup();
    TestBed.inject(SplashState).visible.set(false);
    fixture.detectChanges();
    advance(4);

    Object.defineProperty(window, 'scrollY', {
      configurable: true,
      value: window.innerHeight * INTRO_REWIND_VIEWPORTS,
    });
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    expect(typed()[0]).toBe('');

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    advance(2);
    expect(typed()).toEqual(['Hi', '']);
  });
});
