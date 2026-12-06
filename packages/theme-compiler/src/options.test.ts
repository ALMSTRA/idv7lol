import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  createComponent,
  createEmptyTheme,
  type Theme,
  type ThemeOptionInput,
} from '@idv7lol/theme-schema';
import { compileTheme, validateTheme } from './index.js';

function doc(options: ThemeOptionInput[]): unknown {
  const t: Theme = {
    ...createEmptyTheme({ id: 'opts', name: 'Options' }),
    components: [
      createComponent('value.digital', {
        id: 'panel',
        x: 700,
        y: 200,
        binding: { signal: 'engine.oil.temp' },
        props: { unit: 'celsius', label: 'Oil', zones: [{ from: 130, to: 200, color: '$danger' }] },
      }),
      createComponent('gauge.bar', { id: 'bar', x: 700, y: 400 }),
      createComponent('rect', { id: 'deco', x: 1100, y: 200, props: { fill: '$accent' } }),
    ],
  };
  return JSON.parse(JSON.stringify({ ...t, options }));
}

const SLOT: ThemeOptionInput = {
  id: 'panel-slot',
  label: 'Panel',
  kind: 'slot',
  targets: ['panel'],
  values: [
    { id: 'engine.oil.temp', label: 'Oil', signal: 'engine.oil.temp' },
    {
      id: 'engine.intake.temp',
      label: 'Intake',
      signal: 'engine.intake.temp',
      set: [{ component: 'panel', set: { 'props.zones': [] } }],
    },
    { id: 'engine.boost', label: 'Boost', signal: 'engine.boost' },
  ],
};
const COLOUR: ThemeOptionInput = {
  id: 'colour',
  label: 'Colour',
  values: [
    { id: 'palette', label: 'Palette' },
    { id: 'amber', label: 'Amber', colors: { accent: '#ffb020' } },
    { id: 'faded', label: 'Faded', set: [{ component: 'deco', set: { opacity: 0.25 } }] },
  ],
};

describe('options inside a theme: validation', () => {
  it('accepts options that only swap layers', () => {
    const r = validateTheme(doc([COLOUR, SLOT]));
    expect(r.errors).toEqual([]);
    expect(r.warnings.filter((w) => w.code.startsWith('option'))).toEqual([]);
  });

  it('reports what the car could not swap in', () => {
    const codes = (o: ThemeOptionInput[]) => validateTheme(doc(o)).errors.map((e) => e.code);
    expect(codes([{ ...SLOT, targets: ['nobody'] }])).toContain('option.component');
    expect(codes([{ ...SLOT, targets: ['deco'] }])).toContain('option.binding');
    expect(
      codes([{ ...SLOT, values: [{ id: 'x.y', label: 'X', signal: 'engine.nothing' }] }]),
    ).toContain('option.signal');
    expect(
      codes([
        {
          ...SLOT,
          values: [{ id: 'a', label: 'A', signal: 'engine.boost', binding: { unit: 'kmh' } }],
        },
      ]),
    ).toContain('option.unit');
    // hiding the unit takes a layer away: not something a value can do
    expect(
      codes([
        {
          ...COLOUR,
          values: [
            { id: 'a', label: 'A' },
            {
              id: 'b',
              label: 'B',
              set: [{ component: 'panel', set: { 'props.showUnit': false } }],
            },
          ],
        },
      ]),
    ).toContain('option.layers');
    // a value that breaks the schema
    expect(
      codes([
        {
          ...COLOUR,
          values: [
            { id: 'a', label: 'A' },
            { id: 'b', label: 'B', set: [{ component: 'deco', set: { opacity: 7 } }] },
          ],
        },
      ]),
    ).toContain('option.schema');
  });

  it('warns when two options change the same component', () => {
    const r = validateTheme(
      doc([
        COLOUR,
        {
          id: 'other',
          label: 'Other',
          values: [
            { id: 'a', label: 'A' },
            { id: 'b', label: 'B', set: [{ component: 'deco', set: { 'props.radius': 4 } }] },
          ],
        },
      ]),
    );
    expect(r.ok).toBe(true);
    expect(r.warnings.map((w) => w.code)).toContain('option.overlap');
  });

  it('checks the theme as drawn with each default', () => {
    const r = validateTheme(doc([{ ...COLOUR, default: 'faded' }]));
    expect(r.ok).toBe(true);
    expect(r.theme!.components.find((c) => c.id === 'deco')!.opacity).toBe(0.25);
  });
});

describe('options inside a theme: compiled for the car', () => {
  it('carry the pieces, pictures and colours each value changes, by key', () => {
    const r = compileTheme(doc([COLOUR, SLOT]));
    const c = r.compiled!;
    expect(c.options!.map((o) => [o.id, o.kind, o.default])).toEqual([
      ['colour', 'choice', 'palette'],
      ['panel-slot', 'slot', 'engine.oil.temp'],
    ]);
    const [colour, slot] = c.options!;
    // the default changes nothing
    expect(colour!.values[0]).toEqual({ id: 'palette', label: 'Palette' });
    expect(colour!.values[1]!.palettes).toEqual(
      Object.fromEntries(Object.keys(c.palettes).map((p) => [p, { accent: '#ffb020' }])),
    );
    expect(colour!.values[1]!.pieces).toBeUndefined();
    const faded = colour!.values[2]!.pieces!;
    expect(Object.keys(faded).every((k) => k.startsWith('deco'))).toBe(true);
    expect(Object.values(faded)[0]!.opacity).toBe(0.25);
    // every piece a value swaps is a piece the theme has, the same kind of layer
    for (const o of c.options!)
      for (const v of o.values)
        for (const [key, p] of Object.entries(v.pieces ?? {})) {
          const own = c.pieces.find((x) => x.key === key)!;
          expect(own.shader).toBe(p.shader);
        }
    // a slot's value reads its signal; the car subscribes to each
    const intake = slot!.values.find((v) => v.id === 'engine.intake.temp')!;
    expect(intake.signal).toBe('engine.intake.temp');
    const bound = Object.values(intake.pieces!).flatMap((p) =>
      p.dynamics.map((d) => ('binding' in d && d.binding ? d.binding.signal : null)),
    );
    expect(bound).toContain('engine.intake.temp');
    expect(c.signals).toEqual(expect.arrayContaining(['engine.intake.temp', 'engine.boost']));
    // in °F too, as the units of the theme's own pieces
    expect(Object.keys(intake.units?.temperature ?? {}).length).toBeGreaterThan(0);
    expect(c.layers).toBe(c.pieces.length + c.images.length);
  });

  it('leaves themes without options as they were', () => {
    const c = compileTheme(doc([])).compiled!;
    expect(c.options).toBeUndefined();
  });

  it('compiles the bundled Modern theme with its options', () => {
    const modern = JSON.parse(readFileSync('themes/modern/theme.json', 'utf8'));
    const r = compileTheme(modern);
    expect(r.report.errors).toEqual([]);
    expect(r.compiled!.options!.map((o) => o.id)).toEqual(['dials', 'background', 'left-panel']);
  });
});
