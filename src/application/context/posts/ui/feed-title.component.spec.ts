// AI assistance: written by Sander Sirge with Claude Code (Anthropic, Nov 2026), then reviewed and
// tested by the developer. See README.md#ai-usage.
//
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FEED_TITLE_ROOT_MARGIN, FeedTitle } from './feed-title.component';

describe('FeedTitle', () => {
  /** Create the title with a stub observer, returning a way to report position changes. */
  async function setUp() {
    let report: (isIntersecting: boolean, top: number) => void = () => undefined;
    const disconnect = vi.fn();
    const init = vi.fn();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback, options: IntersectionObserverInit) {
          init(options);
          report = (isIntersecting, top) =>
            callback(
              [{ isIntersecting, boundingClientRect: { top } } as IntersectionObserverEntry],
              this as unknown as IntersectionObserver,
            );
        }
        observe = vi.fn();
        disconnect = disconnect;
      },
    );
    const fixture = TestBed.createComponent(FeedTitle);
    await fixture.whenStable();
    const heading = () => fixture.nativeElement.querySelector('h2') as HTMLElement;
    const move = async (isIntersecting: boolean, top: number) => {
      report(isIntersecting, top);
      await fixture.whenStable();
    };
    return { fixture, heading, move, disconnect, init };
  }

  afterEach(() => vi.unstubAllGlobals());

  it('stays hidden until the title has scrolled far enough into view', async () => {
    const { heading, move, init } = await setUp();

    expect(init).toHaveBeenCalledWith({ rootMargin: FEED_TITLE_ROOT_MARGIN });
    expect(heading().textContent).toBe('Your Feed');
    expect(heading().classList).not.toContain('shown');

    await move(true, 700);
    expect(heading().classList).toContain('shown');
  });

  it('stays shown above the viewport and resets once the page returns above it', async () => {
    const { heading, move } = await setUp();
    await move(true, 700);

    await move(false, -100);
    expect(heading().classList).toContain('shown');

    await move(false, 1000);
    expect(heading().classList).not.toContain('shown');
  });

  it('stops watching when destroyed', async () => {
    const { fixture, disconnect } = await setUp();
    fixture.destroy();
    expect(disconnect).toHaveBeenCalled();
  });

  it('shows the title when the browser cannot report its position', async () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const fixture = TestBed.createComponent(FeedTitle);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h2').classList).toContain('shown');
  });
});
