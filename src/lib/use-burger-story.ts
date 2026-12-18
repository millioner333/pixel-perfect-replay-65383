import { useEffect, useRef, useState } from 'react';
import { CLIPS, STILL, clamp, ease, filmAt, lerp, out, seg, smooth } from './story-timeline';

type Frame = CanvasImageSource;
export function useBurgerStory() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let disposed = false, raf = 0, introStart = 0, introDone = false, lastProgress = 0;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cv = stage.querySelector('canvas')!;
    const ctx = cv.getContext('2d')!;
    const plate = stage.querySelector<HTMLImageElement>('#plate')!;
    const scratch = document.createElement('canvas');
    scratch.width = 1600; scratch.height = 900;
    const sc = scratch.getContext('2d')!;
    const blobs = new Map<string, Blob>();
    const bitmaps = new Map<string, ImageBitmap>();
    const pending = new Set<string>();
    const lastIndex: Record<string, number> = { A: -1, B: -1, C: -1 };
    const videos = new Map<string, HTMLVideoElement>();
    let lastFrame: Frame | null = null;
    const still = new Image(); still.crossOrigin = 'anonymous'; still.src = STILL;
    still.onload = () => { if (!lastFrame) lastFrame = still; };
    const worker = new Worker('/film-worker.js');
    const fallback = (key: string) => {
      if (videos.has(key)) return;
      const url = CLIPS[key as keyof typeof CLIPS];
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous'; video.muted = true; video.playsInline = true; video.preload = 'auto'; video.src = url;
      videos.set(key, video); video.load();
      if (key === 'A' && !introStart) introStart = performance.now();
    };
    const startNext = (key: string) => {
      if (key === 'A') { if (!introStart) introStart = performance.now(); worker.postMessage({ key: 'B', url: CLIPS.B }); }
      if (key === 'B') worker.postMessage({ key: 'C', url: CLIPS.C });
    };
    worker.onmessage = ({ data }: MessageEvent<{ key: string; i?: number; blob?: Blob; done?: boolean; error?: string }>) => {
      if (disposed) return;
      if (data.blob && data.i !== undefined) { blobs.set(`${data.key}:${data.i}`, data.blob); lastIndex[data.key] = Math.max(lastIndex[data.key] ?? -1, data.i); }
      if (data.done) stage.dataset[`decoded${data.key}`] = 'true';
      if (data.done || data.error) { if (data.error) fallback(data.key); startNext(data.key); }
    };
    worker.onerror = () => { for (const key of ['A', 'B', 'C']) fallback(key); };
    worker.postMessage({ key: 'A', url: CLIPS.A });
    const giveUp = window.setTimeout(() => { if (!introStart) { fallback('A'); startNext('A'); } }, 15000);
    const getFrame = (key: string, i: number): Frame | null => {
      const indexWanted = i;
      i = Math.min(i, lastIndex[key] ?? -1);
      for (; i >= 0; i--) {
        const id = `${key}:${i}`;
        const bitmap = bitmaps.get(id);
        if (bitmap) { stage.dataset['renderedFrame'] = id; bitmaps.delete(id); bitmaps.set(id, bitmap); return bitmap; }
        const blob = blobs.get(id);
        if (blob && !pending.has(id) && i === Math.min(indexWanted, lastIndex[key] ?? -1)) {
          pending.add(id);
          void createImageBitmap(blob).then(b => {
            pending.delete(id);
            if (disposed) { b.close(); return; }
            bitmaps.set(id, b);
            while (bitmaps.size > 60) { const oldest = bitmaps.keys().next().value; if (!oldest) break; bitmaps.get(oldest)?.close(); bitmaps.delete(oldest); }
          });
        }
        // Request the desired compressed frame, but use the nearest resident frame now.
      }
      const video = videos.get(key);
      if (video && video.readyState >= 2) return video;
      return null;
    };
    const show = (selector: string, alpha: number, y = 0) => {
      const el = stage.querySelector<HTMLElement>(selector);
      if (!el) return;
      el.style.opacity = String(alpha); el.style.visibility = alpha < .001 ? 'hidden' : 'visible'; el.style.transform = selector === '#dash' ? `translate(-50%, ${y}px)` : `translateY(${y}px)`;
    };
    let lenis: { raf: (t: number) => void; destroy: () => void; scrollTo: (v: number, options?: { duration: number }) => void } | null = null;
    void import('lenis').then(({ default: Lenis }) => { if (!disposed && !reduced) lenis = new Lenis({ duration: 1.35, easing: t => Math.min(1, 1.001 - 2 ** (-10 * t)), smoothWheel: true }); });
    const arrowClick = (event: Event) => {
      const button = (event.target as Element).closest<HTMLButtonElement>('[data-progress]');
      if (!button) return;
      const target = Number(button.dataset['progress']) * stage.clientHeight * (innerWidth <= 820 ? 5.2 : 6);
      if (lenis) lenis.scrollTo(target, { duration: 1.2 }); else window.scrollTo({ top: target, behavior: reduced ? 'instant' : 'smooth' });
    };
    stage.addEventListener('click', arrowClick);
    void document.fonts.ready.then(() => {
      if (disposed) return;
      stage.querySelectorAll<HTMLElement>('.reveal').forEach((el, i) => {
        if (reduced) el.style.opacity = '1';
        else el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 1000, delay: 150 + i * 80, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
      });
    });
    const failsafe = window.setTimeout(() => stage.querySelectorAll<HTMLElement>('.reveal').forEach(el => el.style.opacity = '1'), 2600);
    setReady(true);
    const draw = (now: number) => {
      if (disposed) return;
      lenis?.raf(now);
      const W = stage.clientWidth, H = stage.clientHeight, mobile = W <= 820, u = mobile ? 1 : Math.min(W / 1440, H / 810);
      stage.style.setProperty('--u', `${u}px`);
      stage.parentElement!.style.height = `${H * (mobile ? 6.2 : 7)}px`;
      const s = clamp(window.scrollY / (H * (mobile ? 5.2 : 6)));
      stage.dataset['progress'] = s.toFixed(4);
      if (s > 0) introDone = true;
      const film = filmAt(s, reduced || introDone ? 4.2 : introStart ? (now - introStart) / 1000 : 0);
      stage.dataset['clip'] = film.key; stage.dataset['time'] = film.time.toFixed(3);
      const index = Math.min(105, Math.floor(film.time * 25));
      const direction = s >= lastProgress ? 1 : -1; lastProgress = s;
      for (let j = -3; j <= 8; j++) {
        const n = index + j * direction;
        if (n < 0 || n > 105) continue;
        const id = `${film.key}:${n}`, blob = blobs.get(id);
        if (blob && !bitmaps.has(id) && !pending.has(id)) {
          pending.add(id); void createImageBitmap(blob).then(b => { pending.delete(id); if (disposed) b.close(); else { bitmaps.set(id, b); while (bitmaps.size > 60) { const id = bitmaps.keys().next().value; if (!id) break; bitmaps.get(id)?.close(); bitmaps.delete(id); } } });
        }
      }
      const video = videos.get(film.key);
      if (video && !video.seeking && Math.abs(video.currentTime - film.time) > .025 && video.readyState >= 2) video.currentTime = Math.min(film.time, video.duration - .04);
      const current = getFrame(film.key, index); if (current) lastFrame = current;
      const next = bitmaps.get(`${film.key}:${index + 1}`);
      const dpr = Math.min(devicePixelRatio, 2);
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      const k2 = ease(seg(s, .02, .14));
      let fw = mobile ? 1.8 * W * lerp(Math.min(1, H / 844), 1, k2) : lerp(1171, 1241, k2) * u;
      let fh = fw * 9 / 16;
      let x = mobile ? lerp(.5, .385, k2) * W - .485 * fw : W / 2 + lerp(4, -16, k2) * u - lerp(.492, .48, k2) * fw;
      let y = mobile ? lerp(H < 700 ? .49 : .5, .53, k2) * H - .5 * fh : H / 2 + lerp(-368, -308, k2) * u;
      const pw = mobile ? 1.04 * W : 1440 * u, ph = pw * 9 / 16, px = (W - pw) / 2;
      const copyBottom = stage.querySelector('#s3t')!.getBoundingClientRect().height + 84;
      const py = mobile ? (copyBottom + 24 + H - 70 - ph) / 2 : H / 2 - 405 * u;
      Object.assign(plate.style, { width: `${pw}px`, height: `${ph}px`, left: `${px}px`, top: `${py}px`, opacity: String(smooth(seg(s, .765, .845))) });
      const land = ease(seg(s, .75, .85));
      if (lastFrame) {
        sc.globalCompositeOperation = 'source-over'; sc.globalAlpha = 1; sc.clearRect(0, 0, 1600, 900); sc.drawImage(lastFrame, 0, 0, 1600, 900);
        if (next) { sc.globalAlpha = film.time * 25 % 1; sc.drawImage(next, 0, 0, 1600, 900); sc.globalAlpha = 1; }
        if (film.key !== 'A' && film.time < .5) {
          const previous = getFrame(film.key === 'B' ? 'A' : 'B', 105);
          if (previous) { sc.globalAlpha = 1 - smooth(seg(film.time, 0, .5)); sc.drawImage(previous, 0, 0, 1600, 900); sc.globalAlpha = 1; }
        }
        if (land > 0) {
          const k = .151 * pw / (.40 * fw);
          const cx = lerp(x + .493 * fw, px + .4155 * pw, land);
          const cy = lerp(y + .53 * fh, py + .808 * ph - (.846 - .53) * fh * k, land);
          fw *= lerp(1, k, land); fh = fw * 9 / 16; x = cx - .493 * fw; y = cy - .53 * fh;
          const radius = lerp(3, 1, clamp(land * 3));
          sc.save(); sc.translate(.493 * 1600, .53 * 900); sc.scale(.24 * 1600 * radius, .36 * 900 * radius);
          const gradient = sc.createRadialGradient(0, 0, .8, 0, 0, 1); gradient.addColorStop(0, 'rgba(0,0,0,1)'); gradient.addColorStop(1, 'rgba(0,0,0,0)');
          sc.globalCompositeOperation = 'destination-in'; sc.fillStyle = gradient; sc.fillRect(-10, -10, 20, 20); sc.restore(); sc.globalCompositeOperation = 'source-over';
          ctx.drawImage(scratch, x, y, fw, fh);
        } else {
          ctx.fillStyle = '#110E09'; ctx.fillRect(0, 0, W, H); ctx.drawImage(scratch, x, y, fw, fh);
          if (y > 0) ctx.drawImage(scratch, 0, 0, 1600, 2, x, 0, fw, y + 1);
          const feather = Math.max(40, fw * .04);
          const fade = (x1: number, y1: number, x2: number, y2: number, rx: number, ry: number, rw: number, rh: number) => { const g = ctx.createLinearGradient(x1, y1, x2, y2); g.addColorStop(0, '#110E09'); g.addColorStop(1, 'rgba(17,14,9,0)'); ctx.fillStyle = g; ctx.fillRect(rx, ry, rw, rh); };
          fade(x, 0, x + feather, 0, x, 0, feather, H); fade(x + fw, 0, x + fw - feather, 0, x + fw - feather, 0, feather, H); fade(0, y + fh, 0, y + fh - feather, x, y + fh - feather, fw, feather);
        }
      }
      show('#s1a', 1 - smooth(seg(s, .02, .085)), -seg(s, 0, .1) * 60 * u); show('#s1b', 1 - smooth(seg(s, .02, .085)), -seg(s, 0, .1) * 60 * u);
      show('#s2t', smooth(seg(s, .06, .12)) * (1 - smooth(seg(s, .60, .72))), (1 - out(seg(s, .06, .13))) * 26 * u - ease(seg(s, .60, .72)) * .28 * H);
      const points = [[.65, .19], [.65, .40], [.65, .62], [.65, .85]];
      const desktop = [[898, 229], [898, 376], [898, 529], [898, 690]];
      stage.querySelectorAll<HTMLElement>('.lab').forEach((el, i) => {
        const p = points[i]!, d = desktop[i]!;
        const lx = mobile ? Math.min(x + p[0]! * fw + 7, .61 * W) : W / 2 + (d[0]! - 720) * u;
        const ly = mobile ? y + p[1]! * fh : H / 2 + (d[1]! - 405) * u;
        Object.assign(el.style, { left: `${lx}px`, top: `${ly}px` });
        const a = seg(s, .36 + .012 * i, .4 + .012 * i);
        show(`#lab${i}`, smooth(a) * (1 - smooth(seg(s, .555, .585))));
        el.querySelector<HTMLElement>('.leader')!.style.width = `${Math.max(mobile ? 14 : 3, (mobile ? .655 * W - lx : (960 - d[0]!) * u)) * lerp(.2, 1, out(a))}px`;
      });
      show('#arrows', smooth(seg(s, .1, .14)) * (1 - smooth(seg(s, .58, .66)))); show('#dash', 1 - smooth(seg(s, .68, .76)));
      stage.querySelectorAll('.dash-bar').forEach((el, i) => el.classList.toggle('active', i === (s < .08 ? 0 : 1)));
      show('#s3t', smooth(seg(s, .8, .88)), (1 - out(seg(s, .8, .88))) * 30 * u);
      const tags = [[.0993, .479], [.268, .421], [.4174, .57], [.568, .321], [.72, .509], [.8917, .396]];
      stage.querySelectorAll<HTMLElement>('.tag').forEach((el, i) => {
        const t = tags[i]!, a = seg(s, .83 + .01 * i, .89 + .01 * i);
        el.style.left = `${px + t[0]! * pw}px`; el.style.top = `${py + t[1]! * ph}px`;
        el.style.opacity = String(smooth(a)); el.style.visibility = a === 0 ? 'hidden' : 'visible'; el.style.transform = `translate(-50%, calc(-50% + ${(1 - out(a)) * 10}px))`;
      });
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { disposed = true; cancelAnimationFrame(raf); clearTimeout(giveUp); clearTimeout(failsafe); worker.terminate(); lenis?.destroy(); stage.removeEventListener('click', arrowClick); bitmaps.forEach(b => b.close()); videos.forEach(v => { v.removeAttribute('src'); v.load(); }); };
  }, []);
  return { stageRef, ready };
}
