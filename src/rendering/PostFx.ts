import type { Filter } from 'pixi.js';
import { AdvancedBloomFilter, CRTFilter, RGBSplitFilter } from 'pixi-filters';
import type { Renderer } from './Renderer.ts';

// Synthwave post-processing applied to the game world (not the HUD): neon bloom,
// a mild chromatic-aberration split, and a toggleable CRT scanline/vignette
// pass. Honors prefers-reduced-motion by defaulting the animated CRT off.
export class PostFx {
  private renderer: Renderer;
  private bloom: AdvancedBloomFilter;
  private rgb: RGBSplitFilter;
  private crt: CRTFilter;

  private bloomEnabled = true;
  private chromaticEnabled = true;
  private crtEnabled: boolean;
  readonly reducedMotion: boolean;
  private time = 0;

  constructor(renderer: Renderer) {
    this.renderer = renderer;
    this.reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Bloom picks up bright neon against the dark field. Kept light: few blur
    // passes + half resolution so the per-frame offscreen render stays cheap at
    // high refresh rates (bloom is the most expensive filter here).
    this.bloom = new AdvancedBloomFilter({
      threshold: 0.5,
      bloomScale: 0.85,
      brightness: 1.0,
      blur: 2,
      quality: 2,
    });
    // Subtle horizontal color fringing.
    this.rgb = new RGBSplitFilter({ red: { x: -1, y: 0 }, green: { x: 0, y: 0 }, blue: { x: 1, y: 0 } });
    // Flat scanlines + light vignette (no curvature, to avoid revealing the
    // letterbox edges through the playfield mask).
    this.crt = new CRTFilter({
      curvature: 0,
      lineWidth: 2.2,
      lineContrast: 0.08,
      noise: 0,
      vignetting: 0.3,
      vignettingAlpha: 0.35,
    });

    // Render the filters at half resolution — a big fill-rate win for a minor
    // softness that suits the synthwave look anyway.
    this.bloom.resolution = 0.5;
    this.rgb.resolution = 0.5;
    this.crt.resolution = 0.5;

    this.crtEnabled = !this.reducedMotion;
    this.apply();
  }

  // Animate CRT noise/scanlines (skipped under reduced motion).
  update(dt: number): void {
    if (this.reducedMotion || !this.crtEnabled) return;
    this.time += dt;
    this.crt.time = this.time * 8;
  }

  toggleBloom(): void {
    this.bloomEnabled = !this.bloomEnabled;
    this.apply();
  }

  toggleCrt(): void {
    this.crtEnabled = !this.crtEnabled;
    this.apply();
  }

  get bloomOn(): boolean {
    return this.bloomEnabled;
  }

  get crtOn(): boolean {
    return this.crtEnabled;
  }

  private apply(): void {
    const filters: Filter[] = [];
    if (this.bloomEnabled) filters.push(this.bloom);
    if (this.chromaticEnabled) filters.push(this.rgb);
    if (this.crtEnabled) filters.push(this.crt);
    this.renderer.worldLayer.filters = filters;
  }
}
