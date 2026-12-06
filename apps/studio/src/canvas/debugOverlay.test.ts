import { describe, expect, it } from 'vitest';
import { SignalBus } from '@idv7lol/vehicle-signals';
import { createComponent, createEmptyTheme } from '@idv7lol/theme-schema';
import { EngineState, componentCost } from '@idv7lol/theme-engine';
import { debugBoxes, debugValues } from './debugOverlay.js';

function theme() {
  const doc = createEmptyTheme({ id: 'dbg', name: 'Debug' });
  const gauge = createComponent('gauge.arc', {
    id: 'revs',
    x: 100,
    y: 50,
    width: 300,
    height: 300,
    binding: { signal: 'engine.rpm', min: 0, max: 8000 },
  });
  const group = createComponent('group', {
    id: 'g',
    x: 1000,
    y: 100,
    width: 400,
    height: 200,
    props: {
      children: [createComponent('rect', { id: 'inner', x: 10, y: 20, width: 50, height: 50 })],
    },
  });
  doc.components.push(gauge, group);
  return doc;
}

describe('debug overlay', () => {
  it('gives every component its absolute box and layer cost', () => {
    const th = theme();
    const boxes = debugBoxes(th, ['revs']);
    const revs = boxes.find((b) => b.id === 'revs')!;
    expect(revs).toMatchObject({ x: 100, y: 50, w: 300, h: 300, selected: true });
    expect(revs.layers).toBe(componentCost(th.components[0]!).layers);
    expect(revs.layers).toBeGreaterThan(0);
    const inner = boxes.find((b) => b.id === 'inner')!;
    expect(inner).toMatchObject({ x: 1010, y: 120, depth: 1, selected: false });
  });

  it('shows the live values bound to a component, raw and as drawn', () => {
    const bus = new SignalBus();
    const st = new EngineState(bus, 1000);
    bus.set('engine.rpm', 3000, 900);
    const rows = debugValues(theme().components[0]!, st);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      signal: 'engine.rpm',
      raw: '3000',
      ageMs: 100,
      valid: true,
      shown: '3000',
      target: '3000',
      stale: false,
    });
  });

  it('marks signals with no sample', () => {
    const st = new EngineState(new SignalBus(), 0);
    const rows = debugValues(theme().components[0]!, st);
    expect(rows[0]).toMatchObject({ raw: '—', ageMs: null, valid: false, shown: '—' });
  });
});
