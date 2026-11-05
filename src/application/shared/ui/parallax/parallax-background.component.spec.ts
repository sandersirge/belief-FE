// AI assistance: written by Sander Sirge with Claude Code (Anthropic, Nov 2026), then reviewed and
// tested by the developer. See README.md#ai-usage.
//
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ParallaxBackground, parallaxProgress } from './parallax-background.component';

describe('parallaxProgress', () => {
  it('follows the animation ranges of both scenes', () => {
    expect(parallaxProgress(0, 1000, 3000)).toEqual({ night: 0, forest: 0, forestOpacity: 0 });
    expect(parallaxProgress(300, 1000, 3000).night).toBe(0.5);
    expect(parallaxProgress(600, 1000, 3000)).toEqual({
      night: 1,
      forest: 0.04,
      forestOpacity: 0.5,
    });
    expect(parallaxProgress(3000, 1000, 3000)).toEqual({ night: 1, forest: 1, forestOpacity: 1 });
  });

  it('finishes the forest when the page is too short to scroll through it', () => {
    expect(parallaxProgress(200, 1000, 200).forest).toBe(1);
  });
});

describe('ParallaxBackground script fallback', () => {
  /** Create the component in a browser with the given CSS support and motion preference. */
  function create(supportsTimeline: boolean, reducedMotion: boolean) {
    vi.stubGlobal('CSS', { supports: () => supportsTimeline });
    vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion }));
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0);
      return 0;
    });
    const fixture = TestBed.createComponent(ParallaxBackground);
    fixture.detectChanges();
    return fixture;
  }

  afterEach(() => vi.unstubAllGlobals());

  it('moves the layers from script when CSS cannot', () => {
    const fixture = create(false, false);
    const root: HTMLElement = fixture.nativeElement;

    expect(root.querySelector('.parallax')?.classList).toContain('scripted');
    expect(root.style.getPropertyValue('--parallax-night')).toBe('0');
  });

  it('leaves the movement to CSS when the browser supports it', () => {
    const fixture = create(true, false);
    const root: HTMLElement = fixture.nativeElement;

    expect(root.querySelector('.parallax')?.classList).not.toContain('scripted');
    expect(root.style.getPropertyValue('--parallax-night')).toBe('');
  });

  it('stays still with reduced motion', () => {
    const fixture = create(false, true);
    const root: HTMLElement = fixture.nativeElement;

    expect(root.querySelector('.parallax')?.classList).not.toContain('scripted');
  });
});

describe('ParallaxBackground', () => {
  it('stacks two decorative scenes with their layers from back to front', () => {
    const fixture = TestBed.createComponent(ParallaxBackground);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const layers = (scene: string) =>
      Array.from(root.querySelectorAll(`.${scene} img`)).map((image) => image.getAttribute('src'));

    expect(root.querySelector('.parallax')?.getAttribute('aria-hidden')).toBe('true');
    expect(layers('night')).toEqual([
      'parallax/sky.svg',
      'parallax/ridge-far.svg',
      'parallax/ridge-near.svg',
      'parallax/pines.svg',
    ]);
    expect(layers('forest')).toEqual([
      'parallax/lake.svg',
      'parallax/mist.svg',
      'parallax/shore.svg',
      'parallax/fireflies.svg',
      'parallax/front-trees.svg',
    ]);
    expect(Array.from(root.querySelectorAll('img')).every((image) => image.alt === '')).toBe(true);
  });
});
