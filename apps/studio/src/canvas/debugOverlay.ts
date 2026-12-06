/**
 * The canvas debug overlay: every component's box and id, the effect layers
 * and relative weight each piece costs on the car (theme-engine cost.ts), the
 * reserved zones, and the live signal values of the selected component.
 * Drawn in layout coordinates over the preview; sizes are divided by the zoom
 * so labels stay readable.
 */
import type { Component, Theme } from '@idv7lol/theme-schema';
import {
  RENDERER_LIMITS,
  collectSignals,
  componentCost,
  drawZones,
  findComponent,
  flattenComponents,
  themeCost,
  type EngineState,
} from '@idv7lol/theme-engine';

export interface DebugBox {
  id: string;
  type: Component['type'];
  x: number;
  y: number;
  w: number;
  h: number;
  layers: number;
  weight: number;
  depth: number;
  selected: boolean;
}

export interface DebugValue {
  signal: string;
  /** Raw bus value as text, '—' when there is none. */
  raw: string;
  /** Age of the sample, ms (null when there is none). */
  ageMs: number | null;
  valid: boolean;
  /** For the component's own binding: the shown value (smoothed/predicted) and the reading. */
  shown?: string;
  target?: string;
  stale?: boolean;
}

/** Boxes of every visible component, with the layers and weight each one costs. */
export function debugBoxes(theme: Theme, selection: readonly string[]): DebugBox[] {
  const sel = new Set(selection);
  return flattenComponents(theme.components)
    .filter((f) => f.component.visible)
    .map((f) => {
      const c = f.component;
      const cost = componentCost(c);
      return {
        id: c.id,
        type: c.type,
        x: f.absX,
        y: f.absY,
        w: c.width,
        h: c.height,
        layers: cost.layers,
        weight: cost.weight,
        depth: f.depth,
        selected: sel.has(c.id),
      };
    });
}

const fmt = (v: unknown): string =>
  typeof v === 'number' ? String(Math.round(v * 100) / 100) : String(v);

/**
 * Live values of every signal a component reads (binding, conditions,
 * triggers). The binding's own row also gives the value the engine shows.
 */
export function debugValues(c: Component, state: EngineState): DebugValue[] {
  const out: DebugValue[] = [];
  for (const signal of collectSignals([c])) {
    const s = state.bus.get(signal);
    const row: DebugValue = {
      signal,
      raw: s && s.valid ? fmt(s.value) : '—',
      ageMs: s ? Math.max(0, Math.round(state.now - s.at)) : null,
      valid: !!s && s.valid,
    };
    if (c.binding && c.binding.signal === signal) {
      // its own key, so the overlay never disturbs the preview's smoothing memory
      const e = state.evaluate(`debug:${c.id}`, c.binding);
      row.shown = e.valid ? fmt(e.value) : '—';
      row.target = e.valid ? fmt(e.target) : '—';
      row.stale = e.stale;
    }
    out.push(row);
  }
  return out;
}

/** Draw the overlay; `ctx` is already in layout coordinates. */
export function drawDebugOverlay(
  ctx: CanvasRenderingContext2D,
  theme: Theme,
  selection: readonly string[],
  state: EngineState,
  zoom: number,
): void {
  const px = 1 / Math.max(zoom, 0.05);
  const font = 11 * px;
  drawZones(ctx, theme);
  ctx.save();
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.font = `600 ${font}px ui-monospace, Consolas, monospace`;
  for (const b of debugBoxes(theme, selection)) {
    ctx.strokeStyle = b.selected ? 'rgba(255,230,0,0.95)' : 'rgba(0,229,255,0.7)';
    ctx.lineWidth = (b.selected ? 2 : 1) * px;
    ctx.setLineDash(b.type === 'group' ? [4 * px, 3 * px] : []);
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    const label = `${b.id} · ${b.layers}L · w${fmt(b.weight)}`;
    const tw = ctx.measureText(label).width + 6 * px;
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(b.x, b.y, tw, font + 4 * px);
    ctx.fillStyle = b.selected ? '#ffe600' : '#00e5ff';
    ctx.fillText(label, b.x + 3 * px, b.y + 2 * px);
  }
  ctx.setLineDash([]);

  // totals, top-right of the layout
  const total = themeCost(theme);
  const head = `layers ${total.layers}/${RENDERER_LIMITS.layersPerApp} (aim ≤ ${RENDERER_LIMITS.layersRecommended}) · weight ${fmt(total.weight)}`;
  const hw = ctx.measureText(head).width + 10 * px;
  const hx = theme.layout.width - hw - 4 * px;
  ctx.fillStyle = 'rgba(0,0,0,0.8)';
  ctx.fillRect(hx, 4 * px, hw, font + 8 * px);
  ctx.fillStyle = total.overLimit ? '#ff5050' : total.overBudget ? '#ffaa00' : '#7dff9a';
  ctx.fillText(head, hx + 5 * px, 8 * px);

  // live values of the selection, under its box
  const id = selection[0];
  const c = id ? findComponent(theme.components, id) : undefined;
  const box = c ? debugBoxes(theme, [id!]).find((b) => b.id === id) : undefined;
  if (c && box) {
    const lines = debugValues(c, state).map((v) => {
      let s = `${v.signal} = ${v.raw}`;
      if (v.ageMs !== null) s += ` (${v.ageMs} ms)`;
      if (v.shown !== undefined) s += ` → shown ${v.shown} / reading ${v.target}`;
      if (v.stale) s += ' STALE';
      return s;
    });
    if (!lines.length) lines.push('no signals');
    const lh = font + 4 * px;
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 10 * px;
    const h = lines.length * lh + 6 * px;
    const x = Math.max(0, Math.min(theme.layout.width - w, box.x));
    const below = box.y + box.h + 4 * px;
    const y = below + h <= theme.layout.height ? below : Math.max(0, box.y - h - 4 * px);
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(255,230,0,0.9)';
    ctx.lineWidth = px;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#ffe600';
    lines.forEach((l, i) => ctx.fillText(l, x + 5 * px, y + 3 * px + i * lh));
  }
  ctx.restore();
}
