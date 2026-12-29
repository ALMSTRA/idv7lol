import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { buildThemePackage, compileTheme, encodeThemePackage } from '@idv7lol/theme-compiler';
import type { CompiledPiece, CompiledTheme } from '@idv7lol/theme-compiler';

// The MGU app is CommonJS for Node 8; load it as the head unit would.
const require = createRequire(import.meta.url);
type Choices = Record<string, string>;
const opts = require('./options.js') as {
  KEY: string;
  optionsOf(theme: unknown): CompiledTheme['options'] & object;
  resolveChoices(theme: unknown, saved: unknown): Choices;
  applyOptions(theme: CompiledTheme, choices: Choices, groups?: string[]): CompiledTheme;
  choicesFor(settings: unknown, key: string, theme: unknown): Choices;
  setChoice(settings: unknown, key: string, option: string, value: string): boolean;
  nextSlot(theme: unknown, choices: Choices): { id: string; value: string; label: string } | null;
  sheetSettings(o: Record<string, unknown>): {
    schema: Array<{ key: string; label: string; type: string; options: string[][] }>;
    get(id: string): string;
    set(id: string, v: string): void;
    display(id: string): string;
    cycle(id: string): void;
  };
  summary(theme: unknown, choices: Choices): string;
};
const { applyUnits } = require('./units.js') as {
  applyUnits(theme: CompiledTheme, groups: string[]): CompiledTheme;
};
const { readPackage } = require('./usb_themes.js') as {
  readPackage(buf: Buffer, o: Record<string, unknown>): { theme: CompiledTheme };
};
const { ClusterEngine } = require('./engine.js') as {
  ClusterEngine: new (o: Record<string, unknown>) => {
    shown: boolean;
    tick(): void;
    setTheme(theme: unknown, fonts?: unknown): void;
    setPieces(theme: unknown): void;
  };
};
const { SignalStore } = require('./signals.js') as {
  SignalStore: new () => { set(id: string, v: unknown, at?: number): void };
};
const SHADERS = require('./shaders.js') as Record<string, string>;
const modern = require('./theme_idv7lol_modern.js') as CompiledTheme;

/** The kit's settings, as far as options.js uses them. */
function fakeSettings(values: Record<string, unknown> = {}) {
  return {
    values,
    get: (k: string) => values[k],
    set(k: string, v: unknown) {
      values[k] = v;
    },
  };
}

/** Counts the layers a build leaves on the renderer. */
class CountingClient extends EventEmitter {
  ready = true;
  backend = 'id7';
  targets = 'panel:1920x720';
  next = 1;
  live = new Map<number, string>();
  made = (kind: string) => () => {
    const ref = this.next++;
    this.live.set(ref, kind);
    return ref;
  };
  effect = this.made('effect');
  image = this.made('image');
  asset = this.made('asset');
  text = this.made('text');
  font = this.made('font');
  animate = () => this.next++;
  drop(ref: number) {
    this.live.delete(ref);
  }
  layers() {
    return [...this.live.values()].filter((k) => k === 'effect' || k === 'image').length;
  }
  pixels() {}
  uniform() {}
  bind() {}
  set() {}
  stop() {}
  textStyle() {}
  textSet() {}
  status() {}
  host() {}
  unhost() {}
}

const fonts = {
  sans: {
    metrics: require('./font_sans.js'),
    pixels: readFileSync(join(__dirname, 'font_sans.wad')),
  },
};

describe('options inside a theme on the car', () => {
  it('the bundled Modern theme carries them', () => {
    expect(opts.optionsOf(modern).map((o) => o.id)).toEqual(['dials', 'background', 'left-panel']);
    expect(opts.optionsOf({ pieces: [] })).toEqual([]);
  });

  it('keep the driver’s choices per theme, a value the theme lacks read as its default', () => {
    const settings = fakeSettings();
    expect(opts.choicesFor(settings, 'idv7lol-modern', modern)).toEqual({
      dials: 'palette',
      background: 'black',
      'left-panel': 'engine.oil.temp',
    });
    expect(opts.setChoice(settings, 'idv7lol-modern', 'dials', 'red')).toBe(true);
    expect(opts.setChoice(settings, 'idv7lol-modern', 'dials', 'red')).toBe(false);
    opts.setChoice(settings, 'idv7lol-modern', 'left-panel', 'no.such.signal');
    expect(opts.choicesFor(settings, 'idv7lol-modern', modern)).toMatchObject({
      dials: 'red',
      'left-panel': 'engine.oil.temp',
    });
    // another theme's choices stay its own; a broken setting reads as none
    expect(opts.choicesFor(settings, 'usb:other', modern).dials).toBe('palette');
    expect(opts.choicesFor(fakeSettings({ [opts.KEY]: '{oops' }), 'x', modern).dials).toBe(
      'palette',
    );
  });

  it('swap a value’s pieces in place, never a layer more', () => {
    const defaults = opts.resolveChoices(modern, {});
    expect(opts.applyOptions(modern, defaults)).toBe(modern);
    const boost = opts.applyOptions(modern, { ...defaults, 'left-panel': 'engine.boost' });
    expect(boost.pieces.length).toBe(modern.pieces.length);
    expect(boost.pieces.map((p) => p.key)).toEqual(modern.pieces.map((p) => p.key));
    const value = boost.pieces.find((p) => p.key === 'card-oil:value')!;
    const signals = value.dynamics.map((d) =>
      'binding' in d && d.binding ? d.binding.signal : '',
    );
    expect(signals).toContain('engine.boost');
    // the theme itself is not changed
    const own = modern.pieces.find((p) => p.key === 'card-oil:value')!;
    expect(JSON.stringify(own)).toContain('engine.oil.temp');
  });

  it('set a value’s colours in every palette', () => {
    const red = opts.applyOptions(modern, { dials: 'red', background: 'midnight' });
    for (const id of Object.keys(modern.palettes)) {
      expect(red.palettes[id]!.colors['accent']).toBe('#ff3355');
      expect(red.palettes[id]!.colors['background']).toBe('#06101c');
    }
    expect(modern.palettes['night']!.colors['accent']).toBe('#19d3c5');
  });

  it('follow the driver’s units for the pieces a slot swaps in', () => {
    const choice = { 'left-panel': 'engine.intake.temp' };
    const metric = opts.applyOptions(modern, choice, []);
    const imperial = opts.applyOptions(applyUnits(modern, ['temperature']), choice, [
      'temperature',
    ]);
    const unitOf = (t: CompiledTheme) =>
      JSON.stringify(t.pieces.filter((p: CompiledPiece) => p.key.startsWith('card-oil')));
    expect(unitOf(metric)).toContain('celsius');
    expect(unitOf(imperial)).toContain('fahrenheit');
    expect(unitOf(imperial)).toContain('engine.intake.temp');
  });

  it('build on the cluster with the layers the theme compiled', () => {
    const counts: number[] = [];
    const choices: Choices[] = [{}, { 'left-panel': 'electrical.battery.voltage', dials: 'amber' }];
    for (const choice of choices) {
      const client = new CountingClient();
      const store = new SignalStore();
      store.set('engine.rpm', 2000, Date.now());
      const engine = new ClusterEngine({
        client,
        log: { info: () => undefined, warn: () => undefined },
        theme: opts.applyOptions(modern, choice),
        fonts,
        signals: store,
        enabled: () => true,
        live: () => true,
        sweep: () => false,
        paletteId: () => 'night',
      });
      engine.tick();
      expect(engine.shown).toBe(true);
      counts.push(client.layers());
      // a change of choice draws the layout again with as many layers
      engine.setTheme(opts.applyOptions(modern, { 'left-panel': 'engine.boost' }), fonts);
      expect(client.layers()).toBe(counts[0] ?? client.layers());
    }
    expect(counts[1]).toBe(counts[0]);
    expect(counts[0]).toBe(modern.layers);
  });

  it('step the first readout slot to its next value and round again (BC button, issue #31)', () => {
    const slot = opts.optionsOf(modern).find((o) => o.kind === 'slot')!;
    let choices = opts.resolveChoices(modern, { dials: 'red' });
    const seen: string[] = [];
    slot.values.forEach(() => {
      const next = opts.nextSlot(modern, choices)!;
      expect(next.id).toBe('left-panel');
      seen.push(next.value);
      choices = { ...choices, [next.id]: next.value };
    });
    expect(seen).toEqual([...slot.values.slice(1).map((v) => v.id), slot.default]);
    expect(opts.nextSlot({ pieces: [] }, {})).toBeNull();
    const colours = opts.optionsOf(modern).filter((o) => o.kind !== 'slot');
    expect(opts.nextSlot({ ...modern, options: colours }, choices)).toBeNull();
  });

  it('make only the layers a slot changes again, the others stay up', () => {
    const client = new CountingClient();
    const store = new SignalStore();
    store.set('engine.rpm', 2000, Date.now());
    // other colours chosen as well: applyOptions copies the palettes each time
    const dials = { dials: 'red' };
    const first = opts.applyOptions(modern, dials);
    const engine = new ClusterEngine({
      client,
      log: { info: () => undefined, warn: () => undefined },
      theme: first,
      fonts,
      signals: store,
      enabled: () => true,
      live: () => true,
      sweep: () => false,
      paletteId: () => 'night',
    });
    engine.tick();
    const before = [...client.live.keys()];
    const next = opts.applyOptions(modern, { ...dials, 'left-panel': 'engine.boost' });
    const differ = next.pieces.filter((p, i) => p !== first.pieces[i]).length;
    expect(differ).toBeGreaterThan(0);
    engine.setPieces(next);
    const after = [...client.live.keys()];
    expect(client.layers()).toBe(modern.layers);
    expect(before.filter((r) => !after.includes(r))).toHaveLength(differ);
    expect(engine.shown).toBe(true);
    // other colours: the whole layout, with as many layers
    engine.setPieces(opts.applyOptions(modern, { 'left-panel': 'engine.boost' }));
    expect([...client.live.keys()].filter((r) => after.includes(r))).toHaveLength(0);
    expect(client.layers()).toBe(modern.layers);
  });

  it('show as a settings list the kit draws', () => {
    const settings = fakeSettings();
    let changed = 0;
    const current = { key: 'idv7lol-modern', theme: modern };
    const sheet = opts.sheetSettings({
      settings,
      current: () => current,
      changed: () => changed++,
    });
    expect(sheet.schema.map((s) => [s.key, s.type])).toEqual([
      ['dials', 'choice'],
      ['background', 'choice'],
      ['left-panel', 'choice'],
    ]);
    expect(sheet.schema[2]!.options.map((o) => o[1])).toContain('Boost');
    expect(sheet.display('left-panel')).toBe('Oil');
    sheet.set('left-panel', 'engine.boost');
    expect(changed).toBe(1);
    expect(sheet.display('left-panel')).toBe('Boost');
    sheet.cycle('left-panel');
    expect(sheet.get('left-panel')).toBe('electrical.battery.voltage');
    expect(opts.summary(modern, opts.choicesFor(settings, current.key, modern))).toBe(
      'As the palette, Black, Battery',
    );
    expect(opts.summary({ pieces: [] }, {})).toBe('None in this theme');
  });

  it('come from a USB stick checked like the theme’s own pieces', () => {
    const doc = JSON.parse(readFileSync(join(__dirname, '../../themes/modern/theme.json'), 'utf8'));
    const result = compileTheme(doc);
    expect(result.report.errors).toEqual([]);
    const pkg = buildThemePackage(result);
    const read = (p: unknown) =>
      readPackage(gzipSync(Buffer.from(JSON.stringify(p))), {
        appVersion: '9.9.9',
        shaders: SHADERS,
        fonts: ['sans'],
      }).theme;
    expect(opts.optionsOf(read(pkg)).map((o) => o.id)).toEqual([
      'dials',
      'background',
      'left-panel',
    ]);
    // a value whose piece is another kind of layer: that option is left out, the rest kept
    const bad = JSON.parse(encodeThemePackageText(pkg));
    const slot = bad.theme.options.find((o: { id: string }) => o.id === 'left-panel');
    const v = slot.values.find((x: { pieces?: object }) => x.pieces);
    const key = Object.keys(v.pieces)[0]!;
    v.pieces[key].shader = 'needle';
    expect(opts.optionsOf(read(bad)).map((o) => o.id)).toEqual(['dials', 'background']);
    // colours that are not colours
    const odd = JSON.parse(encodeThemePackageText(pkg));
    odd.theme.options[0].values[1].palettes.night.accent = 'url(x)';
    expect(opts.optionsOf(read(odd)).map((o) => o.id)).toEqual(['background', 'left-panel']);
  });
});

function encodeThemePackageText(pkg: Parameters<typeof encodeThemePackage>[0]): string {
  return new TextDecoder().decode(encodeThemePackage(pkg));
}
