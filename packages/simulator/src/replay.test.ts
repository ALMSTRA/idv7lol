import { describe, expect, it } from 'vitest';
import { SignalBus } from '@idv7lol/vehicle-signals';
import { Replayer, type Recording } from './recorder.js';
import { Simulator } from './simulator.js';

const drive: Recording = {
  formatVersion: 1,
  name: 'drive',
  createdAt: '2026-12-05T10:00:00.000Z',
  durationMs: 3000,
  intervalMs: 50,
  signals: {
    'vehicle.speed': [
      [0, 0],
      [1000, 40],
      [2000, 80],
      [3000, 100],
    ],
    'transmission.gear': [
      [0, 'N'],
      [500, '1'],
    ],
  },
};

describe('Replayer.seek', () => {
  it('jumps forwards and back and writes the values held there', () => {
    const bus = new SignalBus();
    const r = new Replayer(drive, false);
    r.seek(2500, bus, 10);
    expect(r.position).toBe(2500);
    expect(bus.get('vehicle.speed')!.value).toBe(80);
    r.seek(600, bus, 20);
    expect(bus.get('vehicle.speed')!.value).toBe(0);
    expect(bus.get('transmission.gear')!.value).toBe('1');
    r.seek(99_999, bus, 30);
    expect(r.position).toBe(3000);
    expect(r.duration).toBe(3000);
  });
});

describe('Simulator replay controls', () => {
  it('plays a loaded drive with pause, speed and seek', () => {
    const sim = new Simulator();
    sim.loadReplay(drive, false);
    expect(sim.activeReplay).toBe(drive);
    sim.tick(0);
    sim.speed = 2;
    sim.tick(250);
    sim.tick(500); // 1000 ms of drive at 2x
    expect(sim.replayPosition).toBe(1000);
    expect(sim.bus.get('vehicle.speed')!.value).toBe(40);
    sim.paused = true;
    sim.tick(700);
    expect(sim.replayPosition).toBe(1000);
    sim.seekReplay(2100, 700);
    expect(sim.bus.get('vehicle.speed')!.value).toBe(80);
  });

  it('publishes only every sampleIntervalMs, like a car with slow readings', () => {
    const sim = new Simulator();
    sim.sampleIntervalMs = 100;
    sim.tick(0);
    const first = sim.bus.get('engine.rpm')!.at;
    sim.tick(16);
    sim.tick(50);
    expect(sim.bus.get('engine.rpm')!.at).toBe(first);
    sim.tick(116);
    expect(sim.bus.get('engine.rpm')!.at).toBe(116);
  });
});
