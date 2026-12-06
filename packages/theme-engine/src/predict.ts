/**
 * Predictive needle: fills the gap between slow signal samples by carrying
 * the value on at the rate the last two samples showed.
 *
 * - The lead is at most `maxLeadMs` and never longer than the gap between the
 *   last two samples, so at a steady rate the value reaches the next reading
 *   just as it arrives.
 * - When no new sample comes, the value holds the lead for as long again and
 *   then settles back to the last real reading (a guess is never kept).
 * - A gap longer than four leads, or an unchanged reading, means rate zero.
 *
 * The car app has the same algorithm in apps/idv7lol/predict.js (Node 8);
 * keep the two in step.
 */

export interface PredictMemory {
  /** Time of the last sample, ms (NaN before the first). */
  at: number;
  value: number;
  /** Units per ms. */
  rate: number;
  /** Gap between the last two samples, ms. */
  interval: number;
}

export interface PredictOptions {
  maxLeadMs: number;
  /** Largest rate in units per second; undefined = no cap. */
  maxRate?: number | undefined;
}

export function createPredictMemory(): PredictMemory {
  return { at: Number.NaN, value: 0, rate: 0, interval: 0 };
}

/**
 * Feed the latest sample (`value` sampled at `at`) and get the value to show
 * at `now`. `mem` is updated in place.
 */
export function predictStep(
  mem: PredictMemory,
  value: number,
  at: number,
  now: number,
  opts: PredictOptions,
): number {
  const lead = Math.max(0, opts.maxLeadMs);
  if (Number.isNaN(mem.at)) {
    mem.at = at;
    mem.value = value;
    mem.rate = 0;
    mem.interval = 0;
    return value;
  }
  if (at !== mem.at) {
    const dt = at - mem.at;
    if (dt > 0 && dt <= lead * 4) {
      let r = (value - mem.value) / dt;
      if (opts.maxRate !== undefined && opts.maxRate > 0) {
        const m = opts.maxRate / 1000;
        r = Math.max(-m, Math.min(m, r));
      }
      mem.rate = r;
      mem.interval = dt;
    } else {
      mem.rate = 0;
      mem.interval = 0;
    }
    mem.at = at;
    mem.value = value;
  } else if (value !== mem.value) {
    mem.value = value;
    mem.rate = 0;
  }
  if (mem.rate === 0 || lead === 0) return value;
  const span = Math.min(lead, mem.interval || lead);
  const e = Math.max(0, now - mem.at);
  let k: number;
  if (e <= span) k = e;
  else if (e <= span * 2) k = span;
  else if (e <= span * 3) k = span * (1 - (e - span * 2) / span);
  else k = 0;
  return value + mem.rate * k;
}
