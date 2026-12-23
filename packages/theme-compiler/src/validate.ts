import {
  REQUIRED_PALETTE_TOKENS,
  MAP_MIN_SIZE,
  getDisplayProfile,
  parseTheme,
  resolveTextStyles,
  unknownTextStyles,
  type Binding,
  type Color,
  type Component,
  type Condition,
  type Fill,
} from '@idv7lol/theme-schema';
import {
  arcLabelOverlap,
  contrastRatio,
  flattenComponents,
  outOfBounds,
  parseColor,
  reservedZoneOverlaps,
  RENDERER_LIMITS,
} from '@idv7lol/theme-engine';
import {
  convert,
  getProfile,
  getSignal,
  profileHasSignal,
  sameDimension,
} from '@idv7lol/vehicle-signals';
import { buildPieces, defaultFamily, familiesOf } from './pieces.js';
import { checkOptions, themeWithChoices } from './options.js';
import { lintShader, SHADERS } from './glsl.js';
import { missingGlyphs } from './font/glyphs.js';
import type { Finding, ValidationReport } from './types.js';

const INFORMATIVE_TYPES = new Set<Component['type']>([
  'text',
  'gauge.arc',
  'gauge.bar',
  'value.digital',
  'indicator.gear',
  'indicator.shiftlights',
  'clock',
  'telltale',
  'status.panel',
  'alert',
]);

/** A gauge's range as the engine works it out: the binding's, else the signal's in the shown unit. */
function bindingRange(b: Binding | undefined): { min: number; max: number } {
  if (!b) return { min: 0, max: 100 };
  const def = getSignal(b.signal);
  const shown = (v: number) => {
    let out = v;
    if (def && b.unit && b.unit !== def.unit) {
      try {
        out = convert(out, def.unit, b.unit);
      } catch {
        /* a unit of another kind is reported elsewhere */
      }
    }
    return out * b.scale + b.offset;
  };
  const lo = def ? shown(def.min) : 0;
  const hi = def ? shown(def.max) : 1;
  return { min: b.min ?? Math.min(lo, hi), max: b.max ?? Math.max(lo, hi) };
}

class Collector {
  findings: Finding[] = [];
  error(code: string, message: string, extra: Partial<Finding> = {}): void {
    this.findings.push({ severity: 'error', code, message, ...extra });
  }
  warning(code: string, message: string, extra: Partial<Finding> = {}): void {
    this.findings.push({ severity: 'warning', code, message, ...extra });
  }
  info(code: string, message: string, extra: Partial<Finding> = {}): void {
    this.findings.push({ severity: 'info', code, message, ...extra });
  }
}

function* colorsOf(value: unknown, path: string): Generator<{ color: string; path: string }> {
  if (typeof value === 'string') {
    if (value.startsWith('$')) yield { color: value, path };
    return;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) yield* colorsOf(value[i], `${path}[${i}]`);
    return;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) yield* colorsOf(v, path ? `${path}.${k}` : k);
  }
}

function* conditionSignals(c: Condition | undefined): Generator<string> {
  if (!c) return;
  if ('all' in c) for (const x of c.all) yield* conditionSignals(x);
  else if ('any' in c) for (const x of c.any) yield* conditionSignals(x);
  else if ('not' in c) yield* conditionSignals(c.not);
  else yield c.signal;
}

function fillColor(f: Fill | undefined): Color | undefined {
  if (!f) return undefined;
  return typeof f === 'string' ? f : f.stops[0]?.color;
}

/** Validate a theme document (parsed or raw JSON object). */
/**
 * The lowest y a component draws at: its box, or for an arc the lowest point of its sweep (an arc
 * is inscribed in its box, angles clockwise from 3 o'clock).
 */
function drawnBottom(absY: number, c: Component): number {
  if (c.type !== 'gauge.arc' && c.type !== 'arc') return absY + c.height;
  const r = Math.min(c.width, c.height) / 2;
  const { startAngle, sweepAngle } = c.props;
  let low = -1;
  for (let i = 0; i <= 64; i++) {
    const a = ((startAngle + (sweepAngle * i) / 64) * Math.PI) / 180;
    low = Math.max(low, Math.sin(a));
  }
  // 90° (straight down) within the sweep
  const rel = (((90 - startAngle) % 360) + 360) % 360;
  const relNeg = (((startAngle - 90) % 360) + 360) % 360;
  if ((sweepAngle >= 0 && rel <= sweepAngle) || (sweepAngle < 0 && relNeg <= -sweepAngle)) low = 1;
  return absY + c.height / 2 + r * low;
}

export function validateTheme(doc: unknown): ValidationReport {
  const out = new Collector();
  const parsed = parseTheme(doc);
  if (!parsed.ok) {
    for (const i of parsed.issues) out.error(`schema.${i.code}`, i.message, { path: i.path });
    return finish(out);
  }
  // options inside the theme: each value checked; the rest of the checks see every default
  const optionFindings = checkOptions(parsed.theme);
  out.findings.push(...optionFindings);
  const withDefaults = themeWithChoices(parsed.theme, {});
  if (!withDefaults.ok) return finish(out);
  // texts that use a named style follow it; a name the theme lacks is reported
  const theme = resolveTextStyles(withDefaults.theme);
  for (const id of unknownTextStyles(theme))
    out.warning(
      'text.style-unknown',
      `A text uses the style "${id}", which the theme doesn't have.`,
      {
        hint: 'Pick another style or detach it in the Inspector.',
      },
    );
  const profile = getProfile(theme.vehicleProfile);
  const display = getDisplayProfile(theme.target.display);

  // --- target and profile
  if (!display)
    out.error('target.display', `Unknown display profile "${theme.target.display}".`, {
      path: 'target.display',
    });
  else {
    if (display.width !== theme.layout.width || display.height !== theme.layout.height) {
      out.error(
        'layout.size',
        `Layout is ${theme.layout.width}×${theme.layout.height} but the display "${display.name}" is ${display.width}×${display.height}.`,
        { path: 'layout' },
      );
    }
    if (!display.verified)
      out.info(
        'target.unverified',
        `Display profile "${display.id}" has not been verified on a car by idv7lol yet.`,
      );
  }
  if (!profile)
    out.error('profile.unknown', `Unknown vehicle profile "${theme.vehicleProfile}".`, {
      path: 'vehicleProfile',
    });

  // --- palettes
  const paletteIds = Object.keys(theme.palettes);
  if (!theme.palettes[theme.palette.default])
    out.error('palette.default', `Default palette "${theme.palette.default}" does not exist.`, {
      path: 'palette.default',
    });
  for (const [mode, id] of Object.entries(theme.palette.byDriveMode)) {
    if (id && !theme.palettes[id])
      out.error('palette.drive-mode', `Palette "${id}" for driving mode ${mode} does not exist.`, {
        path: `palette.byDriveMode.${mode}`,
      });
  }
  for (const [id, pal] of Object.entries(theme.palettes)) {
    for (const token of REQUIRED_PALETTE_TOKENS) {
      if (!pal.colors[token])
        out.error(
          'palette.missing-token',
          `Palette "${id}" lacks the required token "$${token}".`,
          { path: `palettes.${id}.colors.${token}` },
        );
    }
    const bg = parseColor(pal.colors['background'] ?? '#000');
    const text = parseColor(pal.colors['text'] ?? '#fff');
    const muted = parseColor(pal.colors['text-muted'] ?? '#888');
    if (contrastRatio(bg, text) < 4.5)
      out.warning(
        'palette.contrast',
        `Palette "${id}": text on background has low contrast (${contrastRatio(bg, text).toFixed(1)}:1, aim for 4.5:1).`,
        { path: `palettes.${id}` },
      );
    if (contrastRatio(bg, muted) < 3)
      out.warning(
        'palette.contrast-muted',
        `Palette "${id}": muted text on background is hard to read (${contrastRatio(bg, muted).toFixed(1)}:1).`,
        { path: `palettes.${id}` },
      );
  }
  const usedTokens = new Set<string>();
  for (const { color, path } of colorsOf(
    { layout: theme.layout, components: theme.components, animations: theme.animations },
    '',
  )) {
    const token = color.slice(1);
    usedTokens.add(token);
    const missingIn = paletteIds.filter((id) => !theme.palettes[id]!.colors[token]);
    if (missingIn.length)
      out.error(
        'palette.unknown-token',
        `Colour token "${color}" is not defined in palette(s): ${missingIn.join(', ')}.`,
        { path },
      );
  }
  if (
    !usedTokens.has('background') &&
    typeof theme.layout.background === 'string' &&
    !theme.layout.background.startsWith('$')
  ) {
    out.info(
      'layout.background-literal',
      'The layout background is a literal colour; palettes cannot change it.',
    );
  }

  // --- components
  const flat = flattenComponents(theme.components);
  const ids = new Map<string, number>();
  for (const f of flat) ids.set(f.component.id, (ids.get(f.component.id) ?? 0) + 1);
  for (const [id, n] of ids)
    if (n > 1)
      out.error('component.duplicate-id', `Component id "${id}" is used ${n} times.`, {
        componentId: id,
      });

  for (const f of flat) {
    const c = f.component;
    const cid = c.id;
    // fonts
    for (const { path } of styleFonts(c)) {
      const fontId = path.value;
      if (!theme.fonts[fontId])
        out.error('font.unknown', `Font "${fontId}" is not defined in the theme's fonts.`, {
          componentId: cid,
          path: path.path,
        });
    }
    // bindings
    const bindings: Array<{ b: Component['binding']; path: string }> = [
      { b: c.binding, path: 'binding' },
    ];
    if (c.type === 'status.panel')
      c.props.rows.forEach((r, i) =>
        bindings.push({ b: r.binding, path: `props.rows[${i}].binding` }),
      );
    for (const { b, path } of bindings) {
      if (!b) continue;
      const def = getSignal(b.signal);
      if (!def) {
        out.error('signal.unknown', `Signal "${b.signal}" is not in the catalog.`, {
          componentId: cid,
          path,
        });
        continue;
      }
      if (profile && !profileHasSignal(profile, b.signal))
        out.warning(
          'signal.profile',
          `Signal "${b.signal}" is not available on vehicle profile "${profile.name}"; the component will show its fallback.`,
          { componentId: cid, path },
        );
      if (def.availability === 'experimental')
        out.warning(
          'signal.experimental',
          `Signal "${b.signal}" is experimental and not verified on real hardware.`,
          { componentId: cid, path },
        );
      else if (def.availability === 'model-dependent')
        out.info(
          'signal.model-dependent',
          `Signal "${b.signal}" depends on the engine/model (${def.description}).`,
          { componentId: cid, path },
        );
      if (b.unit && !sameDimension(def.unit, b.unit))
        out.error('binding.unit', `Unit "${b.unit}" cannot display "${b.signal}" (${def.unit}).`, {
          componentId: cid,
          path: `${path}.unit`,
        });
      if (b.min !== undefined && b.max !== undefined && b.min >= b.max)
        out.error('binding.range', `Binding range min (${b.min}) must be below max (${b.max}).`, {
          componentId: cid,
          path,
        });
      if (
        def.kind !== 'number' &&
        (c.type === 'gauge.arc' || c.type === 'gauge.bar' || c.type === 'indicator.shiftlights')
      ) {
        out.warning(
          'binding.kind',
          `Signal "${b.signal}" is ${def.kind}; a gauge expects a number.`,
          { componentId: cid, path },
        );
      }
    }
    if (
      (c.type === 'gauge.arc' ||
        c.type === 'gauge.bar' ||
        c.type === 'value.digital' ||
        c.type === 'indicator.shiftlights') &&
      !c.binding
    ) {
      out.warning(
        'binding.missing',
        `${c.type} "${cid}" has no signal bound and will show nothing useful.`,
        { componentId: cid, path: 'binding' },
      );
    }
    for (const s of conditionSignals(c.visibleWhen))
      if (!getSignal(s))
        out.error('signal.unknown', `Condition uses unknown signal "${s}".`, {
          componentId: cid,
          path: 'visibleWhen',
        });
    // animations
    c.animations.forEach((a, i) => {
      if (!theme.animations[a.clip])
        out.error('animation.unknown', `Animation clip "${a.clip}" does not exist.`, {
          componentId: cid,
          path: `animations[${i}].clip`,
        });
      if (a.trigger.on === 'change' && !getSignal(a.trigger.signal))
        out.error(
          'signal.unknown',
          `Animation trigger uses unknown signal "${a.trigger.signal}".`,
          { componentId: cid, path: `animations[${i}].trigger` },
        );
      if ('condition' in a.trigger)
        for (const s of conditionSignals(a.trigger.condition))
          if (!getSignal(s))
            out.error('signal.unknown', `Animation trigger uses unknown signal "${s}".`, {
              componentId: cid,
              path: `animations[${i}].trigger`,
            });
    });
    if (c.type === 'image' && c.props.speedFrom && !getSignal(c.props.speedFrom.signal))
      out.error(
        'signal.unknown',
        `The animation's speed follows unknown signal "${c.props.speedFrom.signal}".`,
        { componentId: cid, path: 'props.speedFrom.signal' },
      );
    // assets
    if (c.type === 'image' && !theme.assets[c.props.asset])
      out.error('asset.unknown', `Image asset "${c.props.asset}" is not defined.`, {
        componentId: cid,
        path: 'props.asset',
      });
    if (
      c.type === 'telltale' &&
      c.props.icon === 'custom' &&
      (!c.props.asset || !theme.assets[c.props.asset])
    )
      out.error('asset.unknown', `Custom telltale needs an existing asset.`, {
        componentId: cid,
        path: 'props.asset',
      });
    // zones
    const zones =
      c.type === 'gauge.arc' || c.type === 'gauge.bar'
        ? c.props.fill.zones
        : c.type === 'value.digital'
          ? c.props.zones
          : [];
    zones.forEach((z, i) => {
      if (z.from >= z.to)
        out.error('zone.range', `Zone ${i} of "${cid}" has from (${z.from}) ≥ to (${z.to}).`, {
          componentId: cid,
          path: `zones[${i}]`,
        });
    });
    // glyph coverage
    for (const text of literalTexts(c)) {
      const missing = missingGlyphs(text);
      if (missing.length)
        out.warning(
          'text.glyphs',
          `"${text.slice(0, 24)}" uses characters the car font cannot draw: ${missing.map((m) => `"${m}"`).join(' ')}.`,
          { componentId: cid, hint: 'They are skipped on the car; the preview still shows them.' },
        );
    }
    // gauge numerals running into each other (a 0–260 km/h dial labelled at every tick)
    if (c.type === 'gauge.arc') {
      const { min, max } = bindingRange(c.binding);
      const pair = arcLabelOverlap(c, min, max);
      if (pair)
        out.warning(
          'gauge.labels-overlap',
          `Numerals of "${cid}" run into each other ("${pair[0]}" and "${pair[1]}").`,
          {
            componentId: cid,
            hint: 'Label fewer ticks (Labels › every), use a divisor, shrink the numerals or make the gauge bigger.',
          },
        );
    }
    // legibility: text colour vs layout background in each palette
    const textColor = textColorOf(c);
    if (textColor && INFORMATIVE_TYPES.has(c.type)) {
      for (const [pid, pal] of Object.entries(theme.palettes)) {
        const fg = textColor.startsWith('$') ? pal.colors[textColor.slice(1)] : textColor;
        const bgRef = fillColor(theme.layout.background) ?? '#000';
        const bg = bgRef.startsWith('$') ? pal.colors[bgRef.slice(1)] : bgRef;
        if (fg && bg && bg !== 'transparent') {
          const ratio = contrastRatio(parseColor(fg), parseColor(bg));
          if (ratio < 3)
            out.warning(
              'legibility.contrast',
              `"${cid}" text has low contrast against the background in palette "${pid}" (${ratio.toFixed(1)}:1).`,
              { componentId: cid },
            );
        }
      }
    }
  }

  // --- geometry
  for (const id of outOfBounds(theme))
    out.warning(
      'layout.out-of-bounds',
      `Component "${id}" extends outside the ${theme.layout.width}×${theme.layout.height} layout.`,
      { componentId: id },
    );
  for (const o of reservedZoneOverlaps(theme)) {
    const c = flat.find((f) => f.component.id === o.componentId)?.component;
    if (!c) continue;
    if (o.zone.kind === 'keep-clear' && INFORMATIVE_TYPES.has(c.type))
      out.error(
        'layout.keep-clear',
        `Component "${o.componentId}" enters the keep-clear zone "${o.zone.name}" (not visible on the car's glass).`,
        { componentId: o.componentId, hint: 'Move or shrink the component.' },
      );
    else if (o.zone.kind === 'keep-clear')
      out.info(
        'layout.keep-clear-decor',
        `Decorative "${o.componentId}" extends into "${o.zone.name}"; that part is not visible on the car.`,
        { componentId: o.componentId },
      );
    else if (o.zone.kind === 'factory' && INFORMATIVE_TYPES.has(c.type))
      out.warning(
        'layout.reserved',
        `Component "${o.componentId}" overlaps "${o.zone.name}", where the factory cluster draws over custom content.`,
        { componentId: o.componentId, hint: 'Keep essential readings out of factory zones.' },
      );
    else if (o.zone.kind === 'factory')
      out.info(
        'layout.reserved-decor',
        `Decorative "${o.componentId}" overlaps "${o.zone.name}"; it will be partly hidden by factory content.`,
        { componentId: o.componentId },
      );
  }

  // The car app ends the layout at the cluster's own bottom strip by default: drawn over it, some
  // KOMBIs (M cars among them) leave black boxes over the layout until the head unit restarts.
  const strip = display?.reservedZones.find((z) => z.id === 'bottom-strip');
  if (strip) {
    for (const f of flat) {
      const c = f.component;
      if (c.type === 'group' || !c.visible || c.rotation) continue;
      if (drawnBottom(f.absY, c) <= strip.y) continue;
      if (INFORMATIVE_TYPES.has(c.type))
        out.warning(
          'layout.bottom-strip',
          `"${c.id}" reaches below y ${strip.y}; by default the car shows its own bottom strip there and cuts the layout off.`,
          {
            componentId: c.id,
            hint: `Keep readings above y ${strip.y}. The car app's setting Bottom strip > Covered by the layout draws it whole, but some cars then show black boxes.`,
          },
        );
      else
        out.info(
          'layout.bottom-strip-decor',
          `"${c.id}" reaches below y ${strip.y}; by default the car cuts it off there so the cluster's own bottom strip shows.`,
          { componentId: c.id },
        );
    }
  }

  // --- the map window: the car's renderer hosts one map, in a window of at least 64x32
  {
    const maps = flat.filter((f) => f.component.type === 'map' && f.component.visible);
    for (const f of maps.slice(1))
      out.error(
        'map.multiple',
        `"${f.component.id}" is a second map window; the car shows one map.`,
        {
          componentId: f.component.id,
          hint: 'Keep one map window in the theme.',
        },
      );
    for (const f of maps) {
      const c = f.component;
      if (c.width < MAP_MIN_SIZE.width || c.height < MAP_MIN_SIZE.height)
        out.error(
          'map.small',
          `"${c.id}" is ${Math.round(c.width)}x${Math.round(c.height)}; the car draws no map smaller than ${MAP_MIN_SIZE.width}x${MAP_MIN_SIZE.height}.`,
          { componentId: c.id },
        );
      if (
        f.absX < 0 ||
        f.absY < 0 ||
        f.absX + c.width > theme.layout.width ||
        f.absY + c.height > theme.layout.height
      )
        out.error(
          'map.outside',
          `"${c.id}" must be inside the layout; the car refuses a map window that is not.`,
          {
            componentId: c.id,
          },
        );
    }
    if (maps.length)
      out.info(
        'map.needs',
        'The map window shows a map only while another app draws one on the cluster (Waze, Android Auto or CarPlay maps through waze-on-cluster) and cluster-render is 0.8.2 or newer; otherwise it shows its fill.',
        { componentId: maps[0]!.component.id },
      );
  }

  // --- compiler mapping: layer budget and shader sanity
  const build = buildPieces(theme);
  out.findings.push(...build.findings);
  const layers = build.pieces.length + build.images.length;
  // The car app refuses a package with a layer far outside the panel (usb_themes.js `inside`):
  // a gauge on a very large circle, of which only a slice shows, is such a layer.
  {
    const W = theme.layout.width;
    const H = theme.layout.height;
    const far = new Set<string>();
    for (const p of [...build.pieces, ...build.images])
      if (p.x < -W || p.y < -H || p.x + p.w > 2 * W || p.y + p.h > 2 * H) far.add(p.componentId);
    for (const id of far)
      out.error(
        'layout.too-large',
        `"${id}" needs a layer that reaches more than a panel's size outside the layout; the car refuses the theme.`,
        {
          componentId: id,
          hint: 'Make its box smaller: a smaller circle with a wider sweep draws the same arc.',
        },
      );
  }
  if (layers > RENDERER_LIMITS.layersPerApp)
    out.error(
      'budget.layers',
      `The theme needs ${layers} renderer layers; the cluster renderer allows ${RENDERER_LIMITS.layersPerApp} per app.`,
      { hint: 'Remove components or merge texts; see the Layers panel cost column.' },
    );
  else if (layers > RENDERER_LIMITS.layersRecommended)
    out.warning(
      'budget.layers',
      `The theme needs ${layers} renderer layers; keep it under ${RENDERER_LIMITS.layersRecommended} so other apps still fit (hard limit ${RENDERER_LIMITS.layersPerApp}).`,
    );
  if (layers === 0) out.warning('budget.empty', 'The theme has no visible components.');
  const atlasBytes = new Set(Object.values(theme.fonts).map((f) => f.family)).size * 344_064;
  // Animations, custom icons and needle pictures are each an asset; so is each glyph atlas used.
  const sprites = build.images.filter((i) => i.sprite).length;
  const textures = build.pieces.filter((p) => p.texture).length;
  const atlases = Math.max(1, familiesOf(build.pieces, defaultFamily(theme)).size);
  if (sprites + textures + atlases > RENDERER_LIMITS.assetsPerClient) {
    out.error(
      'budget.assets',
      `${sprites} animations and ${textures} custom icons or needle pictures are placed but the car allows ${RENDERER_LIMITS.assetsPerClient - atlases} together.`,
      { hint: 'Remove some animations, custom icons or needle pictures from the layout.' },
    );
  }
  // cluster-render charges image layers and uncompressed assets twice their size against its
  // pixel memory, compressed assets once (PROTOCOL.md, "Choosing a pixel format"): pictures and
  // glyph atlases twice, animations (etc2rgba, a byte a pixel) once.
  const imageBytes = build.images.reduce(
    (sum, i) => sum + (i.format === 'etc2rgba' ? i.iw * i.ih : 2 * i.iw * i.ih * 4),
    0,
  );
  // pictures pieces sample: uncompressed assets, charged twice
  const textureBytes = build.pieces.reduce(
    (sum, p) =>
      sum + (p.texture ? 2 * p.texture.w * p.texture.h * (p.texture.format === 'r8' ? 1 : 4) : 0),
    0,
  );
  if (imageBytes + textureBytes > 0) {
    const mib = (n: number) => (n / (1024 * 1024)).toFixed(1);
    const total = imageBytes + textureBytes + 2 * atlasBytes;
    const limit = RENDERER_LIMITS.pixelMemoryBytes;
    if (total > limit) {
      out.error(
        'budget.images',
        `Images need ${mib(total)} MiB of renderer memory; the cluster renderer has ${mib(limit)} MiB for all apps.`,
        {
          hint: 'Make images smaller or remove some: memory depends on their size on the cluster.',
        },
      );
    } else if (total > limit * 0.6) {
      out.warning(
        'budget.images',
        `Images need ${mib(total)} MiB of the renderer's ${mib(limit)} MiB, shared with other apps.`,
        { hint: 'Smaller images leave room for other apps and load faster.' },
      );
    }
  }
  for (const [kind, src] of Object.entries(SHADERS))
    for (const p of lintShader(src)) out.error('shader.lint', `Shader ${kind}: ${p}`);

  const report = finish(out);
  report.theme = theme;
  report.layers = layers;
  return report;
}

function finish(out: Collector): ValidationReport {
  const errors = out.findings.filter((f) => f.severity === 'error');
  const warnings = out.findings.filter((f) => f.severity === 'warning');
  const infos = out.findings.filter((f) => f.severity === 'info');
  return { ok: errors.length === 0, errors, warnings, infos };
}

function* styleFonts(c: Component): Generator<{ path: { path: string; value: string } }> {
  const walk = function* (
    v: unknown,
    path: string,
  ): Generator<{ path: { path: string; value: string } }> {
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) {
      for (let i = 0; i < v.length; i++) yield* walk(v[i], `${path}[${i}]`);
      return;
    }
    const o = v as Record<string, unknown>;
    if (typeof o['font'] === 'string' && typeof o['size'] === 'number')
      yield { path: { path: `${path}.font`, value: o['font'] } };
    for (const [k, val] of Object.entries(o))
      if (k !== 'children') yield* walk(val, path ? `${path}.${k}` : k);
  };
  yield* walk(c.props, 'props');
}

function* literalTexts(c: Component): Generator<string> {
  switch (c.type) {
    case 'text':
      yield c.props.text.replace(/\{value\}|\{unit\}/g, '');
      break;
    case 'value.digital':
      if (c.props.label) yield c.props.label;
      break;
    case 'status.panel':
      for (const r of c.props.rows) yield r.label;
      break;
    case 'indicator.gear':
      for (const v of Object.values(c.props.mapping)) yield v;
      break;
    case 'alert':
      yield c.props.text;
      break;
  }
}

function textColorOf(c: Component): Color | undefined {
  switch (c.type) {
    case 'text':
      return c.props.style.color;
    case 'value.digital':
      return c.props.valueStyle.color;
    case 'clock':
      return c.props.style.color;
    case 'indicator.gear':
      return c.props.style.color;
    case 'status.panel':
      return c.props.valueStyle.color;
    case 'alert':
      return c.props.style.color;
    case 'gauge.arc':
      return c.props.labels.show ? c.props.labels.style.color : undefined;
    default:
      return undefined;
  }
}
