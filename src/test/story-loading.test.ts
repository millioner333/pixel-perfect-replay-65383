import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { CLIPS, STILL, PLATE } from '@/lib/story-timeline';

describe('Eager local animation', () => {
  it('serves every animation resource from project files', () => {
    for (const path of [...Object.values(CLIPS), STILL, PLATE]) {
      expect(path).toMatch(/^\/films\//);
      expect(existsSync(`public${path}`)).toBe(true);
    }
  });
  it('requests all films before any download finishes without external scripts', () => {
    const requested: string[] = [];
    const scripts: string[] = [];
    const worker: { onmessage?: (event: unknown) => Promise<void> } = {};
    runInNewContext(readFileSync('public/film-worker.js', 'utf8'), {
      self: worker,
      importScripts: (path: string) => scripts.push(path),
      fetch: (path: string) => { requested.push(path); return new Promise(() => {}); },
    });
    void worker.onmessage?.({ data: { clips: CLIPS } });
    expect(requested).toEqual(Object.values(CLIPS));
    expect(scripts).toEqual(['/vendor/mp4box.all.min.js']);
    expect(existsSync(`public${scripts[0]}`)).toBe(true);
  });
});