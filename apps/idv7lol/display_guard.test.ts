import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
interface Trip {
  theme: string;
  at: number;
  ms: number | null;
}
const { DisplayGuard, WINDOW_MS } = require('./display_guard.js') as {
  DisplayGuard: new (s: object) => {
    trip(): Trip | null;
    lost(ms: number, hold: string | null, theme: string, now: number): boolean;
    quarantined(theme: string, now: number): void;
    clear(): void;
  };
  WINDOW_MS: number;
};

function saved(values: Record<string, unknown> = { show: 'on' }) {
  return {
    values,
    get: (k: string) => values[k],
    set: (k: string, v: unknown) => {
      values[k] = v;
    },
  };
}

describe('display guard (issue #30)', () => {
  it('turns Show off at the first cluster restart, and it is still off at the next start', () => {
    const s = saved();
    // the reporter's log: the display service went 2530 ms after the mapping
    expect(new DisplayGuard(s).lost(2530, null, 'Modern', 1000)).toBe(true);
    expect(s.values.show).toBe('off');
    const next = new DisplayGuard(s);
    expect(next.trip()).toEqual({ theme: 'Modern', at: 1000, ms: 2530 });
    next.clear();
    expect(next.trip()).toBeNull();
  });

  it('leaves Show alone when the car switches on or off, or long after the layout changed', () => {
    const s = saved();
    const guard = new DisplayGuard(s);
    expect(guard.lost(500, 'drop', 'Modern', 0)).toBe(false);
    expect(guard.lost(500, 'wait', 'Modern', 0)).toBe(false);
    expect(guard.lost(WINDOW_MS + 1, null, 'Modern', 0)).toBe(false);
    expect(s.values.show).toBe('on');
    expect(guard.trip()).toBeNull();
  });

  it('turns Show off when the renderer keeps the app off, and survives a broken setting', () => {
    const s = saved({ show: 'on', _displayGuard: '{oops' });
    const guard = new DisplayGuard(s);
    expect(guard.trip()).toBeNull();
    guard.quarantined('Modern', 5);
    expect(s.values.show).toBe('off');
    expect(guard.trip()).toEqual({ theme: 'Modern', at: 5, ms: null });
  });
});
