import { z } from 'zod';
import { ColorLiteralSchema, IdSchema } from './primitives.js';
import { SignalIdSchema, UnitIdSchema } from './bindings.js';
import type { Component } from './components.js';

/*
 * Options inside one theme: choices its author offers the driver (a background, the colour of
 * the dials, which reading goes in a panel). The car app swaps the pieces a value changes in
 * place, so a choice never needs a layer the theme did not compile (theme-compiler options.ts).
 *
 *   kind "choice"  each value sets palette colours (`colors`, in every palette) and component
 *                  fields (`set`: dotted paths such as "props.needle.color" or "opacity")
 *   kind "slot"    a readout slot: each value is a signal; the components in `targets` show it
 *                  (their binding follows it, the range and unit from the signal catalog unless
 *                  the value gives `binding`), then the value's own `colors` and `set` apply
 *
 * A value's changes apply on top of the theme as drawn; the option's `default` is the theme as
 * the editor shows it and the car starts with.
 */

/** Value ids: a slot's values are usually the signal ids themselves ("engine.oil.temp"). */
export const OptionValueIdSchema = z
  .string()
  .regex(/^[a-z0-9][a-z0-9._-]{0,63}$/, 'option values look like "red" or "engine.oil.temp"');

/** Changes to one component, by dotted path from the component ("props.needle.color"). */
export const OptionPatchSchema = z.object({
  component: IdSchema,
  set: z.record(
    z
      .string()
      .regex(/^[a-zA-Z][a-zA-Z0-9]*(\.[a-zA-Z0-9]+)*$/, 'paths look like "props.needle.color"')
      .refine((p) => !FORBIDDEN_PATHS.some((f) => p === f || p.startsWith(f + '.')), {
        message: "an option cannot change a component's id, type, children or visibility",
      }),
    z.unknown(),
  ),
});
export type OptionPatch = z.infer<typeof OptionPatchSchema>;

/**
 * Paths an option may not set: they would change which layers the theme has (the car swaps
 * layers in place). Use `opacity` 0 to hide something instead of `visible`.
 */
const FORBIDDEN_PATHS = ['id', 'type', 'props.children', 'visible'];

/** Binding fields a slot value may give for its signal. */
export const OptionBindingSchema = z.object({
  min: z.number().optional(),
  max: z.number().optional(),
  unit: UnitIdSchema.optional(),
  scale: z.number().optional(),
  offset: z.number().optional(),
  smoothing: z.number().min(0).max(5).optional(),
});

export const OptionValueSchema = z.object({
  id: OptionValueIdSchema,
  label: z.string().min(1).max(40),
  /** Palette colours this value sets, in every palette of the theme. */
  colors: z.record(z.string().regex(/^[a-z][a-z0-9-]*$/), ColorLiteralSchema).prefault({}),
  set: z.array(OptionPatchSchema).max(64).default([]),
  /** Slots: the signal the targets show. */
  signal: SignalIdSchema.optional(),
  binding: OptionBindingSchema.optional(),
});
export type OptionValue = z.infer<typeof OptionValueSchema>;

export const ThemeOptionSchema = z
  .object({
    id: IdSchema,
    label: z.string().min(1).max(40),
    kind: z.enum(['choice', 'slot']).default('choice'),
    /** Slots: the components (with a binding) that show the chosen signal. */
    targets: z.array(IdSchema).max(16).default([]),
    /**
     * Slots: a value.digital target whose label is not empty takes the value's label, so the
     * panel names what it shows.
     */
    relabel: z.boolean().default(true),
    /** The value the theme is drawn with; the first when absent. */
    default: OptionValueIdSchema.optional(),
    values: z.array(OptionValueSchema).min(1).max(24),
  })
  .superRefine((o, ctx) => {
    const ids = new Set<string>();
    o.values.forEach((v, i) => {
      if (ids.has(v.id))
        ctx.addIssue({
          code: 'custom',
          message: `value "${v.id}" twice`,
          path: ['values', i, 'id'],
        });
      ids.add(v.id);
      if (o.kind === 'slot' && !v.signal)
        ctx.addIssue({
          code: 'custom',
          message: 'every value of a slot names a signal',
          path: ['values', i, 'signal'],
        });
    });
    if (o.default !== undefined && !ids.has(o.default))
      ctx.addIssue({
        code: 'custom',
        message: `the default "${o.default}" is not one of the values`,
        path: ['default'],
      });
    if (o.kind === 'slot' && !o.targets.length)
      ctx.addIssue({
        code: 'custom',
        message: 'a slot needs at least one target component',
        path: ['targets'],
      });
  });
export type ThemeOption = z.infer<typeof ThemeOptionSchema>;
export type ThemeOptionInput = z.input<typeof ThemeOptionSchema>;

/** The most options a theme may offer (each is a row in the car's settings). */
export const MAX_THEME_OPTIONS = 8;

export const ThemeOptionsSchema = z
  .array(ThemeOptionSchema)
  .max(MAX_THEME_OPTIONS)
  .default([])
  .superRefine((list, ctx) => {
    const ids = new Set<string>();
    list.forEach((o, i) => {
      if (ids.has(o.id))
        ctx.addIssue({ code: 'custom', message: `option "${o.id}" twice`, path: [i, 'id'] });
      ids.add(o.id);
    });
  });

/** Option id → value id. Ids that are not options or values are ignored. */
export type OptionChoices = Record<string, string>;

/** The value an option is drawn with when nothing is chosen. */
export function defaultValueOf(o: ThemeOption): string {
  return o.default ?? o.values[0]!.id;
}

/** Each option's default value. */
export function defaultChoices(options: readonly ThemeOption[]): OptionChoices {
  return Object.fromEntries(options.map((o) => [o.id, defaultValueOf(o)]));
}

/** `choices` kept to options and values the theme has, each other option at its default. */
export function resolveChoices(
  options: readonly ThemeOption[],
  choices: Readonly<Record<string, unknown>> = {},
): OptionChoices {
  const out: OptionChoices = {};
  for (const o of options) {
    const want = choices[o.id];
    out[o.id] =
      typeof want === 'string' && o.values.some((v) => v.id === want) ? want : defaultValueOf(o);
  }
  return out;
}

/** Set a dotted path in a copy of `obj`, copying each object on the way. */
function setPath(
  obj: Record<string, unknown>,
  path: string,
  value: unknown,
): Record<string, unknown> {
  const [head, ...rest] = path.split('.');
  const copy = { ...obj };
  if (!rest.length) copy[head!] = structuredCloneSafe(value);
  else {
    const inner = copy[head!];
    copy[head!] = setPath(
      inner && typeof inner === 'object' && !Array.isArray(inner)
        ? (inner as Record<string, unknown>)
        : {},
      rest.join('.'),
      value,
    );
  }
  return copy;
}

function structuredCloneSafe<T>(v: T): T {
  return v === undefined || v === null || typeof v !== 'object' ? v : JSON.parse(JSON.stringify(v));
}

/** Every component id the option touches (targets and `set`). */
export function optionComponents(o: ThemeOption): string[] {
  const ids = new Set<string>(o.kind === 'slot' ? o.targets : []);
  for (const v of o.values) for (const p of v.set) ids.add(p.component);
  return [...ids];
}

/** Every palette token the option's values set. */
export function optionTokens(o: ThemeOption): string[] {
  const out = new Set<string>();
  for (const v of o.values) for (const t of Object.keys(v.colors)) out.add(t);
  return [...out];
}

interface ThemeLike {
  palettes: Record<string, { name: string; colors: Record<string, string> }>;
  components: Component[];
  options?: ThemeOption[];
}

/** One option's value applied to a component (slot binding, relabel, then `set`). */
function applyToComponent(c: Component, o: ThemeOption, v: OptionValue): Component {
  let out = c as unknown as Record<string, unknown>;
  if (o.kind === 'slot' && v.signal && o.targets.includes(c.id) && c.binding) {
    const b = c.binding;
    const changed = b.signal !== v.signal;
    // another signal: its range and unit come from the catalog unless the value gives them
    const binding: Record<string, unknown> = { ...b, signal: v.signal };
    if (changed) {
      delete binding['min'];
      delete binding['max'];
      delete binding['unit'];
      binding['scale'] = 1;
      binding['offset'] = 0;
    }
    for (const [k, x] of Object.entries(v.binding ?? {})) if (x !== undefined) binding[k] = x;
    out = { ...out, binding };
    if (changed && c.type === 'value.digital') {
      const props = { ...(c.props as Record<string, unknown>) };
      // the old unit may be of another kind than the new signal's
      if (!v.binding?.unit) delete props['unit'];
      else props['unit'] = v.binding.unit;
      if (o.relabel && typeof props['label'] === 'string' && props['label'])
        props['label'] = v.label;
      out = { ...out, props };
    }
    if (changed && c.type === 'gauge.arc') {
      const props = c.props as Record<string, unknown>;
      const vt = props['valueText'] as Record<string, unknown> | undefined;
      if (vt && vt['unit'] !== undefined) {
        const valueText = { ...vt };
        if (v.binding?.unit) valueText['unit'] = v.binding.unit;
        else delete valueText['unit'];
        out = { ...out, props: { ...props, valueText } };
      }
    }
  }
  for (const p of v.set)
    if (p.component === c.id)
      for (const [path, value] of Object.entries(p.set)) out = setPath(out, path, value);
  return out as unknown as Component;
}

/**
 * The theme with `choices` applied (each option missing from them at its default). The theme
 * itself is not changed. Without options it comes back as it is. The result is not parsed
 * again: theme-compiler's validator checks every value.
 */
export function applyThemeOptions<T extends ThemeLike>(
  theme: T,
  choices: Readonly<Record<string, unknown>> = {},
): T {
  const options = theme.options ?? [];
  if (!options.length) return theme;
  const chosen = resolveChoices(options, choices);
  let palettes = theme.palettes;
  let components = theme.components;
  for (const o of options) {
    const v = o.values.find((x) => x.id === chosen[o.id])!;
    const touched = new Set(optionComponents(o));
    if (touched.size) {
      const walk = (list: Component[]): Component[] =>
        list.map((c) => {
          let out = touched.has(c.id) ? applyToComponent(c, o, v) : c;
          if (out.type === 'group')
            out = { ...out, props: { ...out.props, children: walk(out.props.children) } };
          return out;
        });
      components = walk(components);
    }
    if (Object.keys(v.colors).length)
      palettes = Object.fromEntries(
        Object.entries(palettes).map(([id, p]) => [
          id,
          { ...p, colors: { ...p.colors, ...v.colors } },
        ]),
      );
  }
  return { ...theme, palettes, components };
}
