import {
  ThemeSchema,
  UNIT_GROUPS,
  applyThemeOptions,
  convertThemeUnits,
  defaultValueOf,
  formatPath,
  optionTokens,
  type Theme,
  type ThemeOption,
  type UnitChoice,
  type UnitGroup,
} from '@idv7lol/theme-schema';
import { flattenComponents } from '@idv7lol/theme-engine';
import { getSignal, sameDimension } from '@idv7lol/vehicle-signals';
import { buildPieces } from './pieces.js';
import type { CompiledImage, CompiledOption, CompiledPiece, Finding } from './types.js';

/**
 * Options inside one theme (theme-schema options.ts), compiled for the car: each value other
 * than the default carries the pieces (and pictures) it changes, by key, and the palette colours
 * it sets. The car app swaps them in place (apps/idv7lol/options.js), so a value never needs a
 * layer the theme did not compile: a value whose layers do not line up with the theme's is an
 * error.
 */

/** The theme with these choices, parsed again so every default is filled in; or the issues. */
export function themeWithChoices(
  raw: Theme,
  choices: Record<string, string>,
): { ok: true; theme: Theme } | { ok: false; issues: Array<{ path: string; message: string }> } {
  const r = ThemeSchema.safeParse(applyThemeOptions(raw, choices));
  if (r.success) return { ok: true, theme: r.data };
  return {
    ok: false,
    issues: r.error.issues.map((i) => ({ path: formatPath(i.path), message: i.message })),
  };
}

const UNIT_CHOICE: Record<UnitGroup, UnitChoice> = {
  speed: { speed: 'mph' },
  temperature: { temperature: 'fahrenheit' },
  pressure: { pressure: 'psi' },
};

/** Why `other` cannot take the place of `base` layer for layer, or null when it can. */
function lineupProblem(
  base: { pieces: CompiledPiece[]; images: CompiledImage[] },
  other: { pieces: CompiledPiece[]; images: CompiledImage[] },
): string | null {
  if (base.pieces.length + base.images.length !== other.pieces.length + other.images.length)
    return `it needs ${other.pieces.length + other.images.length} layers where the theme has ${base.pieces.length + base.images.length}`;
  if (base.pieces.length !== other.pieces.length || base.images.length !== other.images.length)
    return 'it turns a picture into a drawn layer or back';
  for (let i = 0; i < base.pieces.length; i++) {
    const a = base.pieces[i]!;
    const b = other.pieces[i]!;
    if (a.key !== b.key || a.shader !== b.shader)
      return `"${a.componentId}" becomes another kind of layer (${a.shader} → ${b.shader})`;
    if (JSON.stringify(a.texture ?? null) !== JSON.stringify(b.texture ?? null))
      return `"${a.componentId}" samples another picture`;
  }
  for (let i = 0; i < base.images.length; i++) {
    const a = base.images[i]!;
    const b = other.images[i]!;
    if (
      a.key !== b.key ||
      a.file !== b.file ||
      a.iw !== b.iw ||
      a.ih !== b.ih ||
      JSON.stringify(a.sprite ?? null) !== JSON.stringify(b.sprite ?? null)
    )
      return `picture "${a.componentId}" changes size, file or frames (a value may change only its place, opacity or turn)`;
  }
  return null;
}

/** Pieces of `other` that differ from `base` (same lineup), by key. */
function changedPieces(
  base: CompiledPiece[],
  other: CompiledPiece[],
): Record<string, CompiledPiece> {
  const out: Record<string, CompiledPiece> = {};
  for (let i = 0; i < base.length; i++)
    if (JSON.stringify(base[i]) !== JSON.stringify(other[i])) out[other[i]!.key] = other[i]!;
  return out;
}

function changedImages(
  base: CompiledImage[],
  other: CompiledImage[],
): Record<string, CompiledImage> {
  const out: Record<string, CompiledImage> = {};
  for (let i = 0; i < base.length; i++)
    if (JSON.stringify(base[i]) !== JSON.stringify(other[i])) out[other[i]!.key] = other[i]!;
  return out;
}

/** Telltales need the atlas code of 'P' (compile.ts sets it on the theme's own pieces). */
function withCodeP(pieces: CompiledPiece[], codeP: number | undefined): CompiledPiece[] {
  if (codeP !== undefined)
    for (const p of pieces) if (p.shader === 'telltale') p.statics['u_code_p'] = [codeP];
  return pieces;
}

/**
 * Check every option of `raw` (the parsed theme, before any option applies): the components it
 * names, the signals of its slots, and that each value parses and keeps the theme's layers.
 */
export function checkOptions(raw: Theme): Finding[] {
  const out: Finding[] = [];
  const options = raw.options ?? [];
  if (!options.length) return out;
  const err = (code: string, message: string, path: string, extra: Partial<Finding> = {}) =>
    out.push({ severity: 'error', code, message, path, ...extra });
  const byId = new Map(flattenComponents(raw.components).map((f) => [f.component.id, f.component]));
  const base = themeWithChoices(raw, {});
  if (!base.ok) {
    for (const i of base.issues)
      err('option.schema', `With every option at its default: ${i.message}`, i.path);
    return out;
  }
  const baseBuild = buildPieces(base.theme);
  options.forEach((o, oi) => {
    const at = `options[${oi}]`;
    if (o.kind === 'slot')
      o.targets.forEach((id, ti) => {
        const c = byId.get(id);
        if (!c)
          err(
            'option.component',
            `Slot "${o.label}" shows in "${id}", which the theme doesn't have.`,
            `${at}.targets[${ti}]`,
          );
        else if (!c.binding)
          err(
            'option.binding',
            `Slot "${o.label}": "${id}" shows no reading (it has no binding).`,
            `${at}.targets[${ti}]`,
            { componentId: id },
          );
      });
    o.values.forEach((v, vi) => {
      const vat = `${at}.values[${vi}]`;
      v.set.forEach((p, pi) => {
        if (!byId.has(p.component))
          err(
            'option.component',
            `Option "${o.label}", value "${v.label}" changes "${p.component}", which the theme doesn't have.`,
            `${vat}.set[${pi}].component`,
          );
      });
      if (v.signal) {
        const def = getSignal(v.signal);
        if (!def)
          err('option.signal', `Slot "${o.label}": unknown signal "${v.signal}".`, `${vat}.signal`);
        else if (v.binding?.unit && !sameDimension(def.unit, v.binding.unit))
          err(
            'option.unit',
            `Slot "${o.label}": "${v.signal}" cannot be shown in ${v.binding.unit}.`,
            `${vat}.binding.unit`,
          );
      }
      if (v.id === defaultValueOf(o)) return;
      const variant = themeWithChoices(raw, { [o.id]: v.id });
      if (!variant.ok) {
        for (const i of variant.issues)
          err('option.schema', `Option "${o.label}", value "${v.label}": ${i.message}`, i.path);
        return;
      }
      const why = lineupProblem(baseBuild, buildPieces(variant.theme));
      if (why)
        err(
          'option.layers',
          `Option "${o.label}", value "${v.label}" cannot be swapped in on the car: ${why}.`,
          vat,
          {
            hint: 'An option may change colours, texts, sizes, places and signals, not which layers exist. Hide with opacity 0.',
          },
        );
    });
  });
  // two options that change the same layer: the car shows the one listed last
  const owner = new Map<string, string>();
  for (const o of options)
    for (const id of new Set([
      ...(o.kind === 'slot' ? o.targets : []),
      ...o.values.flatMap((v) => v.set.map((p) => p.component)),
    ])) {
      const first = owner.get(id);
      if (first && first !== o.id)
        out.push({
          severity: 'warning',
          code: 'option.overlap',
          message: `Options "${first}" and "${o.id}" both change "${id}"; where they disagree the later one wins.`,
          componentId: id,
        });
      else owner.set(id, o.id);
    }
  return out;
}

/**
 * The options as the car app reads them. `base` is what compile.ts built from the theme with
 * every option at its default. Values whose layers do not line up are left out (the validator
 * reports them).
 */
export function compileOptions(
  raw: Theme,
  base: { pieces: CompiledPiece[]; images: CompiledImage[] },
  codeP?: number,
): { options: CompiledOption[]; signals: string[] } {
  const signals = new Set<string>();
  const options: CompiledOption[] = [];
  for (const o of raw.options ?? []) {
    const def = defaultValueOf(o);
    const tokens = optionTokens(o);
    const compiled: CompiledOption = {
      id: o.id,
      label: o.label,
      kind: o.kind,
      default: def,
      values: [],
    };
    for (const v of o.values) {
      if (v.signal) signals.add(v.signal);
      const value: CompiledOption['values'][number] = { id: v.id, label: v.label };
      if (v.signal) value.signal = v.signal;
      if (v.id !== def) {
        const variant = themeWithChoices(raw, { [o.id]: v.id });
        if (!variant.ok) continue;
        const build = buildPieces(variant.theme);
        withCodeP(build.pieces, codeP);
        if (lineupProblem(base, build)) continue;
        const pieces = changedPieces(base.pieces, build.pieces);
        if (Object.keys(pieces).length) value.pieces = pieces;
        const images = changedImages(base.images, build.images);
        if (Object.keys(images).length) value.images = images;
        if (tokens.length)
          value.palettes = Object.fromEntries(
            Object.entries(variant.theme.palettes).map(([id, p]) => [
              id,
              Object.fromEntries(tokens.filter((t) => p.colors[t]).map((t) => [t, p.colors[t]!])),
            ]),
          );
        // the pieces this value changes, in the other units a driver may pick
        if (value.pieces) {
          const units: NonNullable<typeof value.units> = {};
          for (const group of UNIT_GROUPS) {
            const other = convertThemeUnits(variant.theme, UNIT_CHOICE[group]);
            if (!other.changed.length) continue;
            const ob = buildPieces(other.theme);
            withCodeP(ob.pieces, codeP);
            if (ob.pieces.length !== build.pieces.length) continue;
            const diff = changedPieces(build.pieces, ob.pieces);
            const mine = Object.fromEntries(
              Object.entries(diff).filter(([k]) => k in value.pieces!),
            );
            if (Object.keys(mine).length) units[group] = mine;
          }
          if (Object.keys(units).length) value.units = units;
        }
      }
      compiled.values.push(value);
    }
    options.push(compiled);
  }
  return { options, signals: [...signals] };
}

export type { ThemeOption };
