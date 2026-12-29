import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
type Handler = (v: unknown) => void;
const { BcButton, MIN_MS } = require('./bc_button.js') as {
  BcButton: new (o: object) => { follow(on: boolean): void; feed(v: unknown): void };
  MIN_MS: number;
};
const app = require('./app.json') as {
  signals: Record<string, Record<string, string>>;
  settings: Array<{ key: string; default: unknown }>;
};

function setup(watch?: () => Promise<unknown>) {
  const t = {
    now: 1000,
    presses: 0,
    watches: [] as Array<{ iface: string; handlers: Record<string, Handler> }>,
    closed: 0,
    warnings: [] as string[],
  };
  const button = new BcButton({
    signals: {
      watch:
        watch ??
        ((iface: string, _instance: string, handlers: Record<string, Handler>) => {
          t.watches.push({ iface, handlers });
          return Promise.resolve({ shutdown: () => t.closed++ });
        }),
    },
    log: { info: () => undefined, warn: (m: string) => t.warnings.push(m) },
    onPress: () => t.presses++,
    now: () => t.now,
  });
  return { t, button };
}
const settle = () => new Promise((r) => setTimeout(r, 0));

describe('the BC button on the indicator stalk (issue #31)', () => {
  it('counts a press when bit 64 goes on, not while it is held or for the other stalk bits', () => {
    const { t, button } = setup();
    const send = (n: number) => {
      t.now += MIN_MS;
      button.feed({ operationColumnStalks: n });
    };
    [0, 64, 64, 65, 0, 1, 2].forEach(send);
    expect(t.presses).toBe(1);
    send(66);
    expect(t.presses).toBe(2);
    button.feed(undefined);
    button.feed({});
    expect(t.presses).toBe(2);
  });

  it('takes 255 as no value and a button held at the start as no press', () => {
    const { t, button } = setup();
    [64, 64, 0, 255, 0, 255].forEach((n) => button.feed({ operationColumnStalks: n }));
    expect(t.presses).toBe(0);
    button.feed({ operationColumnStalks: 64 });
    expect(t.presses).toBe(1);
  });

  it('takes a bounce as one press', () => {
    const { t, button } = setup();
    [0, 64, 0, 64, 0].forEach((n) => button.feed({ operationColumnStalks: n }));
    expect(t.presses).toBe(1);
  });

  it('listens only while the setting is on', async () => {
    const { t, button } = setup();
    button.follow(false);
    await settle();
    expect(t.watches).toHaveLength(0);
    button.follow(true);
    button.follow(true);
    await settle();
    expect(t.watches.map((w) => w.iface)).toEqual(['de.bmw.body.Light']);
    const handler = t.watches[0]!.handlers['IndicatorSteeringColumn']!;
    handler({ operationColumnStalks: 0 });
    handler({ operationColumnStalks: 64 });
    expect(t.presses).toBe(1);
    button.follow(false);
    await settle();
    expect(t.closed).toBe(1);
    t.now += 1000;
    handler({ operationColumnStalks: 0 });
    handler({ operationColumnStalks: 64 });
    expect(t.presses).toBe(1);
  });

  it('says so and goes on when the car has no such signal', async () => {
    const { t, button } = setup(() => Promise.reject(new Error('service not available')));
    button.follow(true);
    await settle();
    expect(t.warnings).toEqual(['BC button: service not available']);
    button.follow(false);
    await settle();
  });

  it('is off by default, and the signal is asked for to listen only', () => {
    expect(app.settings.find((s) => s.key === 'bcButton')!.default).toBe('off');
    expect(app.signals['de.bmw.body.Light']!['IndicatorSteeringColumn']).toBe('s');
    expect(app.signals['de.bmw.body.Light']!['_optional']).toBeTruthy();
  });
});
