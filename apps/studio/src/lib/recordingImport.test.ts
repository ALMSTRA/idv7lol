import { describe, expect, it } from 'vitest';
import { Recorder, Simulator, serializeRecording } from '@idv7lol/simulator';
import { SignalBus } from '@idv7lol/vehicle-signals';
import { formatReplayTime, importRecording } from './recordingImport.js';

describe('importRecording', () => {
  it('reads a recording made by the simulator recorder and plays it', () => {
    const bus = new SignalBus();
    const rec = new Recorder(50);
    rec.start('drive');
    for (let t = 0; t <= 1000; t += 50) {
      bus.set('vehicle.speed', t / 10, t);
      bus.set('engine.rpm', 800 + t, t);
      rec.sample(bus, t);
    }
    const text = serializeRecording(rec.stop()!);
    const r = importRecording(text);
    expect(r.name).toBe('drive');
    expect(r.durationMs).toBe(1000);
    expect(r.signals['vehicle.speed']!.length).toBe(21);

    const sim = new Simulator();
    sim.loadReplay(r, false);
    sim.tick(0);
    sim.tick(200);
    sim.tick(400);
    sim.tick(600);
    expect(sim.bus.get('vehicle.speed')!.value).toBe(60);
  });

  it('drops malformed samples, sorts them and fills a missing duration', () => {
    const r = importRecording(
      JSON.stringify({
        formatVersion: 1,
        name: '',
        signals: {
          'vehicle.speed': [
            [400, 20],
            [100, 10],
            ['x', 5],
            [200, null],
          ],
          'engine.rpm': 'nope',
        },
      }),
    );
    expect(r.signals['vehicle.speed']).toEqual([
      [100, 10],
      [400, 20],
    ]);
    expect(r.signals['engine.rpm']).toBeUndefined();
    expect(r.durationMs).toBe(400);
    expect(r.name).toBe('recording');
  });

  it('refuses files that are not recordings or hold no samples', () => {
    expect(() => importRecording('{"schemaVersion":1}')).toThrow();
    expect(() => importRecording('{"formatVersion":1,"signals":{}}')).toThrow(/no samples/);
    expect(() => importRecording('not json')).toThrow();
  });

  it('formats replay times', () => {
    expect(formatReplayTime(0)).toBe('0:00.0');
    expect(formatReplayTime(65_400)).toBe('1:05.4');
  });
});
