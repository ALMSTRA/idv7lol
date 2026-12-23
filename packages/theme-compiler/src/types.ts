import type { Binding, Color, Condition, Theme, Zone } from '@idv7lol/theme-schema';
import type { PreviewPrim } from './preview.js';

/** Severity of a validation finding. Errors block compilation. */
export type Severity = 'error' | 'warning' | 'info';

export interface Finding {
  severity: Severity;
  /** Stable machine code, e.g. "signal.unknown". */
  code: string;
  message: string;
  /** JSON path or component id the finding refers to. */
  path?: string;
  componentId?: string;
  /** Suggested fix, when there is an obvious one. */
  hint?: string;
}

export interface ValidationReport {
  ok: boolean;
  errors: Finding[];
  warnings: Finding[];
  infos: Finding[];
  /** The parsed theme when the schema was valid. */
  theme?: Theme;
  /** Exact layer count from the compiler mapping. */
  layers?: number;
}

/* -------------------------------------------------------------------------- */
/* Compiled output consumed by the MGU runtime                                */
/* -------------------------------------------------------------------------- */

export type ShaderKind =
  | 'flat'
  | 'arc-band'
  | 'arc-ticks'
  | 'needle'
  | 'bar'
  | 'bar-ticks'
  | 'text'
  | 'shiftlights'
  | 'telltale'
  | 'panel'
  | 'sprite'
  | 'band'
  | 'mask'
  | 'needle-image'
  | 'map'
  | 'flat-hole';

/** A static uniform: numbers sent once when the layer is made. */
export type StaticUniforms = Record<string, number[]>;

/** Colour uniforms: palette tokens or literals, resolved by the runtime per palette. */
export type ColorUniforms = Record<string, Color>;

export interface CompiledBinding extends Binding {
  /** Catalog range in display units, filled by the compiler. */
  rangeMin: number;
  rangeMax: number;
  /** Signal kind from the catalog. */
  kind: 'number' | 'boolean' | 'enum' | 'string';
  /** Unit the catalog delivers the signal in (before display conversion). */
  catalogUnit: string;
  /** Unit symbol in display units. */
  unitSymbol: string;
}

/** How the runtime derives dynamic state for a piece. */
export type Dynamic =
  | { kind: 'norm'; uniform: string; binding: CompiledBinding }
  | { kind: 'angle'; uniform: string; binding: CompiledBinding; from: number; sweep: number }
  | {
      kind: 'text';
      binding?: CompiledBinding;
      /** Literal text, with {value} and {unit} placeholders. */
      template: string;
      format: string;
      /** 0 left, 0.5 centre, 1 right */
      align: number;
      tracking: number;
      uppercase: boolean;
      /** Secondary text appended with the secondary colour (e.g. a unit). */
      secondary?: { text: string; scale: number };
      zones?: Zone[];
      /** The first run goes to the left edge and the rest to the right: a data panel's row. */
      spread?: boolean;
    }
  | {
      kind: 'shiftlights';
      binding: CompiledBinding;
      from: number;
      to: number;
      count: number;
      flashAbove: number;
      flashRateHz: number;
    }
  | { kind: 'zone-color'; uniform: string; binding: CompiledBinding; zones: Zone[]; base: Color }
  | {
      kind: 'telltale';
      binding: CompiledBinding;
      onColor: Color;
      offColor: Color;
      hideWhenOff: boolean;
    }
  | {
      kind: 'clock';
      format: '24h' | '12h';
      showSeconds: boolean;
      showSuffix: boolean;
      blinkColon: boolean;
      align: number;
    }
  | {
      kind: 'gear';
      binding: CompiledBinding;
      mapping: Record<string, string>;
      modeSignal: string;
      manualColor?: Color;
    }
  | { kind: 'mode-text'; modeSignal: string };

export interface CompiledAnimationTrack {
  property: string;
  keyframes: Array<{ t: number; value: number | string; easing?: string }>;
}

export interface CompiledAnimation {
  clip: string;
  duration: number;
  loop: boolean | number;
  direction: 'normal' | 'reverse' | 'alternate';
  easing: string;
  trigger: { on: string; condition?: Condition; signal?: string };
  delay: number;
  tracks: CompiledAnimationTrack[];
}

export interface CompiledPiece {
  /** Unique key within the theme, derived from the component id. */
  key: string;
  componentId: string;
  shader: ShaderKind;
  /** Layer rect in panel pixels. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Order within the content class. */
  z: number;
  rotation: number;
  opacity: number;
  /** The layer binds the glyph atlas as `u_font`. */
  usesFont: boolean;
  /** The font family it draws with, when it isn't the theme's first (CompiledTheme.fonts[0]). */
  font?: string;
  /** The layer wants `u_time` from the renderer. */
  usesTime: boolean;
  statics: StaticUniforms;
  colors: ColorUniforms;
  dynamics: Dynamic[];
  visibleWhen?: Condition;
  animations: CompiledAnimation[];
  /** Part of an alert (CompiledAlert.id): shown only while that alert wins. */
  alert?: string;
  /**
   * A picture the layer samples as `sampler` (a custom icon's mask, a needle picture): `file` in
   * the bundle, R8 or RGBA8, `w`×`h`. The car app makes it an asset of its own and binds it.
   */
  texture?: { file: string; format: 'r8' | 'rgba8'; w: number; h: number; sampler: string };
}

/** An alert: its pieces show while `when` holds and no alert of a higher priority does. */
export interface CompiledAlert {
  id: string;
  priority: number;
  flash: boolean;
  when?: Condition;
}

export interface CompiledImage {
  key: string;
  componentId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
  /** Image width/height of the pixel data. */
  iw: number;
  ih: number;
  /** File name of the pixel data in the bundle: raw RGBA8, or etc2rgba blocks with `format`. */
  file: string;
  /**
   * `etc2rgba` for an animation's atlas (cluster-render 0.5.9): ETC2 RGBA with EAC alpha, one
   * byte a pixel, sent once as an asset. Absent: raw RGBA8.
   */
  format?: 'etc2rgba';
  opacity: number;
  rotation: number;
  /** Rotation pivot in pixels from the layer's top-left. */
  pivotX: number;
  pivotY: number;
  /** Set for animated pictures: `iw`×`ih` is then the atlas holding every frame. */
  sprite?: {
    columns: number;
    rows: number;
    cellW: number;
    cellH: number;
    frames: number;
    durations: number[];
  };
  /**
   * Set when the playback speed follows a signal: `durations` are at speed `slow`, and the car
   * plays them faster up to `fast` as the signal goes from `from` to `to`.
   */
  speedFrom?: { signal: string; from: number; to: number; slow: number; fast: number };
  visibleWhen?: Condition;
}

export interface CompiledTheme {
  format: 1;
  id: string;
  name: string;
  version: string;
  author: string;
  description: string;
  compiledWith: string;
  compiledAt: string;
  target: { display: string; renderTarget: string; width: number; height: number };
  vehicleProfile: string;
  /** Colours by palette id, then token, as "#rrggbb[aa]". */
  palettes: Record<string, { name: string; colors: Record<string, string> }>;
  paletteSelection: Theme['palette'];
  /** Background colour of the layout (a token or literal); `transparent` keeps the factory cluster visible. */
  background: Color;
  /** Font families used by text pieces; each needs an atlas in the bundle. */
  fonts: string[];
  /** Shader sources by kind; pieces reference them by kind to keep the bundle small. */
  shaders: Record<string, string>;
  pieces: CompiledPiece[];
  images: CompiledImage[];
  /** Alerts in layout order (pieces carry their alert's id). */
  alerts?: CompiledAlert[];
  /** Every signal the runtime must subscribe to. */
  signals: string[];
  /** Layer count including images. */
  layers: number;
  /** A sketch of the theme for the car app's own page (preview.ts). */
  preview?: PreviewPrim[];
  /**
   * The same sketch with the theme's pictures as mosaics, when it has pictures. Apart from
   * `preview` because car apps before 0.2.17 keep only the first 160 shapes of that one and know
   * no mosaic tiles: they go on drawing `preview`.
   */
  sketch?: PreviewPrim[];
  /**
   * The pieces that differ when the driver wants other units (theme-schema unit-systems.ts):
   * `speed` for mph and miles, `temperature` for °F, `pressure` for psi. Each maps a piece's `key`
   * to that piece in those units; the car app swaps them in place. A piece is in one group at
   * most. Absent: the theme has nothing in that unit, or shows it in a unit of its author's
   * choice. Car apps before 0.2.18 ignore it.
   */
  units?: Partial<Record<'speed' | 'temperature' | 'pressure', Record<string, CompiledPiece>>>;
  /**
   * Options inside the theme and readout slots (theme-schema options.ts), as the car app swaps
   * them (apps/idv7lol/options.js). The pieces, pictures and palette colours are the theme's with
   * every option at its default. Car apps without options.js (0.2.34 and older) show the defaults.
   */
  options?: CompiledOption[];
  warnings: Finding[];
}

/** One value of a compiled option: what it changes against the theme with every default. */
export interface CompiledOptionValue {
  id: string;
  label: string;
  /** Slots: the signal it shows. */
  signal?: string;
  /** Pieces this value changes, by key (same shader and picture as the theme's). */
  pieces?: Record<string, CompiledPiece>;
  /** Pictures this value changes (place, opacity, turn), by key. */
  images?: Record<string, CompiledImage>;
  /** Palette id → token → colour for every token the option sets. */
  palettes?: Record<string, Record<string, string>>;
  /** Of `pieces`, the ones that differ in other units (as CompiledTheme.units). */
  units?: Partial<Record<'speed' | 'temperature' | 'pressure', Record<string, CompiledPiece>>>;
}

export interface CompiledOption {
  id: string;
  label: string;
  kind: 'choice' | 'slot';
  /** The value the theme's own pieces show. */
  default: string;
  values: CompiledOptionValue[];
}

export interface BundleFile {
  path: string;
  data: Uint8Array | string;
}

export interface CompileResult {
  report: ValidationReport;
  compiled?: CompiledTheme;
  /** Files to write: theme JSON, shaders, atlases, images. */
  files: BundleFile[];
}
