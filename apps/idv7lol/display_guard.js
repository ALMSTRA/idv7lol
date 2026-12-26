'use strict';
/**
 * display_guard.js - the layout off, and kept off, after the cluster restarted with it on.
 *
 * Layers too heavy for the KOMBI make it restart 1 to 3 s after they reach it: the cluster and the
 * HUD go dark and its display service goes away (cluster-render README, "Loss guard"). The
 * renderer keeps such an app off after two of those, but only until the next ignition cycle or
 * its next start, and "Show on the cluster" is a saved setting: the layout went up again at every
 * start and took the cluster down again (issue #30).
 *
 * So the first loss within WINDOW_MS of the layout reaching the display turns Show off, which is
 * kept, and what happened is kept too, for the page. Only the driver turns it on again, parked.
 *
 * Node 8: CommonJS, ES2017, builtins only.
 */

/** cluster-render's own window for a loss it puts down to an app (loss_guard_window_ms). */
const WINDOW_MS = 10000;
/** The setting the last trip is kept in (JSON text, '' for none). */
const KEY = '_displayGuard';

class DisplayGuard {
  /** settings: the kit's (get, set). */
  constructor(settings) {
    this.settings = settings;
  }

  /** The trip that turned the layout off: { theme, at, ms }, or null. */
  trip() {
    try {
      const t = JSON.parse(this.settings.get(KEY) || 'null');
      return t && typeof t === 'object' && typeof t.theme === 'string' ? t : null;
    } catch (_e) {
      return null;
    }
  }

  /**
   * The display service went away `ms` after the layout last changed on the display. `hold` is
   * vehicle.js hold(): while the car switches on or off the service goes away by itself.
   * Returns whether the layout was turned off.
   */
  lost(ms, hold, theme, now) {
    if (hold || !(ms >= 0 && ms <= WINDOW_MS)) return false;
    this._turnOff(theme, ms, now);
    return true;
  }

  /** The renderer itself keeps the app off (its quarantine event). */
  quarantined(theme, now) {
    this._turnOff(theme, null, now);
  }

  _turnOff(theme, ms, now) {
    this.settings.set(KEY, JSON.stringify({ theme: String(theme), at: now, ms }));
    this.settings.set('show', 'off');
  }

  /** The driver turns the layout on again. */
  clear() {
    if (this.settings.get(KEY)) this.settings.set(KEY, '');
  }
}

module.exports = { DisplayGuard, WINDOW_MS, KEY };
