import classicReveal from '@/assets/classic-reveal.mp4.asset.json';
import classicLayers from '@/assets/classic-layers.mp4.asset.json';
import classicAssemble from '@/assets/classic-assemble.mp4.asset.json';
import classicStill from '@/assets/classic-burger.png.asset.json';
import classicMenu from '@/assets/classic-menu.png.asset.json';

export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const seg = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const ease = (t: number) => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
export const out = (t: number) => 1 - (1 - t) ** 3;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export function filmAt(progress: number, introSeconds: number) {
  const s = clamp(progress);
  if (s === 0) return { key: 'A', time: Math.min(4.2, Math.max(0, introSeconds)) };
  if (s < .3) return { key: 'B', time: s / .3 * 2 };
  if (s < .4) return { key: 'B', time: 2 + out(seg(s, .3, .4)) * 2.2 };
  if (s <= .55) return { key: 'B', time: 4.2 };
  return { key: 'C', time: seg(s, .55, .75) * 3.3 };
}
export const CLIPS = { A: classicReveal.url, B: classicLayers.url, C: classicAssemble.url };
export const STILL = classicStill.url;
export const PLATE = classicMenu.url;
