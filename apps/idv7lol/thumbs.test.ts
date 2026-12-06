import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { existsSync, mkdtempSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodeThumbnail } from '../../packages/theme-compiler/src/thumbnail.js';

const require = createRequire(import.meta.url);
// The car app is CommonJS for Node 8; load it, and the kit's own canvas, as the head unit would.
interface Pic {
  w: number;
  h: number;
  colours: number[][];
  under: number;
  boxes: number[][];
}
const thumbs = require('./thumbs.js') as {
  decode(buf: Buffer): { w: number; h: number; colours: number[][]; index: Buffer };
  boxesOf(t: object): Pic;
  library(dir: string, log?: object): { get(file: string): Pic | null };
  draw(cv: object, t: Pic, x: number, y: number, w: number): number;
};
const { Canvas } = require('../../kit/runtime/canvas.js') as {
  Canvas: new (w: number, h: number) => { d: Uint8Array; w: number };
};
const { Recorder, play } = require('../../kit/runtime/record.js') as {
  Recorder: new (
    w: number,
    h: number,
  ) => { words(): Uint32Array; n: number; layersUsed?: Set<number> };
  play(words: Uint32Array, cv: object): void;
};
const G = require('../../kit/runtime/gauges.js') as { layer: (...a: unknown[]) => unknown };
const kitThemes = require('../../kit/runtime/themes.js') as { theme(id?: string): object };
const page = require('./page.js') as {
  drawPreview(
    cv: object,
    theme: object,
    pid: string,
    x: number,
    y: number,
    w: number,
    pic?: Pic | null,
    layer?: unknown,
  ): number;
  stateOf(s: Record<string, unknown>): { tone: string; label: string; detail: string };
  tryAt(x: number, y: number): boolean;
  TRY: { x: number; y: number; w: number; h: number };
  themesPage(cv: object, t: object, m: object): void;
};
const index = require('./themes_index.js') as {
  themes: Array<{ id: string; module: string; thumb?: string }>;
};

const HERE = fileURLToPath(new URL('.', import.meta.url));

/** A test picture: a dark background, a red bar, a green square and a soft ramp. */
function picture(w: number, h: number): Uint8Array {
  const px = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      const c =
        y >= 2 && y < 4
          ? [240, 20, 20]
          : x >= 10 && x < 14 && y >= 6 && y < 10
            ? [20, 220, 60]
            : y >= 12
              ? [x * 8, x * 8, x * 8]
              : [8, 10, 14];
      px.set([c[0]!, c[1]!, c[2]!, 255], o);
    }
  return px;
}

describe('theme pictures (thumb_<theme>.wad)', () => {
  it('reads what the build writes and draws it back pixel for pixel', () => {
    const w = 24;
    const h = 16;
    const t = thumbs.decode(Buffer.from(encodeThumbnail(w, h, picture(w, h))));
    expect([t.w, t.h, t.index.length]).toEqual([w, h, w * h]);
    const pic = thumbs.boxesOf(t);
    // one box for the commonest colour under it all, then far fewer boxes than pixels
    const under = pic.colours[pic.under]!;
    expect(Math.max(...under.slice(0, 3))).toBeLessThan(24);
    expect(pic.boxes.length).toBeLessThan(w * 6);
    const cv = new Canvas(w, h);
    thumbs.draw(cv, pic, 0, 0, w);
    for (let i = 0; i < w * h; i++) {
      const c = pic.colours[t.index[i]!]!;
      expect([cv.d[i * 4], cv.d[i * 4 + 1], cv.d[i * 4 + 2]]).toEqual(c.slice(0, 3));
    }
    // the red bar is one box two rows high
    expect(pic.boxes.some((b) => b[0] === 0 && b[1] === 2 && b[2] === w && b[3] === 2)).toBe(true);
  });

  it('refuses a damaged file, and the page shows the sketch for it', () => {
    expect(() => thumbs.decode(Buffer.from('nope'))).toThrow();
    const good = Buffer.from(encodeThumbnail(8, 3, picture(8, 3)));
    expect(() => thumbs.decode(good.slice(0, good.length - 4))).toThrow();
    const dir = mkdtempSync(join(tmpdir(), 'idv7lol-thumb-'));
    writeFileSync(join(dir, 'thumb_bad.wad'), Buffer.from('IDT1garbage'));
    const warned: string[] = [];
    const lib = thumbs.library(dir, { warn: (s: string) => warned.push(s) });
    expect(lib.get('thumb_bad.wad')).toBeNull();
    expect(lib.get('thumb_missing.wad')).toBeNull();
    expect(lib.get('thumb_bad.wad')).toBeNull();
    expect(warned).toHaveLength(2); // once a file
  });

  it('is there for every bundled theme, and small', () => {
    const lib = thumbs.library(HERE);
    let bytes = 0;
    for (const e of index.themes) {
      expect(e.thumb, e.id).toBeTruthy();
      expect(existsSync(join(HERE, e.thumb!))).toBe(true);
      const pic = lib.get(e.thumb!);
      expect(pic, e.id).not.toBeNull();
      expect(pic!.w / pic!.h).toBeCloseTo(1920 / 720, 1);
      // a layer the renderer draws once: a few thousand boxes at most
      expect(pic!.boxes.length).toBeLessThan(12000);
      bytes += statSync(join(HERE, e.thumb!)).size;
    }
    expect(bytes).toBeLessThan(160 * 1024);
  });

  it('is recorded once as a layer the page places, or drawn as it is', () => {
    const e = index.themes[0]!;
    const theme = require('./' + e.module) as object;
    const pic = thumbs.library(HERE).get(e.thumb!)!;
    const rec = new Recorder(1600, 520);
    const h = page.drawPreview(rec, theme, 'x', 10, 20, 300, pic, G.layer);
    expect(h).toBe(113);
    expect(rec.n).toBe(4); // one LAYER op
    const again = new Recorder(1600, 520);
    page.drawPreview(again, theme, 'x', 10, 20, 300, pic, G.layer);
    expect([...again.layersUsed!]).toEqual([...rec.layersUsed!]);
    // without the kit's layers: the boxes themselves
    const flat = new Recorder(1600, 520);
    page.drawPreview(flat, theme, 'x', 10, 20, 300, pic);
    expect(flat.n).toBeGreaterThan(100);
    const cv = new Canvas(1600, 520);
    play(flat.words(), cv);
  });
});

describe('the Themes tab and the status line', () => {
  it('says in plain words why nothing is drawn', () => {
    const base = { showing: true, connected: true, shown: false, theme: 'Neon', palette: 'p' };
    expect(page.stateOf({ ...base, showing: false }).label).toBe('Off');
    expect(page.stateOf({ ...base, stopAll: true }).label).toBe('Stopped by Stop all');
    expect(page.stateOf({ ...base, factory: 'Sport' })).toMatchObject({
      label: 'BMW original',
      tone: 'off',
    });
    expect(page.stateOf({ ...base, factory: 'Sport' }).detail).toMatch(/Sport mode/);
    expect(page.stateOf({ ...base, connected: false }).label).toBe('Renderer not connected');
    expect(page.stateOf({ ...base, failed: true }).label).toBe('Layout failed');
    expect(page.stateOf({ ...base, hold: 'drop' }).detail).toMatch(/switched off/);
    expect(page.stateOf({ ...base, hold: 'wait' }).detail).toMatch(/switching on/);
    expect(page.stateOf({ ...base }).detail).toMatch(/No live signals/);
    expect(
      page.stateOf({
        ...base,
        shown: true,
        loadError: 'kb-neon could not be loaded (x); Neon shows.',
      }),
    ).toMatchObject({ tone: 'bad', label: 'Theme failed to load' });
    // a trial shows with Show off, and with BMW original for the mode
    expect(
      page.stateOf({
        ...base,
        showing: false,
        factory: 'Sport',
        shown: true,
        trying: 'GT3',
        tryLeft: 7,
      }).label,
    ).toBe('Trying GT3 (7 s)');
    expect(page.stateOf({ ...base, showing: false, trying: 'GT3', tryLeft: 7 }).detail).toMatch(
      /^Trying GT3: /,
    );
    expect(
      page.stateOf({ ...base, shown: true, waiting: { mode: 'Sport', inS: 4 } }).detail,
    ).toMatch(/Sport mode counts in 4 s/);
  });

  it('has a Try 10 s button a finger or the controller can press', () => {
    const targets: string[] = [];
    const rec = new Recorder(1600, 520) as unknown as Record<string, unknown>;
    const realTarget = (rec.target as (...a: unknown[]) => unknown).bind(rec);
    rec.target = (...a: unknown[]) => {
      targets.push(String(a[5]));
      return realTarget(...a);
    };
    const e = index.themes[0]!;
    const theme = require('./' + e.module) as { paletteSelection: { default: string } };
    const it0 = { theme, palette: theme.paletteSelection.default, pic: null };
    page.themesPage(rec, kitThemes.theme(), {
      themes: [it0, it0, it0],
      state: page.stateOf({
        showing: true,
        connected: true,
        shown: true,
        theme: 'x',
        palette: 'y',
      }),
      layers: 3,
      paletteName: 'p',
      count: 3,
      at: 1,
      dx: 0,
      go: () => 0,
      tryLabel: 'Try 10 s',
      tryOk: true,
      tryIt: () => 0,
    });
    expect(targets).toContain('theme-try');
    const b = page.TRY;
    expect(page.tryAt(b.x + 5, b.y + 5)).toBe(true);
    expect(page.tryAt(b.x - 5, b.y + 5)).toBe(false);
  });
});
