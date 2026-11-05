// AI assistance: written by Sander Sirge with Claude Code (Anthropic, Nov 2026), then reviewed and
// tested by the developer. See README.md#ai-usage.
//
import { TestBed } from '@angular/core/testing';
import { ParallaxBackground } from './parallax-background.component';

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
