import {
  applyImageEdits,
  frameRaster,
  type ImageResolver,
  type Raster,
} from '@idv7lol/theme-engine';
import type { Theme } from '@idv7lol/theme-schema';
import { previewOf, rasterToCanvas } from './imageStore.js';

/** A thumbnail is 480 px wide for a 1920 px panel: its pictures are kept at a third of their size. */
const SCALE = 1 / 3;

async function smallRaster(data: string): Promise<Raster> {
  const img = new Image();
  img.src = data;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  return { width: c.width, height: c.height, data: ctx.getImageData(0, 0, c.width, c.height).data };
}

/**
 * The pictures of one theme for a still of it. They are kept apart from the open project's
 * (imageStore.ts): two themes may use the same picture id.
 */
export async function thumbImages(theme: Theme): Promise<ImageResolver> {
  const rasters = new Map<string, Raster>();
  for (const [id, asset] of Object.entries(theme.assets)) {
    if (!asset.data) continue;
    try {
      const full = await smallRaster(asset.data);
      const still = asset.animation ? frameRaster(full, asset.animation, 0) : full;
      rasters.set(id, previewOf(still, Math.max(64, Math.max(still.width, still.height) * SCALE)));
    } catch {
      // a picture that cannot be read is left out of the still
    }
  }
  const drawn = new Map<string, { image: HTMLCanvasElement; width: number; height: number }>();
  return {
    get(id, edits, resolveColor) {
      const raster = rasters.get(id);
      if (!raster) return undefined;
      const key = `${id}|${edits ? JSON.stringify(edits) : ''}`;
      let hit = drawn.get(key);
      if (!hit) {
        const out = edits ? applyImageEdits(raster, edits, resolveColor) : raster;
        hit = { image: rasterToCanvas(out), width: out.width, height: out.height };
        drawn.set(key, hit);
      }
      return hit;
    },
  };
}
