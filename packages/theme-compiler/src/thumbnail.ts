import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { deflateSync } from 'node:zlib';
import type { Theme } from '@idv7lol/theme-schema';
import {
  AnimationPlayer,
  EngineState,
  applyImageEdits,
  frameRect,
  renderTheme,
  type ImageResolver,
  type Raster,
} from '@idv7lol/theme-engine';
import { SignalBus } from '@idv7lol/vehicle-signals';
import { TrueTypeFont } from './font/ttf.js';
import { parseFontFile } from './font/woff.js';
import { SoftCanvas, type FontSource } from './soft-canvas.js';

/**
 * A real picture of a theme for the car app's theme picker: the theme drawn by the theme engine
 * (as the Studio draws it) at a calm drive, in its default palette, made small. The car's page
 * can't take pixel images where the Store's renderer draws it, so the car app draws the picture
 * as runs of one colour (apps/idv7lol/thumbs.js); here it is kept to a few colours and packed.
 *
 * File (`thumb_<theme>.wad` in the car app): "IDT1", width and height (u16 LE), the number of
 * colours n (u8, 0 means 256), n × RGB, then the colour index of every pixel, row by row,
 * deflated (zlib).
 */

/** What the car "reads" in a thumbnail: the values of the sketches (preview.ts) and the Studio's. */
export const THUMB_SAMPLE: Record<string, number | string | boolean> = {
  'vehicle.speed': 112,
  'engine.rpm': 4300,
  'transmission.gear': '4',
  'transmission.mode': 'S',
  'drive.mode': 'COMFORT',
  'fuel.level': 62,
  'fuel.volume': 40,
  'vehicle.range': 410,
  'vehicle.odometer': 48213,
  'engine.oil.temp': 96,
  'engine.coolant.temp': 90,
  'engine.boost': 0.8,
  'engine.running': true,
  'environment.outside.temp': 18.5,
  'electrical.battery.voltage': 14.1,
  'fuel.consumption.average': 7.4,
};

/** Size of a thumbnail, 16:6 like the cluster. */
export const THUMB_W = 320;
export const THUMB_H = 120;
/** Most colours a thumbnail keeps. */
export const THUMB_COLOURS = 96;

const FONT_FILES: Record<string, string> = {
  sans: 'barlow-semi-condensed',
  'sans-condensed': 'barlow-condensed',
  display: 'barlow',
};

/** The project's fonts (@fontsource Barlow faces) by CSS family list and weight. */
export function projectFonts(): FontSource {
  const require = createRequire(import.meta.url);
  const cache = new Map<string, TrueTypeFont | null>();
  return (stack, weight) => {
    const s = stack.toLowerCase();
    const name = s.includes('semi condensed')
      ? FONT_FILES.sans!
      : s.includes('barlow condensed')
        ? FONT_FILES['sans-condensed']!
        : s.includes('mono')
          ? FONT_FILES.sans!
          : s.includes('barlow')
            ? FONT_FILES.display!
            : FONT_FILES.sans!;
    const w = Math.max(100, Math.min(900, Math.round(weight / 100) * 100));
    const key = name + w;
    if (!cache.has(key)) {
      try {
        const file = require.resolve(`@fontsource/${name}/files/${name}-latin-${w}-normal.woff`);
        cache.set(key, new TrueTypeFont(parseFontFile(new Uint8Array(readFileSync(file)))));
      } catch {
        cache.set(key, null);
      }
    }
    return cache.get(key)!;
  };
}

/** The theme's pictures, decoded (node.ts imagesFor), for the engine. */
function resolverFor(
  theme: Theme,
  images: Record<string, { width: number; height: number; rgba: Uint8Array }>,
): ImageResolver {
  const cache = new Map<string, Raster>();
  return {
    get(assetId, edits, resolveColor) {
      const img = images[assetId];
      if (!img) return undefined;
      const key = assetId + JSON.stringify(edits ?? null);
      let r = cache.get(key);
      if (!r) {
        r = { width: img.width, height: img.height, data: new Uint8ClampedArray(img.rgba) };
        if (edits) {
          try {
            r = applyImageEdits(r, edits, resolveColor);
          } catch {
            /* drawn as it is */
          }
        }
        cache.set(key, r);
      }
      const anim = theme.assets[assetId]?.animation;
      return anim
        ? { image: r, width: anim.frameWidth, height: anim.frameHeight, crop: frameRect(anim, 0) }
        : { image: r, width: r.width, height: r.height };
    },
  };
}

/** Draw a theme at `width` px wide (its layout's aspect), RGBA8 over black. */
export function renderThumbnail(
  theme: Theme,
  images: Record<string, { width: number; height: number; rgba: Uint8Array }>,
  width = THUMB_W,
  fonts: FontSource = projectFonts(),
): { width: number; height: number; rgba: Uint8Array } {
  const lw = theme.layout.width;
  const lh = theme.layout.height;
  const height = Math.round((width * lh) / lw);
  // drawn twice the size, then halved: smoother edges than the rasteriser alone gives
  const cv = new SoftCanvas(width * 2, height * 2, fonts);
  const now = 20000;
  const bus = new SignalBus(() => now);
  for (const [id, v] of Object.entries(THUMB_SAMPLE)) bus.set(id, v, now);
  const state = new EngineState(bus, now);
  state.startedAt = 0;
  cv.scale((width * 2) / lw, (height * 2) / lh);
  renderTheme(cv, theme, state, new AnimationPlayer(), {
    images: resolverFor(theme, images),
    wallClock: () => new Date(2026, 0, 1, 10, 8),
  });
  const big = cv.toRgba();
  const out = new Uint8Array(width * height * 4);
  const W2 = width * 2;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      for (let c = 0; c < 4; c++) {
        const a = (y * 2 * W2 + x * 2) * 4 + c;
        out[(y * width + x) * 4 + c] = Math.round(
          (big[a]! + big[a + 4]! + big[a + W2 * 4]! + big[a + W2 * 4 + 4]!) / 4,
        );
      }
  return { width, height, rgba: out };
}

/** At most `max` colours for the pixels (median cut over 5 bits a channel). */
export function quantize(
  rgba: Uint8Array,
  max = THUMB_COLOURS,
): { palette: number[][]; index: Uint8Array } {
  const n = rgba.length >> 2;
  const key = (i: number): number =>
    ((rgba[i * 4]! >> 3) << 10) | ((rgba[i * 4 + 1]! >> 3) << 5) | (rgba[i * 4 + 2]! >> 3);
  const hist = new Map<number, number>();
  for (let i = 0; i < n; i++) hist.set(key(i), (hist.get(key(i)) ?? 0) + 1);
  const ch = (k: number, c: number): number => (k >> (10 - c * 5)) & 31;
  let boxes: number[][] = [[...hist.keys()]];
  while (boxes.length < max) {
    // split the box with the widest channel (weighted by how many pixels it holds)
    let best = -1;
    let bestScore = 0;
    let bestCh = 0;
    boxes.forEach((b, i) => {
      if (b.length < 2) return;
      let count = 0;
      for (const k of b) count += hist.get(k)!;
      for (let c = 0; c < 3; c++) {
        let lo = 31;
        let hi = 0;
        for (const k of b) {
          lo = Math.min(lo, ch(k, c));
          hi = Math.max(hi, ch(k, c));
        }
        const score = (hi - lo) * Math.sqrt(count);
        if (score > bestScore) {
          bestScore = score;
          best = i;
          bestCh = c;
        }
      }
    });
    if (best < 0) break;
    const b = boxes[best]!.sort((p, q) => ch(p, bestCh) - ch(q, bestCh));
    let total = 0;
    for (const k of b) total += hist.get(k)!;
    let acc = 0;
    let cut = 1;
    for (; cut < b.length; cut++) {
      acc += hist.get(b[cut - 1]!)!;
      if (acc >= total / 2) break;
    }
    boxes = boxes.filter((_, i) => i !== best).concat([b.slice(0, cut), b.slice(cut)]);
  }
  const palette: number[][] = [];
  const of = new Map<number, number>();
  for (const b of boxes) {
    let w = 0;
    const s = [0, 0, 0];
    for (const k of b) {
      const h = hist.get(k)!;
      w += h;
      for (let c = 0; c < 3; c++) s[c]! += (ch(k, c) * 8 + 4) * h;
    }
    for (const k of b) of.set(k, palette.length);
    palette.push(s.map((v) => Math.max(0, Math.min(255, Math.round(v / w)))));
  }
  const index = new Uint8Array(n);
  for (let i = 0; i < n; i++) index[i] = of.get(key(i))!;
  return { palette, index };
}

/** A thumbnail as the car app's file (see the top of this file). */
export function encodeThumbnail(width: number, height: number, rgba: Uint8Array): Uint8Array {
  const { palette, index } = quantize(rgba);
  const head = new Uint8Array(9 + palette.length * 3);
  head.set([0x49, 0x44, 0x54, 0x31], 0);
  head[4] = width & 255;
  head[5] = width >> 8;
  head[6] = height & 255;
  head[7] = height >> 8;
  head[8] = palette.length & 255;
  palette.forEach((p, i) => head.set(p, 9 + i * 3));
  const body = deflateSync(index, { level: 9 });
  const out = new Uint8Array(head.length + body.length);
  out.set(head, 0);
  out.set(body, head.length);
  return out;
}
