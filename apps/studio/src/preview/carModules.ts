/**
 * The car app's own engine (CommonJS for Node 8), loaded through the Vite
 * plugin in vite.config.ts so the shader preview runs exactly the code the
 * head unit runs.
 */
import engine from '../../../idv7lol/engine.js?car';
import units from '../../../idv7lol/units.js?car';
import options from '../../../idv7lol/options.js?car';

export interface CarEngine {
  shown: boolean;
  tick(): void;
  setTheme(theme: unknown, fonts?: unknown): void;
  setShown(want: boolean): void;
  status(): { layers: number; failed: boolean; shown: boolean };
}

export type CarEngineClass = new (opts: Record<string, unknown>) => CarEngine;

export function carEngineClass(): CarEngineClass {
  return (engine as { ClusterEngine: CarEngineClass }).ClusterEngine;
}

/** Where the car app ends a layout so the cluster's own bottom strip shows (its default). */
export function carStripY(): number {
  return (engine as { STRIP_Y: number }).STRIP_Y;
}

/** A compiled theme in a unit system, swapped as the car app swaps it (units.js). */
export function carThemeInUnits<T>(theme: T, system: string): T {
  const u = units as {
    SYSTEMS: Record<string, string[]>;
    applyUnits(theme: unknown, groups: string[]): unknown;
  };
  return u.applyUnits(theme, u.SYSTEMS[system] ?? []) as T;
}

/**
 * A compiled theme in a unit system with the options picked for the preview, swapped as the car
 * app swaps them (units.js, then options.js).
 */
export function carThemeShown<T>(theme: T, system: string, choices: Record<string, string>): T {
  const u = units as { SYSTEMS: Record<string, string[]> };
  const o = options as {
    applyOptions(theme: unknown, choices: Record<string, string>, groups: string[]): unknown;
  };
  const groups = u.SYSTEMS[system] ?? [];
  return o.applyOptions(carThemeInUnits(theme, system), choices, groups) as T;
}
