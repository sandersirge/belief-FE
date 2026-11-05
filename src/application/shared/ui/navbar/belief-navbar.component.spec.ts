// AI assistance: written by Sander Sirge with Claude Code (Anthropic, Nov 2026), then reviewed and
// tested by the developer. See README.md#ai-usage.
//
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { BeliefNavbar } from './belief-navbar.component';

describe('BeliefNavbar', () => {
  it('moves the logo glow to the cursor, relative to the logo', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(BeliefNavbar);
    fixture.detectChanges();
    const logo: HTMLElement = fixture.nativeElement.querySelector('h1 .brand');
    vi.spyOn(logo, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      top: 10,
    } as DOMRect);

    logo.dispatchEvent(new MouseEvent('pointermove', { clientX: 130, clientY: 25 }));

    expect(logo.textContent).toBe('Belief Reddit');
    expect(logo.style.getPropertyValue('--glow-x')).toBe('30px');
    expect(logo.style.getPropertyValue('--glow-y')).toBe('15px');
  });
});
