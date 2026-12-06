import { describe, expect, it } from 'vitest';
import {
  ThemeOptionSchema,
  applyThemeOptions,
  createComponent,
  createEmptyTheme,
  defaultChoices,
  parseTheme,
  resolveChoices,
  serializeTheme,
  type Theme,
  type ThemeOptionInput,
} from './index.js';

function themeWith(options: ThemeOptionInput[]): Theme {
  const base = createEmptyTheme({ id: 'opts' });
  const doc = {
    ...base,
    components: [
      createComponent('value.digital', {
        id: 'panel',
        binding: { signal: 'engine.oil.temp', min: 40, max: 150, unit: 'celsius' },
        props: { unit: 'celsius', label: 'Oil' },
      }),
      createComponent('gauge.arc', { id: 'tacho', props: { needle: { show: true } } }),
    ],
    options,
  };
  const r = parseTheme(JSON.parse(JSON.stringify(doc)));
  if (!r.ok) throw new Error(JSON.stringify(r.issues));
  return r.theme;
}

const SLOT: ThemeOptionInput = {
  id: 'panel-slot',
  label: 'Panel',
  kind: 'slot',
  targets: ['panel'],
  values: [
    { id: 'engine.oil.temp', label: 'Oil', signal: 'engine.oil.temp' },
    { id: 'engine.boost', label: 'Boost', signal: 'engine.boost', binding: { unit: 'bar' } },
  ],
};
const DIALS: ThemeOptionInput = {
  id: 'dials',
  label: 'Dial colour',
  default: 'theme',
  values: [
    { id: 'theme', label: 'As drawn' },
    {
      id: 'red',
      label: 'Red',
      colors: { accent: '#ff0000' },
      set: [{ component: 'tacho', set: { 'props.needle.color': '#ff0000', opacity: 0.5 } }],
    },
  ],
};

describe('theme options in the schema', () => {
  it('leave older themes as they were: no options, the same document', () => {
    const base = createEmptyTheme({ id: 'old' });
    const { options: _o, ...doc } = base;
    const r = parseTheme({ ...doc, schemaVersion: undefined });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.theme.schemaVersion).toBe(1);
    expect(r.theme.options).toEqual([]);
    expect(applyThemeOptions(r.theme, { anything: 'x' })).toBe(r.theme);
  });

  it('parse options and slots with their defaults filled in', () => {
    const t = themeWith([DIALS, SLOT]);
    expect(t.options.map((o) => o.kind)).toEqual(['choice', 'slot']);
    expect(t.options[1]!.relabel).toBe(true);
    expect(t.options[1]!.values[0]!.set).toEqual([]);
    expect(defaultChoices(t.options)).toEqual({ dials: 'theme', 'panel-slot': 'engine.oil.temp' });
    // survives a save and a load
    const again = parseTheme(JSON.parse(serializeTheme(t)));
    expect(again.ok && again.theme.options).toEqual(t.options);
  });

  it('refuse options that could not be shown', () => {
    const bad = (o: unknown) => ThemeOptionSchema.safeParse(o).success;
    expect(bad({ ...SLOT, targets: [] })).toBe(false);
    expect(bad({ ...SLOT, values: [{ id: 'x', label: 'X' }] })).toBe(false);
    expect(bad({ ...DIALS, default: 'blue' })).toBe(false);
    expect(bad({ ...DIALS, values: [DIALS.values[0], DIALS.values[0]] })).toBe(false);
    // an option may not change which layers exist
    for (const path of ['visible', 'id', 'type', 'props.children'])
      expect(
        bad({
          ...DIALS,
          values: [{ id: 'a', label: 'A', set: [{ component: 'tacho', set: { [path]: 1 } }] }],
        }),
      ).toBe(false);
    expect(bad(DIALS)).toBe(true);
    const r = parseTheme({ ...createEmptyTheme(), options: [DIALS, { ...DIALS, label: 'Again' }] });
    expect(r.ok).toBe(false);
  });

  it('keep choices to the options and values the theme has', () => {
    const t = themeWith([DIALS, SLOT]);
    expect(resolveChoices(t.options, { dials: 'red', 'panel-slot': 'nope', other: 'x' })).toEqual({
      dials: 'red',
      'panel-slot': 'engine.oil.temp',
    });
  });

  it('apply a choice: colours in every palette and fields by path', () => {
    const t = themeWith([DIALS]);
    const red = applyThemeOptions(t, { dials: 'red' });
    for (const p of Object.values(red.palettes)) expect(p.colors['accent']).toBe('#ff0000');
    const tacho = red.components.find((c) => c.id === 'tacho')!;
    expect(tacho.opacity).toBe(0.5);
    if (tacho.type !== 'gauge.arc') throw new Error('type');
    expect(tacho.props.needle.color).toBe('#ff0000');
    expect(tacho.props.needle.show).toBe(true);
    // the theme itself is not changed
    const own = t.components.find((c) => c.id === 'tacho')!;
    expect(own.opacity).toBe(1);
    expect(applyThemeOptions(t, {}).palettes).toEqual(t.palettes);
  });

  it('apply a slot: the signal, its range and unit from the catalog, the label', () => {
    const t = themeWith([SLOT]);
    const boost = applyThemeOptions(t, { 'panel-slot': 'engine.boost' });
    const panel = boost.components.find((c) => c.id === 'panel')!;
    expect(panel.binding).toMatchObject({ signal: 'engine.boost', unit: 'bar', scale: 1 });
    expect(panel.binding!.min).toBeUndefined();
    expect(panel.binding!.max).toBeUndefined();
    if (panel.type !== 'value.digital') throw new Error('type');
    expect(panel.props.unit).toBe('bar');
    expect(panel.props.label).toBe('Boost');
    // the default leaves the panel as drawn
    const oil = applyThemeOptions(t, {}).components.find((c) => c.id === 'panel')!;
    expect(oil.binding).toMatchObject({ signal: 'engine.oil.temp', min: 40, max: 150 });
  });

  it('reach components inside groups', () => {
    const t = themeWith([DIALS]);
    const grouped = {
      ...t,
      components: [
        createComponent('group', {
          id: 'g',
          props: { children: t.components },
        }),
      ],
    } as Theme;
    const red = applyThemeOptions(grouped, { dials: 'red' });
    const g = red.components[0]!;
    if (g.type !== 'group') throw new Error('type');
    expect(g.props.children.find((c) => c.id === 'tacho')!.opacity).toBe(0.5);
  });
});
