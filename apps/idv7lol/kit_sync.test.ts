import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

type Watches = Record<string, Record<string, (v: unknown) => void>>;
const log = { info: () => {}, warn: () => {}, error: () => {}, debug: () => {} };
/** The kit's signal link, as far as these tests need it: who watches what. */
function fakeSignals(watches: Watches) {
  return {
    watch: (iface: string, _inst: string, fields: Record<string, (v: unknown) => void>) => {
      watches[iface] = { ...(watches[iface] ?? {}), ...fields };
      return Promise.resolve({ shutdown: () => Promise.resolve() });
    },
    proxy: () => Promise.reject(new Error('no car')),
    on: () => Promise.resolve(),
  };
}
const CONDITION = 'de.bmw.infrastructure.VehicleCondition';

afterEach(() => vi.useRealTimers());

describe("the car's state in its two copies (kit/car.js)", () => {
  const Car = require('../../kit/runtime/car.js') as new (
    ctx: unknown,
    groups: string[],
  ) => { live: Record<string, unknown> };

  async function started() {
    vi.useFakeTimers();
    const watches: Watches = {};
    const ctx = {
      signals: fakeSignals(watches),
      settings: { get: () => 'off', on: () => {} },
      spec: {},
      log,
    };
    const car = new Car(ctx, ['condition']);
    await vi.advanceTimersByTimeAsync(10);
    return { car, watches };
  }

  it('reads either copy, and "no value" in one does not unsay the other', async () => {
    const { car, watches } = await started();
    const on = watches[CONDITION]!;
    on.vehicleConditionNoCrc!({ statusConditionVehicle: 10 });
    expect(car.live).toMatchObject({ condition: 10, conditionKnown: true });
    on.VehicleCondition!({ statusConditionVehicle: 15 });
    expect(car.live).toMatchObject({ condition: 10, conditionKnown: true });
    on.vehicleConditionNoCrc!({ statusConditionVehicle: 15 });
    expect(car.live.conditionKnown).toBe(false);
  });
});

describe('the sleep guard of the diagnostic link (kit/diag.js)', () => {
  const { Diag } = require('../../kit/runtime/diag.js') as {
    Diag: new (signals: unknown, log: unknown) => { init(): Promise<unknown>; parked(): boolean };
  };

  it('holds every request a minute after the car is locked and left, not while it is in use', async () => {
    vi.useFakeTimers();
    const watches: Watches = {};
    const diag = new Diag(fakeSignals(watches), log);
    await diag.init().catch(() => {});
    const on = watches[CONDITION]!;
    on.VehicleCondition!({ statusConditionVehicle: 10 });
    vi.advanceTimersByTime(120000);
    expect(diag.parked()).toBe(false);
    on.VehicleCondition!({ statusConditionVehicle: 1 });
    expect(diag.parked()).toBe(false);
    vi.advanceTimersByTime(61000);
    expect(diag.parked()).toBe(true);
    on.VehicleCondition!({ statusConditionVehicle: 7 });
    expect(diag.parked()).toBe(false);
  });
});
