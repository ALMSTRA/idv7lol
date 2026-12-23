import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

type Candidate = { ecu: number; did?: string; obd?: string };
type Extra = {
  hv: boolean | null;
  handlers(): Record<string, Record<string, (v: unknown) => void>>;
  start(signals: unknown): Promise<unknown>;
  publish(now: number, mph: boolean): void;
  tick(now: number, state: { on: boolean; running: boolean }): void;
};
const { CarExtra, tyreBarOf, speedLimitOf, hvTempOf, pressureUnitOf } =
  require('./car_extra.js') as {
    CarExtra: new (opts: unknown) => Extra;
    tyreBarOf(raw: unknown, unit: string | null): number | null;
    speedLimitOf(v: unknown): number | null;
    hvTempOf(v: unknown): number | null;
    pressureUnitOf(v: unknown): string | null;
  };
const { SignalStore } = require('./signals.js') as {
  SignalStore: new () => { get(id: string): { value: unknown; at: number } | undefined };
};

const log = { info: () => undefined, warn: () => undefined };
const tick = () => new Promise((r) => setImmediate(r));
const label = (c: Candidate) => c.ecu + ':' + (c.obd ? 'OBD ' + c.obd : c.did);

/** Control units that answer the identifiers given, refuse with `refuse`, or stay silent. */
function car(answers: Record<string, number>, refuse = false) {
  const asked: string[] = [];
  const raws: Record<string, { bytes: string; why: string }> = {};
  const reader = {
    raws,
    key: label,
    read: (c: Candidate) => {
      const k = label(c);
      asked.push(k);
      raws[k] = refuse ? { bytes: '7F 22 31', why: 'NRC 31' } : { bytes: '', why: 'no reply' };
      return Promise.resolve(k in answers ? answers[k]! : null);
    },
  };
  return { asked, diag: () => ({ reader, ready: Promise.resolve(), link: { wake: () => {} } }) };
}

function make(wanted: string[], c = car({})) {
  const store = new SignalStore();
  const extra = new CarExtra({ store, log, diag: c.diag, wanted: () => wanted });
  const run = async (from: number, to: number, state = { on: true, running: true }, step = 250) => {
    for (let t = from; t < to; t += step) {
      extra.tick(t, state);
      await tick();
    }
  };
  return { store, extra, run, asked: c.asked };
}

describe('tyre pressures (car_extra.js)', () => {
  it('reads the car in bar, psi or kPa, told by its unit or by the value', () => {
    expect(tyreBarOf(23, 'BAR')).toBeCloseTo(2.3);
    expect(tyreBarOf(320, 'PSI')).toBeCloseTo(2.206, 2);
    expect(tyreBarOf(2300, 'KPA')).toBeCloseTo(2.3);
    expect(tyreBarOf(23, null)).toBeCloseTo(2.3);
    expect(tyreBarOf(320, null)).toBeCloseTo(2.206, 2);
    expect(tyreBarOf(2300, null)).toBeCloseTo(2.3);
    expect(pressureUnitOf({ unitOfMeasurementAirPressure: 3 })).toBe('PSI');
    expect(pressureUnitOf({ unitOfMeasurementAirPressure: 'BAR' })).toBe('BAR');
  });

  it('shows nothing for the values that mean none, and nothing no tyre holds', () => {
    for (const raw of [0, 65532, 65535, undefined, null]) expect(tyreBarOf(raw, 'BAR')).toBeNull();
    expect(tyreBarOf(320, 'BAR')).toBeNull();
  });

  it('keeps a pressure fresh between two reads, and lets it go when the reads stop', async () => {
    const { store, extra } = make([]);
    let fields: Record<string, (v: unknown) => void> = {};
    let opts: unknown;
    await extra.start({
      watch: (_i: string, _n: string, f: typeof fields, _l: unknown, o: unknown) => {
        fields = f;
        opts = o;
        return Promise.resolve({});
      },
    });
    expect(opts).toEqual({ pollMs: 10000 });
    fields.statusTyrePressure!({
      actualValuePressureTyreFLH: 23,
      actualValuePressureTyreFRH: 65535,
    });
    const now = Date.now();
    extra.publish(now + 9000, false);
    expect(store.get('chassis.tyre.pressure.fl')).toMatchObject({ value: 2.3, at: now + 9000 });
    expect(store.get('chassis.tyre.pressure.fr')).toBeUndefined();
    extra.publish(now + 120000, false);
    expect(store.get('chassis.tyre.pressure.fl')!.at).toBe(now + 9000);
  });
});

describe('the speed limit (car_extra.js)', () => {
  it('is five times the class, 0 without a sign', () => {
    expect(speedLimitOf({ presentClassLimitSpeed: 10 })).toBe(50);
    for (const s of [0, 254, 255]) expect(speedLimitOf({ presentClassLimitSpeed: s })).toBe(0);
    expect(speedLimitOf({})).toBeNull();
  });

  it('is left out on a car that shows miles: the scale there is not known', () => {
    const { store, extra } = make([]);
    extra.handlers()['de.bmw.dass.TrafficSignRecognition']!.TrafficSignRecognition!({
      presentClassLimitSpeed: 16,
    });
    extra.publish(1000, true);
    expect(store.get('vehicle.speed.limit')).toBeUndefined();
    extra.publish(2000, false);
    expect(store.get('vehicle.speed.limit')).toMatchObject({ value: 80, at: 2000 });
  });
});

describe('values asked of the control units (car_extra.js)', () => {
  it('asks nothing the theme does not show, and nothing while the car is off', async () => {
    const none = make(['engine.rpm', 'chassis.tyre.pressure.fl']);
    await none.run(0, 5000);
    expect(none.asked).toEqual([]);
    const off = make(['electrical.battery.voltage']);
    await off.run(0, 5000, { on: false, running: false });
    expect(off.asked).toEqual([]);
  });

  it('keeps to the identifier that answered', async () => {
    const { store, run, asked } = make(['electrical.battery.voltage'], car({ '18:OBD 42': 14.2 }));
    await run(0, 12000);
    expect(asked.slice(0, 3)).toEqual(['18:F442', '7:F442', '18:OBD 42']);
    expect(new Set(asked.slice(2))).toEqual(new Set(['18:OBD 42']));
    expect(store.get('electrical.battery.voltage')!.value).toBe(14.2);
  });

  it('rests a minute after a round without an answer', async () => {
    const { run, asked } = make(['engine.intake.temp']);
    await run(0, 30000);
    expect(asked).toHaveLength(3);
    await run(70000, 76000);
    expect(asked).toHaveLength(6);
  });

  it('takes the hybrid power from voltage and current, positive while the battery drives', async () => {
    const { store, extra, run } = make(
      ['hybrid.battery.power'],
      car({ '7:DDBC': 61, '7:DDB4': 350, '7:DD69': -100 }),
    );
    await run(0, 3000);
    expect(extra.hv).toBe(true);
    expect(store.get('hybrid.battery.power')!.value).toBeCloseTo(35);
    expect(store.get('hybrid.battery.soc')!.value).toBe(61);
  });

  it('leaves a car without a high-voltage battery alone', async () => {
    const refused = make(['hybrid.battery.power', 'hybrid.battery.soc'], car({}, true));
    await refused.run(0, 400000, undefined, 2500);
    expect(refused.extra.hv).toBe(false);
    expect(refused.asked).toEqual(['7:DDBC', '7:E5CE']);
    const silent = make(['hybrid.battery.soc']);
    await silent.run(0, 400000, undefined, 2500);
    expect(silent.extra.hv).toBe(false);
    expect(silent.asked).toHaveLength(6);
  });

  it('shows the battery temperature only beside a battery that answers', async () => {
    expect(hvTempOf({ average: { actualValueTemperatureHighVoltageStorage: 76 } })).toBe(26);
    expect(hvTempOf({ actualValueTemperatureHighVoltageStorage: 255 })).toBeNull();
    const { store, extra } = make(['hybrid.battery.temp']);
    extra.handlers()['de.bmw.infotainment.drivingexcitement.Efficiencytainment2']!
      .statusBatteryTemperature!({
      actualValueTemperatureHighVoltageStorage: 76,
    });
    extra.publish(Date.now(), false);
    expect(store.get('hybrid.battery.temp')).toBeUndefined();
    extra.hv = true;
    extra.publish(Date.now(), false);
    expect(store.get('hybrid.battery.temp')!.value).toBe(26);
  });
});
