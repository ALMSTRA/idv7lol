import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { SignalBus } from '@idv7lol/vehicle-signals';
import { BindingSchema } from '@idv7lol/theme-schema';
import { EngineState } from './state.js';
import { createPredictMemory, predictStep } from './predict.js';

const require = createRequire(import.meta.url);
// The car app's copy (Node 8 CommonJS) must give the same values.
const car = require('../../../apps/idv7lol/predict.js') as {
  memory(): { at: number; value: number; rate: number; interval: number };
  step(
    mem: object,
    value: number,
    at: number,
    now: number,
    maxLeadMs: number,
    maxRate?: number,
  ): number;
};

describe('predictStep', () => {
  it('carries the value on at the last rate between samples, up to the sample gap', () => {
    const m = createPredictMemory();
    expect(predictStep(m, 0, 0, 0, { maxLeadMs: 400 })).toBe(0);
    // second sample 200 ms later at 100: 0.5 per ms
    expect(predictStep(m, 100, 200, 200, { maxLeadMs: 400 })).toBe(100);
    expect(predictStep(m, 100, 200, 300, { maxLeadMs: 400 })).toBeCloseTo(150);
    // the lead stops at the gap between samples (200 ms), not at maxLeadMs
    expect(predictStep(m, 100, 200, 400, { maxLeadMs: 400 })).toBeCloseTo(200);
    expect(predictStep(m, 100, 200, 500, { maxLeadMs: 400 })).toBeCloseTo(200);
  });

  it('settles back to the last reading when no new sample arrives', () => {
    const m = createPredictMemory();
    predictStep(m, 0, 0, 0, { maxLeadMs: 100 });
    predictStep(m, 50, 100, 100, { maxLeadMs: 100 });
    expect(predictStep(m, 50, 100, 200, { maxLeadMs: 100 })).toBeCloseTo(100); // full lead
    expect(predictStep(m, 50, 100, 300, { maxLeadMs: 100 })).toBeCloseTo(100); // held
    expect(predictStep(m, 50, 100, 350, { maxLeadMs: 100 })).toBeCloseTo(75); // settling
    expect(predictStep(m, 50, 100, 400, { maxLeadMs: 100 })).toBe(50); // the reading
    expect(predictStep(m, 50, 100, 5000, { maxLeadMs: 100 })).toBe(50);
  });

  it('clamps the rate, and gives no lead after a long gap or an unchanged reading', () => {
    const m = createPredictMemory();
    predictStep(m, 0, 0, 0, { maxLeadMs: 200, maxRate: 100 });
    predictStep(m, 100, 100, 100, { maxLeadMs: 200, maxRate: 100 }); // 1000/s capped to 100/s
    expect(predictStep(m, 100, 100, 200, { maxLeadMs: 200, maxRate: 100 })).toBeCloseTo(110);
    predictStep(m, 100, 200, 200, { maxLeadMs: 200 }); // same value: rate 0
    expect(predictStep(m, 100, 200, 300, { maxLeadMs: 200 })).toBe(100);
    predictStep(m, 500, 2000, 2000, { maxLeadMs: 200 }); // 1800 ms gap > 4 leads
    expect(predictStep(m, 500, 2000, 2100, { maxLeadMs: 200 })).toBe(500);
  });

  it('matches the car app copy sample for sample', () => {
    const a = createPredictMemory();
    const b = car.memory();
    const samples = [0, 120, 260, 260, 400, 300, 280, 600];
    for (let i = 0; i < samples.length; i++) {
      const at = i * 150;
      for (let now = at; now < at + 150; now += 16) {
        const x = predictStep(a, samples[i]!, at, now, { maxLeadMs: 300, maxRate: 2000 });
        const y = car.step(b, samples[i]!, at, now, 300, 2000);
        expect(y).toBeCloseTo(x, 9);
      }
    }
  });
});

describe('EngineState with binding.predict', () => {
  const binding = BindingSchema.parse({
    signal: 'vehicle.speed',
    min: 0,
    max: 300,
    predict: { maxLeadMs: 500 },
  });

  it('moves the shown value between slow samples and keeps target as the reading', () => {
    const bus = new SignalBus();
    const st = new EngineState(bus, 0);
    bus.set('vehicle.speed', 100, 0);
    st.tick(0);
    expect(st.evaluate('g', binding).value).toBe(100);
    bus.set('vehicle.speed', 110, 250);
    st.tick(250);
    expect(st.evaluate('g', binding).value).toBeCloseTo(110);
    st.tick(375);
    const e = st.evaluate('g', binding);
    expect(e.value).toBeCloseTo(115);
    expect(e.target).toBe(110);
  });

  it('clamps the prediction to the range and does nothing without predict', () => {
    const bus = new SignalBus();
    const st = new EngineState(bus, 0);
    bus.set('vehicle.speed', 280, 0);
    st.tick(0);
    st.evaluate('g', binding);
    bus.set('vehicle.speed', 299, 100);
    st.tick(100);
    st.evaluate('g', binding);
    st.tick(200);
    expect(st.evaluate('g', binding).value).toBe(300);
    const plain = BindingSchema.parse({ signal: 'vehicle.speed', min: 0, max: 300 });
    expect(st.evaluate('p', plain).value).toBe(299);
  });
});
