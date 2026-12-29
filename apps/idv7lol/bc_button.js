'use strict';
/**
 * bc_button.js - the BC button on the end of the indicator stalk shows the theme's next readout
 * (issue #31).
 *
 * The signal is de.bmw.body.Light IndicatorSteeringColumn, field operationColumnStalks, bit 64:
 * adivro-hub/Cluster-threeads (MIT) uses it on a G05 X5, and ShakHybridLab/apps saw 64 while the
 * button is held and 0 after on its author's car. AnamRaz/m340i-id7-beta notes that the car repeats
 * the value many times a second and that 255 is "no value". Not tried with idv7lol in a car. It is listened to and never asked for or written, so the button keeps what it does in the
 * car. The app listens only while the setting "BC button" is on: that project keeps the same
 * switch, since more subscriptions had once come with a black square on the cluster.
 */
const LIGHT = 'de.bmw.body.Light';
const BC_BIT = 64;
const NO_VALUE = 255;
const MIN_MS = 200; // two presses closer than this count as one

class BcButton {
  /** o: { signals (ctx.signals), log, onPress(), now() } */
  constructor(o) {
    this.signals = o.signals;
    this.log = o.log;
    this.onPress = o.onPress;
    this.now = o.now || (() => Date.now());
    this.sub = null; // the watch being set up, or up
    this.down = null; // null: no value yet, so a button held at the start is no press
    this.at = null;
  }

  /** Listen, or stop listening. Asked again and again with the setting's value. */
  follow(on) {
    if (on && !this.sub) {
      this.down = null;
      const sub = Promise.resolve()
        .then(() =>
          this.signals.watch(
            LIGHT,
            '1',
            {
              IndicatorSteeringColumn: (v) => {
                if (this.sub === sub) this.feed(v);
              },
            },
            this.log,
          ),
        )
        .catch((e) => {
          this.log.warn('BC button: ' + ((e && e.message) || e));
          return null;
        });
      this.sub = sub;
    } else if (!on && this.sub) {
      this.sub
        .then((s) => s && s.shutdown && s.shutdown())
        .catch((e) => this.log.warn('BC button: ' + ((e && e.message) || e)));
      this.sub = null;
    }
  }

  /** A value of the signal: a press is the bit going on. */
  feed(v) {
    const raw = Number(v && typeof v === 'object' ? v.operationColumnStalks : v);
    if (!isFinite(raw) || raw === NO_VALUE) return;
    const down = (raw & BC_BIT) !== 0;
    const pressed = down && this.down === false;
    this.down = down;
    if (!pressed) return;
    const now = this.now();
    if (this.at !== null && now >= this.at && now - this.at < MIN_MS) return;
    this.at = now;
    this.onPress();
  }
}

module.exports = { BcButton, BC_BIT, MIN_MS };
