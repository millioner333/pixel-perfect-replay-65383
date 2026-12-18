import { describe, expect, it } from 'vitest';
import { filmAt } from '@/lib/story-timeline';
describe('Burger film rules', () => {
  it('plays the intro then holds the last frame', () => {
    expect(filmAt(0, 1.2)).toEqual({ key: 'A', time: 1.2 });
    expect(filmAt(0, 9)).toEqual({ key: 'A', time: 4.2 });
  });
  it('scrubs the bottle then holds exploded layers', () => {
    expect(filmAt(.15, 0)).toEqual({ key: 'B', time: 1 });
    expect(filmAt(.3, 0)).toEqual({ key: 'B', time: 2 });
    expect(filmAt(.5, 0)).toEqual({ key: 'B', time: 4.2 });
  });
  it('never shows the cheese un-pouring tail', () => {
    for (const s of [.75, .8, .85, 1, 2]) expect(filmAt(s, 0)).toEqual({ key: 'C', time: 3.3 });
  });
  it('reverses to the same frames independent of direction', () => {
    const values = [.1, .35, .48, .65, .9];
    const forward = values.map(s => filmAt(s, 4.2));
    const backward = [...values].reverse().map(s => filmAt(s, 4.2)).reverse();
    expect(backward).toEqual(forward);
    expect(filmAt(.65, 0).time).toBeCloseTo(1.65);
  });
});
