'use strict';
// Runs the car app's own modules under the Node the head unit has (8.x), which the Vitest suite
// can't: every bundled theme is built by the car's engine against a client that counts what it
// is asked for, and every `.idv7pkg` in the folder given as argument is read and checked like the
// car does on a USB stick, then built too. Plain CommonJS and ES2017 on purpose, so it runs on
// Node 8.9.4 and 8.16.2 (both seen on head units).
//
//   node tools/development/car-node8-check.cjs [folder with .idv7pkg files]

const fs = require('fs');
const path = require('path');
const EventEmitter = require('events');

const APP = path.join(__dirname, '..', '..', 'apps', 'idv7lol');
const load = (m) => require(path.join(APP, m));

const { ClusterEngine } = load('engine.js');
const { readPackage } = load('usb_themes.js');
const SHADERS = load('shaders.js');
const index = load('themes_index.js');
const spec = JSON.parse(fs.readFileSync(path.join(APP, 'app.json'), 'utf8'));
// Loaded only to prove they parse and initialise on this Node.
load('cluster_render_client.js');
load('signals.js');
load('conditions.js');
load('text.js');
load('units.js');
load('fuel.js');
load('etc2.js');
load('tz.js');
load('page.js');
load('drive_themes.js');
load('check_control.js');
load('display_guard.js');
load('bc_button.js');
load('drive_recorder.js');
// Every bundled theme's picture for the Themes tab, read and cut into boxes as the car does.
const thumbs = load('thumbs.js');
index.themes.forEach((t) => {
  const pic = t.thumb
    ? thumbs.boxesOf(thumbs.decode(fs.readFileSync(path.join(APP, t.thumb))))
    : null;
  console.log(
    (pic ? 'ok   ' : 'FAIL ') +
      t.id +
      ' picture' +
      (pic ? ' (' + pic.boxes.length + ' boxes)' : ': none'),
  );
  if (!pic) process.exitCode = 1;
});
// The kit's runtime goes into the app too (kit/tools/build.py). It needs the head unit's oap-sdk
// to run, so here it is only compiled, which is enough to catch syntax this Node lacks.
const vm = require('vm');
const KIT = path.join(__dirname, '..', '..', 'kit', 'runtime');
fs.readdirSync(KIT)
  .filter((f) => /\.js$/.test(f))
  .forEach((f) => {
    const src = fs.readFileSync(path.join(KIT, f), 'utf8');
    new vm.Script(require('module').wrap(src), { filename: 'kit/runtime/' + f });
  });

// main.js and vehicle.js need the kit, which is next to them only in the built app: compiled too,
// with every other file of the app, so syntax newer than ES2017 never reaches a car.
fs.readdirSync(APP)
  .filter((f) => /\.js$/.test(f))
  .forEach((f) => {
    const src = fs.readFileSync(path.join(APP, f), 'utf8');
    new vm.Script(require('module').wrap(src), { filename: 'apps/idv7lol/' + f });
  });
// The page: every bundled theme's sketch on a canvas that takes any call.
const page = load('page.js');
const anyCanvas = new Proxy(
  {},
  { get: (_t, name) => (name === 'textWidth' ? () => 100 : () => anyCanvas) },
);

class CountingClient extends EventEmitter {
  constructor() {
    super();
    this.ready = true;
    this.next = 1;
    this.live = new Set();
  }
  make() {
    const ref = this.next++;
    this.live.add(ref);
    return ref;
  }
  effect() {
    return this.make();
  }
  image() {
    return this.make();
  }
  asset() {
    return this.make();
  }
  drop(ref) {
    this.live.delete(ref);
  }
  pixels() {}
  uniform() {}
  bind() {}
  set() {}
  animate() {
    return 1;
  }
  stop() {}
  status() {}
}

function fontsFor(theme) {
  const fonts = {};
  theme.fonts.forEach((fam) => {
    const file = path.join(APP, 'font_' + fam + '.wad');
    if (!fs.existsSync(file)) return;
    fonts[fam] = { metrics: load('font_' + fam + '.js'), pixels: fs.readFileSync(file) };
  });
  return fonts;
}

let failures = 0;

const units = load('units.js');

/** The theme as drawn, then in each of the driver's other units (units.js). */
function check(name, theme) {
  checkOne(name, theme);
  if (!theme.units) return;
  Object.keys(units.SYSTEMS).forEach((system) => {
    const groups = units.SYSTEMS[system];
    if (!groups.length) return;
    const shown = units.applyUnits(theme, groups);
    if (shown === theme) return;
    checkOne(name + ' in ' + system, shown, { get: () => ({ value: 90, t: 1000000 }) });
  });
}

const themeOptions = load('options.js');

/** Each value of each option inside the theme (options.js), swapped in: as many layers again. */
function checkOptions(name, theme) {
  themeOptions.optionsOf(theme).forEach((o) => {
    o.values.forEach((v) => {
      if (v.id === o.default) return;
      const choice = {};
      choice[o.id] = v.id;
      const shown = themeOptions.applyOptions(theme, choice, []);
      if (shown.pieces.length !== theme.pieces.length) {
        failures++;
        console.log('FAIL ' + name + ' option ' + o.id + '=' + v.id + ': the layers changed');
        return;
      }
      checkOne(name + ' option ' + o.id + '=' + v.id, shown);
    });
  });
}

function checkOne(name, theme, signals) {
  try {
    const client = new CountingClient();
    const engine = new ClusterEngine({
      client,
      log: { info() {}, warn() {} },
      theme,
      fonts: fontsFor(theme),
      signals: signals || { get: () => undefined },
      sweep: () => false,
      now: () => 1000000,
    });
    engine.tick();
    if (signals) engine.tick();
    const st = engine.status();
    const want = theme.pieces.length + (theme.images || []).length;
    if (st.failed) throw new Error('the engine gave up building it');
    if (st.layers !== want) throw new Error(st.layers + ' layers made, ' + want + ' expected');
    engine.setShown(false);
    if (client.live.size) throw new Error(client.live.size + ' layers left after switching off');
    console.log('ok   ' + name + ' (' + st.layers + ' layers)');
  } catch (e) {
    failures++;
    console.log('FAIL ' + name + ': ' + (e && e.message));
  }
}

console.log('Node ' + process.version + ', car app ' + spec.version);

index.themes.forEach((t) => {
  const theme = load(t.module + '.js');
  check(t.id, theme);
  checkOptions(t.id, theme);
  if (!Array.isArray(theme.preview) || !theme.preview.length)
    throw new Error(t.id + ' has no sketch for the app page');
  page.drawPreview(anyCanvas, theme, theme.paletteSelection.default, 0, 0, 820);
});

const dir = process.argv[2];
if (dir) {
  const files = fs.readdirSync(dir).filter((f) => /\.idv7pkg$/.test(f));
  if (!files.length) {
    failures++;
    console.log('FAIL no .idv7pkg files in ' + dir);
  }
  files.forEach((f) => {
    let read;
    try {
      read = readPackage(fs.readFileSync(path.join(dir, f)), {
        appVersion: spec.version,
        shaders: SHADERS,
        fonts: ['sans'],
      });
    } catch (e) {
      failures++;
      console.log('FAIL ' + f + ' refused: ' + (e && e.message));
      return;
    }
    // Pictures come from the package's folder on the car; here only the layers are counted.
    check(f, Object.assign({}, read.theme, { images: [] }));
  });
}

if (failures) {
  console.log(failures + ' failed');
  process.exitCode = 1;
}
