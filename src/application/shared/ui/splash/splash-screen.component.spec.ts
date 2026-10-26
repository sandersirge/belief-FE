// AI assistance: written by Sander Sirge with Claude (Anthropic), then reviewed and tested by the
// developer. See README.md#ai-usage.
//
import { TestBed } from '@angular/core/testing';
import { SplashScreen } from './splash-screen.component';

describe('SplashScreen', () => {
  it('stays decorative and staggers each brand letter', () => {
    const fixture = TestBed.createComponent(SplashScreen);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const letters = Array.from(root.querySelectorAll<HTMLElement>('.letter'));

    expect(root.querySelector('.splash')?.getAttribute('aria-hidden')).toBe('true');
    expect(letters.map((letter) => letter.textContent).join('')).toBe('Belief Reddit');
    expect(letters[3].style.getPropertyValue('--i')).toBe('3');
    expect(root.querySelector('.slogan')?.textContent).toBe('Your beliefs, voted on.');
  });
});
