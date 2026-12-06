import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { inflateSync } from 'node:zlib';
import { parseThemeJson } from '@idv7lol/theme-schema';
import { SoftCanvas } from './soft-canvas.js';
import {
  THUMB_COLOURS,
  encodeThumbnail,
  projectFonts,
  quantize,
  renderThumbnail,
} from './thumbnail.js';
import { imagesFor } from './node.js';

const at = (cv: SoftCanvas, x: number, y: number): number[] => {
  const px = cv.toRgba();
  const o = (y * cv.width + x) * 4;
  return [px[o]!, px[o + 1]!, px[o + 2]!];
};

describe('the software canvas', () => {
  it('fills boxes, discs and strokes with the transform, clip and global alpha', () => {
    const cv = new SoftCanvas(40, 20);
    cv.fillStyle = '#ff0000';
    cv.fillRect(0, 0, 10, 10);
    cv.save();
    cv.translate(20, 10);
    cv.beginPath();
    cv.arc(0, 0, 5, 0, Math.PI * 2);
    cv.fillStyle = 'rgb(0, 255, 0)';
    cv.fill();
    cv.restore();
    cv.beginPath();
    cv.moveTo(30, 2);
    cv.lineTo(30, 18);
    cv.lineWidth = 4;
    cv.strokeStyle = '#0000ff';
    cv.stroke();
    expect(at(cv, 5, 5)).toEqual([255, 0, 0]);
    expect(at(cv, 20, 10)).toEqual([0, 255, 0]);
    expect(at(cv, 20, 2)).toEqual([0, 0, 0]);
    expect(at(cv, 30, 10)).toEqual([0, 0, 255]);
    expect(at(cv, 35, 10)).toEqual([0, 0, 0]);
    cv.save();
    cv.beginPath();
    cv.rect(0, 0, 5, 20);
    cv.clip();
    cv.globalAlpha = 0.5;
    cv.fillStyle = '#ffffff';
    cv.fillRect(0, 12, 40, 8);
    cv.restore();
    expect(at(cv, 2, 15)).toEqual([128, 128, 128]);
    expect(at(cv, 8, 15)).toEqual([0, 0, 0]);
  });

  it('draws gradients, dashes and text in the project fonts', () => {
    const cv = new SoftCanvas(100, 40, projectFonts());
    const g = cv.createLinearGradient(0, 0, 100, 0);
    g.addColorStop(0, '#000000');
    g.addColorStop(1, '#ffffff');
    cv.fillStyle = g;
    cv.fillRect(0, 0, 100, 10);
    expect(at(cv, 0, 5)[0]).toBeLessThan(5);
    expect(at(cv, 50, 5)[0]).toBeGreaterThan(110);
    expect(at(cv, 50, 5)[0]).toBeLessThan(145);
    cv.beginPath();
    cv.moveTo(0, 15);
    cv.lineTo(100, 15);
    cv.setLineDash([10, 10]);
    cv.lineWidth = 2;
    cv.strokeStyle = '#ff0000';
    cv.stroke();
    expect(at(cv, 5, 15)[0]).toBe(255);
    expect(at(cv, 15, 15)[0]).toBe(0);
    cv.setLineDash([]);
    cv.font = '700 20px "Barlow Semi Condensed", sans-serif';
    cv.fillStyle = '#ffffff';
    cv.textBaseline = 'middle';
    const w = cv.measureText('112').width;
    expect(w).toBeGreaterThan(20);
    expect(w).toBeLessThan(40);
    cv.fillText('112', 10, 30);
    const px = cv.toRgba();
    let lit = 0;
    for (let y = 20; y < 40; y++)
      for (let x = 10; x < 10 + w; x++) lit += px[(y * 100 + x) * 4]! > 128 ? 1 : 0;
    expect(lit).toBeGreaterThan(30);
  });
});

describe('theme thumbnails', () => {
  it('pictures a bundled theme as the engine draws it, in a few colours', () => {
    const file = resolve('themes/vdo-classic-m/theme.json');
    const parsed = parseThemeJson(readFileSync(file, 'utf8'));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const pic = renderThumbnail(parsed.theme, imagesFor(parsed.theme, dirname(file)), 160);
    expect([pic.width, pic.height]).toEqual([160, 60]);
    // far from black: the dials, the needles and the panels are drawn
    let bright = 0;
    for (let i = 0; i < pic.width * pic.height; i++) if (pic.rgba[i * 4]! > 60) bright++;
    expect(bright).toBeGreaterThan(pic.width * pic.height * 0.05);
    const { palette, index } = quantize(pic.rgba);
    expect(palette.length).toBeLessThanOrEqual(THUMB_COLOURS);
    expect(index.length).toBe(160 * 60);
    const file2 = encodeThumbnail(pic.width, pic.height, pic.rgba);
    expect(String.fromCharCode(...file2.slice(0, 4))).toBe('IDT1');
    const n = file2[8] || 256;
    expect(inflateSync(file2.slice(9 + n * 3)).length).toBe(160 * 60);
  });
});
