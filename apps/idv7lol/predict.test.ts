import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { EventEmitter } from 'node:events';
import { compileTheme, type CompiledTheme } from '@idv7lol/theme-compiler';
import { bakeFamily } from '@idv7lol/theme-compiler/node';
import { createComponent, createEmptyTheme } from '@idv7lol/theme-schema';

// The predictive needle (binding.predict) in the car app's own engine, loaded as the head unit would.
const require = createRequire(import.meta.url);
const { ClusterEngine } = require('./engine.js') as {
  ClusterEngine: new (o: Record<string, unknown>) => { tick(): void };
};
const { SignalStore } = require('./signals.js') as {
  SignalStore: new () => { set(id: string, value: unknown, at?: number): void };
};

class Client extends EventEmitter {
  ready = true;
  backend = 'id7';
  targets = 'panel:1920x720';
  angles: number[] = [];
  next = 1;
  effect() {
    return this.next++;
  }
  image() {
    return this.next++;
  }
  asset() {
    return this.next++;
  }
  pixels() {}
  uniform(_ref: number, name: string, v: number[]) {
    if (name === 'u_angle') this.angles.push(v[0]!);
  }
  bind() {}
  set() {}
  animate() {
    return 1;
  }
  stop() {}
  drop() {}
  status() {}
}

const baked = bakeFamily('sans');

function run(predict: boolean): number[] {
  const doc = createEmptyTheme({ id: 'predict', name: 'Predict' });
  doc.components.push(
    createComponent('gauge.arc', {
      id: 'revs',
      x: 760,
      y: 160,
      width: 400,
      height: 400,
      binding: {
        signal: 'engine.rpm',
        min: 0,
        max: 8000,
        ...(predict ? { predict: { maxLeadMs: 500 } } : {}),
      },
      props: { needle: { show: true }, fill: { show: false } },
    }),
  );
  const compiled = compileTheme(doc, {
    fonts: { sans: { pixels: baked.pixels, metrics: baked.metrics } },
  }).compiled as CompiledTheme;
  let now = 100_000;
  const store = new SignalStore();
  const client = new Client();
  const engine = new ClusterEngine({
    client,
    log: { info: () => undefined, warn: () => undefined },
    theme: compiled,
    fonts: { sans: { metrics: baked.metrics, pixels: Buffer.from(baked.pixels) } },
    signals: store,
    enabled: () => true,
    live: () => true,
    sweep: () => false,
    now: () => now,
    paletteId: () => 'night',
  });
  const advance = (ms: number) => {
    for (let i = 0; i < Math.round(ms / (1000 / 60)); i++) {
      now += 1000 / 60;
      engine.tick();
    }
  };
  // slow readings: 2000, 2400, 2800 rpm every 400 ms
  store.set('engine.rpm', 2000, now);
  advance(400);
  store.set('engine.rpm', 2400, now);
  advance(400);
  store.set('engine.rpm', 2800, now);
  client.angles = [];
  advance(200);
  return client.angles;
}

describe('MGU engine predictive needle', () => {
  it('keeps the needle moving between slow readings when binding.predict is on', () => {
    const plain = run(false);
    const ahead = run(true);
    const at2800 = 135 + 270 * (2800 / 8000);
    // without prediction the needle settles on the reading and stops
    expect(plain.at(-1)!).toBeCloseTo(at2800, 1);
    // with it the needle carries on at 1 rpm/ms: about 200 rpm further after 200 ms
    expect(ahead.at(-1)!).toBeGreaterThan(at2800 + 270 * (150 / 8000));
    expect(ahead.at(-1)!).toBeLessThan(at2800 + 270 * (250 / 8000));
  });
});
