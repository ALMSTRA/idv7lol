import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SignalBus } from '@idv7lol/vehicle-signals';
import { parseRecording, Replayer } from '../../packages/simulator/src/recorder.js';

const require = createRequire(import.meta.url);
// The car app is CommonJS for Node 8; load it as the head unit would.
const DT = require('./drive_themes.js') as {
  MODES: string[][];
  HOLD_MS: number;
  GAP_MS: number;
  ModeFilter: new () => {
    update(mode: string | null, now: number): string | null;
    waiting(now: number): { mode: string; inMs: number } | null;
  };
  choose(
    settings: { get(k: string): unknown },
    mode: string | null,
    themeKey: string,
    known: (k: string) => boolean,
  ): { key: string | null; factory: boolean; from: string };
  parkedOf(store: unknown): boolean;
  Preview: new (ms?: number) => {
    start(key: string, now: number): void;
    stop(): void;
    active(now: number): string | null;
    left(now: number): number;
  };
  modeName(m: string): string;
};
const CC = require('./check_control.js') as {
  WINDOW: { x: number; y: number; w: number; h: number };
  listed(msg: unknown): number[];
  CheckControlWindow: new () => {
    feed(msg: unknown, now: number): boolean;
    tick(now: number): boolean;
  };
};
const { DriveRecorder, fileName } = require('./drive_recorder.js') as {
  DriveRecorder: new (o: object) => {
    tick(store: unknown, now: number, on: boolean): void;
    list(): string[];
    copyToSticks(): number;
    recording: boolean;
    status(): string;
  };
  fileName(at: number): string;
};
const { SignalStore } = require('./signals.js') as {
  SignalStore: new () => {
    set(id: string, v: unknown, at?: number): void;
    invalidate(id: string): void;
  };
};

const settingsOf = (o: Record<string, unknown>) => ({ get: (k: string) => o[k] });

describe('a theme per drive mode', () => {
  it('has a setting for every drive.mode value the car app decodes', () => {
    const app = JSON.parse(readFileSync(new URL('./app.json', import.meta.url), 'utf8')) as {
      settings: Array<{ key: string; default: string; options: string[][] }>;
    };
    for (const [mode, key] of DT.MODES) {
      const s = app.settings.find((x) => x.key === key);
      expect(s, mode).toBeTruthy();
      expect(s!.default).toBe('theme');
      expect(s!.options.map((o) => o[0]).slice(0, 2)).toEqual(['theme', 'factory']);
      expect(s!.options.map((o) => o[0])).toContain('idv7lol-modern');
    }
  });

  it('switches only after a mode held 6 s, and at most once every 20 s', () => {
    const f = new DT.ModeFilter();
    expect(f.update('COMFORT', 0)).toBe('COMFORT'); // the first mode counts at once
    expect(f.update('SPORT', 1000)).toBe('COMFORT');
    expect(f.update('SPORT', 1000 + DT.HOLD_MS - 1)).toBe('COMFORT');
    expect(f.update('SPORT', 1000 + DT.HOLD_MS)).toBe('SPORT');
    // back to Comfort: it holds 6 s, but 20 s haven't passed since the last change
    const t = 1000 + DT.HOLD_MS;
    expect(f.update('COMFORT', t + 1000)).toBe('SPORT');
    expect(f.update('COMFORT', t + 8000)).toBe('SPORT');
    expect(f.waiting(t + 8000)).toEqual({ mode: 'COMFORT', inMs: DT.GAP_MS - 8000 });
    expect(f.update('COMFORT', t + DT.GAP_MS)).toBe('COMFORT');
  });

  it('forgets a mode passed through on the way, and keeps the mode when none is reported', () => {
    const f = new DT.ModeFilter();
    f.update('COMFORT', 0);
    f.update('SPORT', 30000);
    f.update('SPORT_PLUS', 33000); // Sport held only 3 s
    expect(f.update('SPORT_PLUS', 38000)).toBe('COMFORT');
    expect(f.update('SPORT_PLUS', 39000)).toBe('SPORT_PLUS');
    expect(f.update(null, 99000)).toBe('SPORT_PLUS');
  });

  it("chooses the mode's theme, BMW original, or the Theme setting's", () => {
    const known = (k: string) => ['a', 'b'].includes(k);
    const s = settingsOf({
      modeThemeSport: 'b',
      modeThemeSportPlus: 'factory',
      modeThemeEcoPro: 'gone',
    });
    expect(DT.choose(s, 'SPORT', 'a', known)).toMatchObject({
      key: 'b',
      factory: false,
      from: 'mode',
    });
    expect(DT.choose(s, 'SPORT_PLUS', 'a', known)).toMatchObject({ key: null, factory: true });
    expect(DT.choose(s, 'COMFORT', 'a', known)).toMatchObject({ key: 'a', from: 'theme' });
    // a theme that is no longer in the app falls back to the Theme setting's
    expect(DT.choose(s, 'ECO_PRO', 'a', known)).toMatchObject({ key: 'a', from: 'theme' });
    expect(DT.choose(s, null, 'a', known)).toMatchObject({ key: 'a', factory: false });
    expect(DT.modeName('SPORT_PLUS')).toBe('Sport+');
  });
});

describe('Try 10 s', () => {
  it('is allowed only in P or with the parking brake on, never moving', () => {
    const st = new SignalStore();
    expect(DT.parkedOf(st)).toBe(false); // nothing known: not parked
    st.set('transmission.gear', 'D');
    st.set('vehicle.speed', 0);
    expect(DT.parkedOf(st)).toBe(false);
    st.set('chassis.handbrake', true);
    expect(DT.parkedOf(st)).toBe(true);
    st.set('vehicle.speed', 12);
    expect(DT.parkedOf(st)).toBe(false);
    st.set('chassis.handbrake', false);
    st.set('vehicle.speed', 0);
    st.set('transmission.gear', 'P');
    expect(DT.parkedOf(st)).toBe(true);
    st.invalidate('transmission.gear');
    expect(DT.parkedOf(st)).toBe(false);
  });

  it('ends by itself after 10 s, or when stopped', () => {
    const p = new DT.Preview();
    p.start('kb-neon', 1000);
    expect(p.active(1000)).toBe('kb-neon');
    expect(p.left(1500)).toBe(10);
    expect(p.active(10999)).toBe('kb-neon');
    expect(p.active(11000)).toBeNull();
    p.start('kb-neon', 20000);
    p.stop();
    expect(p.active(20001)).toBeNull();
    // a clock that jumps back does not keep it on
    p.start('kb-neon', 50000);
    expect(p.active(1000)).toBeNull();
  });
});

describe('Check Control pop-ups (KombiIF statusMenuCCMessage)', () => {
  const msg = (a: number, b = 0, c = 0) => ({
    numberCheckControlMessage1: a,
    numberCheckControlMessage2: b,
    numberCheckControlMessage3: c,
  });

  it('reads the listed numbers, leaving out none, empty and not available', () => {
    expect(CC.listed(msg(40, 65534, 65535))).toEqual([40]);
    expect(CC.listed(msg(0))).toEqual([]);
    expect(CC.listed(null)).toEqual([]);
    expect(CC.WINDOW).toEqual({ x: 740, y: 570, w: 580, h: 150 });
  });

  it('opens while a new message is listed and closes when it leaves', () => {
    const w = new CC.CheckControlWindow();
    expect(w.feed(msg(0), 0)).toBe(false);
    expect(w.feed(msg(40), 100)).toBe(true);
    expect(w.tick(60000)).toBe(true);
    expect(w.feed(msg(0), 61000)).toBe(false);
    // the same number coming back opens it again
    expect(w.feed(msg(40), 62000)).toBe(true);
  });

  it('closes after 12 s for message 275, which stays listed after its pop-up', () => {
    const w = new CC.CheckControlWindow();
    expect(w.feed(msg(275), 0)).toBe(true);
    expect(w.tick(11999)).toBe(true);
    expect(w.tick(12000)).toBe(false);
    expect(w.feed(msg(275), 13000)).toBe(false); // still listed: not opened again
    expect(w.feed(msg(275, 40), 14000)).toBe(true); // 40 joins
    expect(w.tick(40000)).toBe(true);
    expect(w.feed(msg(275), 41000)).toBe(false); // 40 left
  });
});

describe('Record drives', () => {
  const dir = () => mkdtempSync(join(tmpdir(), 'idv7lol-rec-'));

  it("writes the simulator's recording format, which replays", () => {
    const data = dir();
    const rec = new DriveRecorder({ dataDir: data, roots: [] });
    const st = new SignalStore();
    const t0 = Date.UTC(2026, 11, 5, 10, 8, 0);
    for (let i = 0; i <= 30; i++) {
      const now = t0 + i * 100;
      st.set('vehicle.speed', 50 + i * 0.12345, now);
      st.set('transmission.gear', i < 20 ? '3' : '4', now);
      st.set('chassis.handbrake', false, now);
      rec.tick(st, now, true);
    }
    expect(rec.recording).toBe(true);
    rec.tick(st, t0 + 3100, false); // the car data stopped: the file ends
    expect(rec.recording).toBe(false);
    const files = rec.list();
    expect(files).toEqual([fileName(t0)]);
    expect(files[0]).toBe('drive-2026-12-05T10-08-00Z.json');
    const r = parseRecording(readFileSync(join(data, 'recordings', files[0]!), 'utf8'));
    expect(r).toMatchObject({ formatVersion: 1, intervalMs: 100, durationMs: 3000 });
    expect(r.signals['transmission.gear']).toEqual([
      [0, '3'],
      [2000, '4'],
    ]);
    expect(r.signals['chassis.handbrake']).toEqual([[0, false]]);
    expect(r.signals['vehicle.speed']![1]).toEqual([100, 50.123]);
    const bus = new SignalBus(() => 0);
    new Replayer(r, false).advance(2500, bus, 0);
    expect(bus.get('transmission.gear')!.value).toBe('4');
  });

  it('records nothing while off, keeps the newest files and copies them to a stick', () => {
    const data = dir();
    const media = dir();
    mkdirSync(join(media, 'STICK', 'idv7lol'), { recursive: true });
    mkdirSync(join(media, 'OTHER'));
    const rec = new DriveRecorder({ dataDir: data, roots: [media], keep: 2, maxMs: 1000 });
    const st = new SignalStore();
    rec.tick(st, 0, false);
    expect(rec.list()).toEqual([]);
    const t0 = Date.UTC(2026, 0, 1);
    for (let i = 0; i <= 40; i++) {
      st.set('engine.rpm', 800 + i, t0 + i * 100);
      rec.tick(st, t0 + i * 100, true); // a new file every second
    }
    rec.tick(st, t0 + 5000, false);
    expect(rec.list()).toHaveLength(2);
    expect(rec.copyToSticks()).toBe(2);
    expect(readdirSync(join(media, 'STICK', 'idv7lol', 'recordings')).sort()).toEqual(rec.list());
    expect(rec.copyToSticks()).toBe(0); // already there
    expect(readdirSync(join(media, 'OTHER'))).toEqual([]);
    expect(rec.status()).toMatch(/^2 kept in /);
  });

  it('says so when it cannot write', () => {
    const data = dir();
    writeFileSync(join(data, 'recordings'), 'a file where the folder should be');
    const rec = new DriveRecorder({ dataDir: data, roots: [], flushMs: 100 });
    const st = new SignalStore();
    st.set('engine.rpm', 900, 0);
    rec.tick(st, 0, true);
    rec.tick(st, 200, true);
    expect(rec.status()).toMatch(/^cannot write recordings/);
  });
});
