import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TEXT_FS } from './glsl.js';

/**
 * The text shader looks at every glyph within 0.6 line heights of its centre, wider than a glyph's
 * cell in the atlas (56/64 = 0.875 line heights). This follows sdfAt as the shader has it: unless
 * it keeps to the glyph's own cell, a wide neighbour's ink is drawn too (a faint stroke after
 * every lower-case "l", which samples the "m" next to it).
 */
const metrics = JSON.parse(
  readFileSync(new URL('../../../apps/studio/public/fonts/sans.json', import.meta.url), 'utf8'),
) as { chars: string; cellW: number; cellH: number; cols: number; rows: number };
const pixels = readFileSync(new URL('../../../apps/studio/public/fonts/sans.r8', import.meta.url));
const W = metrics.cols * metrics.cellW;
const H = metrics.rows * metrics.cellH;
const aspect = metrics.cellW / metrics.cellH;

const guard = /if\s*\(\s*abs\(g\.x\)\s*>\s*0\.5\s*\*\s*u_font_cells\.y/.test(TEXT_FS);
const window = Number(/abs\(q\.x\)\s*>\s*([0-9.]+)/.exec(TEXT_FS)?.[1]);

/** sdfAt as in the shader (nearest texel), 0..1. */
function sdfAt(code: number, gx: number, gy: number): number {
  if (guard && (Math.abs(gx) > 0.5 * aspect || gy < 0 || gy > 1)) return 0;
  const row = Math.floor(code / metrics.cols);
  const col = code - row * metrics.cols;
  const u = (col + 0.5 + gx / aspect) / metrics.cols;
  const v = (row + gy) / metrics.rows;
  const x = Math.min(W - 1, Math.max(0, Math.floor(u * W)));
  const y = Math.min(H - 1, Math.max(0, Math.floor(v * H)));
  return pixels[y * W + x]! / 255;
}

describe('text shader', () => {
  it('looks at glyphs within a window wider than their cell', () => {
    expect(window).toBeGreaterThan(0.5 * aspect);
  });

  it.each([...metrics.chars])('draws nothing of a neighbour beside "%s"', (ch) => {
    const code = metrics.chars.indexOf(ch);
    let ink = 0;
    for (let gx = 0.5 * aspect + 0.01; gx <= window; gx += 0.01)
      for (let gy = 0; gy <= 1; gy += 0.02) {
        ink = Math.max(ink, sdfAt(code, gx, gy), sdfAt(code, -gx, gy));
      }
    expect(ink).toBeLessThan(0.5);
  });
});
