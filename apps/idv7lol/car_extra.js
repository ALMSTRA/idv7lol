'use strict';
/**
 * car_extra.js - the car's signals beyond the driving ones, as idv7lol catalog ids: tyre pressures,
 * the speed limit the camera reads, the 12 V voltage, intake air temperature, engine load and the
 * high-voltage battery's charge, power and temperature.
 *
 * Where each comes from, all of it read in other open projects (nothing guessed here):
 *   tyre pressures   TPMS.statusTyrePressure, 0.1 x raw in the car's own pressure unit, 65532 and up
 *                    none; read every 10 s, as the car never notifies them (car_vitals, MIT, from
 *                    cauliflowermossgrape/idrive7-apps)
 *   speed limit      TrafficSignRecognition.presentClassLimitSpeed, 5 km/h steps, 0 / 254 / 255 none
 *                    (Zeiger, MIT, vucko-adv/apps; seen on a G20)
 *   12 V voltage     UDS 22 F442 or OBD 42, the units eDrive Live asks, in its order (MIT, same kit)
 *   intake air       UDS 22 F40F, F477 or OBD 0F (car_vitals)
 *   engine load      UDS 22 F404 or OBD 04, A x 100 / 255 (the public OBD-II standard)
 *   HV charge        UDS 22 DDBC (plug-in hybrids) or E5CE (fully electric) from the battery unit 0x07
 *   HV power         its pack voltage x its current DD69, + while the battery drives (eDrive Live)
 *   HV temperature   Efficiencytainment2.statusBatteryTemperature, raw - 50, 255 none
 *
 * The control units are asked only for what the theme on show uses, only while the car is on, one
 * request at a time, over the kit's read-only link. A unit that doesn't answer is left alone for a
 * minute; a car whose battery unit gives no charge is no hybrid and isn't asked again until the
 * app restarts. Nothing here is written to the car.
 */
const TPMS = 'de.bmw.infotainment.vehicle.TPMS';
const TPMS_POLL_MS = 10000;
const TPMS_KEEP_MS = 60000; // three reads missed in a row and more: the pressures count as gone

const CORNERS = { FL: 'fl', FR: 'fr', RL: 'rl', RR: 'rr' };
const PRESS_UNITS = { 1: 'BAR', 2: 'KPA', 3: 'PSI' };
const PRESS_TO_BAR = { BAR: 1, KPA: 0.01, PSI: 1 / 14.5038 };

const isNum = (v) => typeof v === 'number' && isFinite(v);

/** The car's pressure unit from Vehicle.statusNewCurrentUnitsStatusExt: 'BAR', 'KPA', 'PSI' or null. */
function pressureUnitOf(v) {
  const u = v && v.unitOfMeasurementAirPressure;
  return PRESS_UNITS[u] || (PRESS_TO_BAR[u] ? u : null);
}

/**
 * A TPMS pressure in bar, or null. Before the car's unit is known it is told from the value: tyre
 * pressures in bar, psi and kPa lie apart (0.5-6, 7-60, 60-600).
 */
function tyreBarOf(raw, unit) {
  if (!isNum(raw) || raw <= 0 || raw >= 65532) return null;
  const v = raw / 10;
  let bar = null;
  if (PRESS_TO_BAR[unit]) bar = v * PRESS_TO_BAR[unit];
  else if (v >= 0.5 && v <= 6) bar = v;
  else if (v >= 7 && v < 60) bar = v / 14.5038;
  else if (v >= 60 && v <= 600) bar = v / 100;
  return bar !== null && bar <= 6 ? bar : null;
}

/** The speed limit in km/h, 0 when the camera has none, null for a message without the field. */
function speedLimitOf(v) {
  const s = v && v.presentClassLimitSpeed;
  if (!isNum(s) || s < 0) return null;
  return s > 0 && s < 254 ? s * 5 : 0;
}

/** The first value under `key`, however the struct is nested. */
function deep(v, key) {
  if (!v || typeof v !== 'object') return undefined;
  if (key in v) return v[key];
  for (const k of Object.keys(v)) {
    const x = deep(v[k], key);
    if (x !== undefined) return x;
  }
  return undefined;
}

/** The high-voltage battery's temperature in deg C, or null. */
function hvTempOf(v) {
  const raw = deep(v, 'actualValueTemperatureHighVoltageStorage');
  if (!isNum(raw) || raw === 255) return null;
  const t = raw - 50;
  return t > -30 && t < 70 ? t : null;
}

const ENGINE = 0x12;
const BATTERY = 0x07;
const volt = (c) => Object.assign({ bytes: 2, factor: 0.001, min: 5, max: 18, timeoutMs: 1500 }, c);
const pack = (did, factor) => ({
  ecu: BATTERY,
  did,
  bytes: 2,
  factor,
  min: 150,
  max: 500,
  timeoutMs: 800,
});
const V12 = [
  volt({ ecu: ENGINE, did: 'F442' }),
  volt({ ecu: BATTERY, did: 'F442' }),
  volt({ ecu: ENGINE, obd: '42' }),
  volt({ ecu: 0x13, did: 'F442' }),
  volt({ ecu: 0x13, obd: '42' }),
  volt({ ecu: 0x18, did: 'F442' }),
  volt({ ecu: 0x18, obd: '42' }),
  volt({ ecu: ENGINE, did: '402B', at: 2, factor: 0.00025, offset: 6 }),
  volt({ ecu: ENGINE, did: '5853' }),
  volt({ ecu: 0x40, did: 'F442' }),
  volt({ ecu: 0x1a, did: 'F442' }),
];
const temp = (c) =>
  Object.assign({ ecu: ENGINE, bytes: 1, offset: -40, min: -40, max: 150, timeoutMs: 800 }, c);
const INTAKE = [temp({ did: 'F40F' }), temp({ did: 'F477', at: 1 }), temp({ obd: '0F' })];
const percent = (c) =>
  Object.assign({ ecu: ENGINE, bytes: 1, factor: 100 / 255, min: 0, max: 100, timeoutMs: 800 }, c);
const LOAD = [percent({ did: 'F404' }), percent({ obd: '04' })];
const HV_SOC = [
  { ecu: BATTERY, did: 'DDBC', bytes: 2, factor: 0.1, min: 0.5, max: 100, timeoutMs: 1000 },
  { ecu: BATTERY, did: 'E5CE', bytes: 2, factor: 0.01, min: 0, max: 100, timeoutMs: 1000 },
];
const HV_VOLT = [
  pack('DDB4', 0.01),
  pack('DD68', 0.01),
  pack('DD66', 0.01),
  pack('DDEF', 1),
  pack('E54D', 0.01),
];
const HV_AMP = [
  {
    ecu: BATTERY,
    did: 'DD69',
    bytes: 4,
    factor: 0.01,
    signed: true,
    min: -800,
    max: 800,
    timeoutMs: 600,
  },
];

const HV_IDS = ['hybrid.battery.soc', 'hybrid.battery.power', 'hybrid.battery.temp'];
const RETRY_MS = 60000; // after a whole round without an answer
const MISSES = 4; // a value that answered is asked alone through this many misses before the others are
const HV_TRIES = 3; // rounds without any reply before the car counts as having no such battery
const SIGNAL_KEEP_MS = 30 * 60000; // sent on change only: a steady value stands this long

/** One value looked for among its candidates, one request per ask(). */
class Path {
  constructor(list) {
    this.list = list;
    this.pick = null;
    this.next = 0;
    this.miss = 0;
    this.rounds = 0; // whole rounds without an answer, in a row
    this.replied = false; // a unit has answered something this round, a refusal counts
  }

  /** Ask the reader once: the value, or null. */
  async ask(reader) {
    const i = this.pick !== null ? this.pick : this.next;
    const c = this.list[i];
    const v = await reader.read(c);
    if (v !== null) {
      this.pick = i;
      this.miss = 0;
      this.rounds = 0;
      return v;
    }
    const raw = (reader.raws && reader.raws[reader.key(c)]) || {};
    if (raw.bytes && !/^NRC (21|22|78)\b/.test(raw.why || '')) this.replied = true;
    if (this.pick !== null) {
      if (++this.miss >= MISSES) {
        this.pick = null;
        this.next = 0;
        this.miss = 0;
      }
      return null;
    }
    this.next = (i + 1) % this.list.length;
    if (this.next === 0) this.rounds++;
    return null;
  }

  /** The units of the list, once each. */
  ecus() {
    return this.list.map((c) => c.ecu).filter((e, i, a) => a.indexOf(e) === i);
  }
}

class CarExtra {
  /**
   * opts: store (SignalStore), log, diag() ({ reader, ready, link } of the shared read-only link or
   * null), wanted() (the catalog ids the theme on show uses), calibrate(field, value) (the Signals
   * page and the log).
   */
  constructor(opts) {
    this.o = opts;
    this.unit = null;
    this.tyreRaw = null;
    this.tyresAt = 0;
    this.limit = null;
    this.hvTemp = null;
    this.hvTempAt = 0;
    this.hv = null; // true once the battery unit has given its charge, false when it never did
    this.busy = false;
    this.told = {};
    this.jobs = [
      this._job('hybrid.battery.power', HV_VOLT, 500, () => this.hv === true),
      this._job('hybrid.battery.soc', HV_SOC, 5000, () => this.hv !== false, HV_IDS),
      this._job('engine.load', LOAD, 250, (s) => s.running),
      this._job('electrical.battery.voltage', V12, 2000, () => true),
      this._job('engine.intake.temp', INTAKE, 2000, (s) => s.running),
    ];
    this.amps = new Path(HV_AMP);
  }

  _job(id, list, everyMs, when, ids) {
    return { id, ids: ids || [id], path: new Path(list), everyMs, when, at: -Infinity, rest: 0 };
  }

  /** The SOME/IP fields for the kit's Car (its `extra`); the tyres have their own watch, start(). */
  handlers() {
    const seen = this.o.calibrate || (() => undefined);
    return {
      'de.bmw.infotainment.vehicle.Vehicle': {
        statusNewCurrentUnitsStatusExt: (v) => {
          const u = pressureUnitOf(v);
          if (u) this.unit = u;
        },
      },
      'de.bmw.dass.TrafficSignRecognition': {
        TrafficSignRecognition: (v) => {
          if (!v) return;
          seen('TrafficSignRecognition', {
            present: v.presentClassLimitSpeed,
            unit: v.unitOfMeasurementSpeedLimit,
          });
          const l = speedLimitOf(v);
          if (l !== null) this.limit = l;
        },
      },
      'de.bmw.infotainment.drivingexcitement.Efficiencytainment2': {
        statusBatteryTemperature: (v) => {
          seen('statusBatteryTemperature', v);
          this.hvTemp = hvTempOf(v);
          this.hvTempAt = Date.now();
        },
      },
    };
  }

  /** Watch the tyres, read every TPMS_POLL_MS. Resolves to the watch, or null. */
  start(signals) {
    const seen = this.o.calibrate || (() => undefined);
    return Promise.resolve()
      .then(() =>
        signals.watch(
          TPMS,
          '1',
          {
            statusTyrePressure: (v) => {
              if (!v) return;
              const raw = {};
              Object.keys(CORNERS).forEach((k) => {
                raw[k] = v['actualValuePressureTyre' + k + 'H'];
              });
              seen('statusTyrePressure', raw);
              this.tyreRaw = raw;
              this.tyresAt = Date.now();
            },
          },
          this.o.log,
          { pollMs: TPMS_POLL_MS },
        ),
      )
      .catch((e) => {
        this.o.log.warn('tyre pressures: ' + e);
        return null;
      });
  }

  /**
   * Once a second: what the car sends on change only goes to the store again, or a layout would take
   * it for stale. mph: the car shows miles; the sign's number then has no known scale and is left out.
   */
  publish(now, mph) {
    const store = this.o.store;
    if (this.tyreRaw && now - this.tyresAt < TPMS_KEEP_MS) {
      Object.keys(CORNERS).forEach((k) => {
        const bar = tyreBarOf(this.tyreRaw[k], this.unit);
        if (bar !== null) store.set('chassis.tyre.pressure.' + CORNERS[k], bar, now);
      });
    }
    if (this.limit !== null && !mph) store.set('vehicle.speed.limit', this.limit, now);
    // (a petrol car may fill the temperature too, so it counts only beside a battery that answers)
    if (this.hv === true && this.hvTemp !== null && now - this.hvTempAt < SIGNAL_KEEP_MS)
      store.set('hybrid.battery.temp', this.hvTemp, now);
    this.jobs.forEach((j) => {
      // slow reads stand until the next one is due, and through a few misses
      if (j.everyMs >= 2000 && j.value !== undefined && now - j.valueAt < j.everyMs * 4)
        store.set(j.id, j.value, now);
    });
  }

  /** Ask for the value most overdue, when there is one. state: { on, running }. */
  tick(now, state) {
    if (this.busy || !state.on) return;
    const wanted = this.o.wanted() || [];
    const due = this.jobs.filter(
      (j) =>
        j.ids.some((id) => wanted.indexOf(id) >= 0) &&
        j.when(state) &&
        now >= j.rest &&
        now - j.at >= j.everyMs,
    );
    // (the hybrid's other values wait for the battery unit's charge, which says there is one)
    const hvFirst =
      this.hv === null && wanted.some((id) => HV_IDS.indexOf(id) >= 0)
        ? due.filter((j) => j.id === 'hybrid.battery.soc')
        : [];
    const job = (hvFirst.length ? hvFirst : due).sort(
      (a, b) => (now - b.at) / b.everyMs - (now - a.at) / a.everyMs,
    )[0];
    if (!job) return;
    const d = this.o.diag();
    if (!d) return;
    if (job.path.rounds > 0 && job.path.next === 0 && d.link && d.link.wake)
      job.path.ecus().forEach((e) => d.link.wake(e));
    job.at = now;
    this.busy = true;
    Promise.resolve(d.ready)
      .then(() => this._ask(job, d.reader, now))
      .catch((e) => this.o.log.warn('car values: ' + e))
      .then(() => {
        this.busy = false;
      });
  }

  async _ask(job, reader, now) {
    const before = job.path.rounds;
    let v = await job.path.ask(reader);
    if (v !== null && job.id === 'hybrid.battery.power') {
      const amps = await this.amps.ask(reader);
      v = amps === null ? null : (-v * amps) / 1000;
    }
    if (v !== null) {
      if (job.id === 'hybrid.battery.soc') this.hv = true;
      job.value = v;
      job.valueAt = Date.now();
      this.o.store.set(job.id, v);
      this._tell(job, 'read from ' + reader.key(job.path.list[job.path.pick]));
      return;
    }
    if (job.path.rounds === before) return;
    job.rest = now + RETRY_MS;
    if (job.id === 'hybrid.battery.soc' && this.hv === null) {
      if (job.path.replied || job.path.rounds >= HV_TRIES) {
        this.hv = false;
        this._tell(job, 'no high-voltage battery answers; not asked again');
      }
      return;
    }
    this._tell(job, 'no control unit gives it; asked again every minute');
  }

  _tell(job, text) {
    if (this.told[job.id] === text) return;
    this.told[job.id] = text;
    this.o.log.info(job.id + ': ' + text);
  }
}

module.exports = { CarExtra, Path, pressureUnitOf, tyreBarOf, speedLimitOf, hvTempOf };
