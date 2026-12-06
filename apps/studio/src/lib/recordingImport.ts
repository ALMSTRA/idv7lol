import { parseRecording, type Recording } from '@idv7lol/simulator';
import type { SignalValue } from '@idv7lol/vehicle-signals';

/**
 * Reads a recorded drive (the simulator's recording format, formatVersion 1,
 * as the Studio and the car app write it) so the simulator can replay it.
 * Malformed samples are dropped, samples are put in time order and a missing
 * or short durationMs is taken from the last sample. Throws when the text is
 * not a recording or holds no usable sample.
 */
export function importRecording(text: string): Recording {
  const r = parseRecording(text);
  const signals: Record<string, Array<[number, SignalValue]>> = {};
  let last = 0;
  let count = 0;
  for (const [id, samples] of Object.entries(r.signals ?? {})) {
    if (!Array.isArray(samples)) continue;
    const ok = samples.filter(
      (s): s is [number, SignalValue] =>
        Array.isArray(s) &&
        typeof s[0] === 'number' &&
        Number.isFinite(s[0]) &&
        s[0] >= 0 &&
        (typeof s[1] === 'number' || typeof s[1] === 'string' || typeof s[1] === 'boolean'),
    );
    if (!ok.length) continue;
    ok.sort((a, b) => a[0] - b[0]);
    signals[id] = ok;
    count += ok.length;
    last = Math.max(last, ok[ok.length - 1]![0]);
  }
  if (!count) throw new Error('The recording holds no samples');
  const duration =
    typeof r.durationMs === 'number' && Number.isFinite(r.durationMs)
      ? Math.max(r.durationMs, last)
      : last;
  return {
    formatVersion: 1,
    name: typeof r.name === 'string' && r.name ? r.name : 'recording',
    createdAt: typeof r.createdAt === 'string' ? r.createdAt : '',
    durationMs: duration,
    intervalMs: typeof r.intervalMs === 'number' && r.intervalMs > 0 ? r.intervalMs : 50,
    signals,
  };
}

/** mm:ss.t of a replay position in ms. */
export function formatReplayTime(ms: number): string {
  const s = Math.max(0, ms) / 1000;
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return `${m}:${rest < 10 ? '0' : ''}${rest.toFixed(1)}`;
}
