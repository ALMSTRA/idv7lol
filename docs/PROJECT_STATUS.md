# Project status

_Last updated: 2026-12-31._ Version: **0.2.6** (experimental; the Store installs from the
`catalog` release or the `main` branch, see Compatibility).

Status words: **developed** (code exists), **tested locally** (automated tests or PC preview),
**compiled** (artifacts built), **published** (on GitHub), **tested in vehicle**.

## Where things stand

| Area                                                                                                                                                             | Status                                                                                                                                                                                                                |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository, licence, policies, templates, CI (lint, typecheck, tests, theme validation, secret scan, Windows installer job)                                      | published                                                                                                                                                                                                             |
| `@idv7lol/vehicle-signals`: 61 signals, units, 5 vehicle profiles, SignalBus                                                                                     | tested locally (10 tests), published                                                                                                                                                                                  |
| `@idv7lol/theme-schema`: schema v1, 15 component types, bindings, conditions, animations, palettes, display profile with reserved zones                          | tested locally (10 tests), published                                                                                                                                                                                  |
| `@idv7lol/theme-engine`: Canvas2D renderer, bindings/smoothing/staleness, animation player, hit testing, zone overlaps, layer cost                               | tested locally (15 tests), published                                                                                                                                                                                  |
| `@idv7lol/simulator`: vehicle model, scenarios, faults, recording/replay                                                                                         | tested locally (13 tests), published                                                                                                                                                                                  |
| `@idv7lol/theme-compiler`: validation, GLSL piece compiler (10 shaders), SDF font baking, PNG codec, CLI                                                         | tested locally (17 tests), published                                                                                                                                                                                  |
| Themes Performance (28 layers), Modern (39), Classic (29), example minimal (5)                                                                                   | validated, compiled into the app, published                                                                                                                                                                           |
| idv7lol Studio (Tauri 2 + React): canvas, library, inspector, layers, palettes, simulator, validation, timeline, build & deploy, console, i18n es/en, dark/light | developed, tested locally in the browser and as the desktop build; installer **compiled** (`idv7lol Studio_0.1.0_x64-setup.exe`, unsigned)                                                                            |
| idv7lol MGU app (Node 8): engine, signals, menu, diagnostics, kit (MIT) + cluster-render client (MPL-2.0), `mgu-repo.json`                                       | **tested in vehicle** (install and update to 0.2.11, Performance and Supercar Track drawn, turning off restores the factory cluster, live data and fuel from the engine unit); USB themes, images, animations not yet |
| Documentation (EN) + Spanish user guide                                                                                                                          | published                                                                                                                                                                                                             |

## First vehicle test (November 2026)

Car: BMW X4 M Competition (F98), 2021, iDrive 7. Installed from the MGU Store (`ALMSTRA/idv7lol`,
Branch channel, `main`). Confirmed on the car:

- the Store installs the app;
- the Performance and Supercar Track themes draw on the cluster;
- turning **Show on the cluster** off brings the factory cluster back.

Not checked in this run, so still unconfirmed: that factory telltales and pop-ups stay on top,
that each value matches the factory gauges, the Modern and Classic themes, palettes, USB themes,
image layers and animations. The I-step and the cluster-render version were not recorded.

## Second vehicle test (15 November 2026, car app 0.2.11)

Same car, installed from the Store's Branch channel at `main` (commit `cb0a59d`). Photos of the
app's page and the Store confirm on the car:

- the Store installs and updates the app to 0.2.11, and the app list shows it;
- the app connects to cluster-render (`id7`, no refused operations);
- live car data: speed, engine speed, oil and coolant temperature, the drive mode (COMFORT) and
  the gearbox position;
- the fuel level from the engine unit (30 %, 18 l) and the range (156 km), so the read-only
  diagnostic link to the engine unit works after the install fix; the tank size was still the
  65 l default;
- providers `VehicleCondition`, `DisplayDataServer` and `VehicleStabilizationManagement` answer.

Seen and still open: `BasicDataSet` reports an error and `DisplayDataServer2` gives nothing on
this car. The page showed gear R beside "gearbox D": the car was in reverse, and the second is the
shift programme (D/S/M), now labelled so. The layout was off in the
photos, so alerts, your own pictures and needles on the cluster are still unconfirmed.

## Architecture (short)

npm-workspaces monorepo. `packages/*` are TypeScript libraries shared by the Studio
(`apps/studio`, Tauri 2 + React 19 + Vite) and used by the compiler to produce the car runtime's
data. `apps/idv7lol` is the CommonJS Node 8 app for the head unit; it loads
`theme_<id>.js` modules (compiled themes: pieces with GLSL shaders, uniforms, palette colours and
dynamics) and the `font_sans.wad` SDF atlas, and drives `cluster-render`'s `panel` target.
`kit/` is the MIT app kit from cauliflowermossgrape/idrive7-apps (as of its commit fa3889a, car
app 0.2.33: safe boot, Stop all, Settings history, the new look of tabs and buttons, the knob
without a controller gate), vendored so the MGU Store can build the app
on the unit. Details: `docs/architecture/ARCHITECTURE.md`, `RENDERER.md`.

## Images (added 2026-11-09)

Import (button, drag and drop, paste), embedded PNG assets, full-window non-destructive image editor,
baking in the compiler and image layers in the car runtime: developed and tested locally (browser and
fake renderer client). **Image layers have not been tested in a vehicle.**

## Animated pictures, interface and web analysis (added 2026-11-09)

GIF, animated WebP, APNG and short videos import as sprite sheets, play in the Studio and compile to
one RGBA atlas that the renderer loops through a stepped `u_frame` animation: developed and tested
locally (browser import and compile, and a fake renderer client). The `sprite` shader and the
renderer-side animation **have not been tested in a vehicle.** At most 15 animations fit, because the
renderer allows 16 assets per client and text uses one.

The interface now uses the project logo, one icon set, a File menu, resizable panels and drawers in
small windows: tested locally in a browser.

## Community templates (added 2026-11-09)

`themes/community/` holds hand conversions of the seven Cluster Layouts by eroobeeroo
(GPL-3.0-or-later), offered as optional templates in the Studio. All seven pass validation with no
errors or warnings and compile. They are not bundled into the car app, and their differences from the
originals are listed in `themes/community/README.md`. **Not tested in a vehicle.** The installer was
rebuilt with this work (`idv7lol Studio_0.1.0_x64-setup.exe`, unsigned).

## Themes from a USB stick (added 2026-11-09)

Studio button, `.idv7pkg` package format and car app 0.2.0 import from `/media/<label>`: developed and
tested locally (unit tests on fake sticks, and the three bundled themes plus a community one packaged
and accepted). **Not tested in a vehicle.** The first car test must confirm that the app can read a
stick, that the new button appears, and that an installed theme draws like a built-in one.

## Map window (added 2026-11-23, car app 0.2.21)

A theme's `map` component, hosted from layers by cluster-render 0.8.2 or newer: developed and
tested locally. **Not tested in a vehicle by the project.** Reported working by a user on a G28
with iDrive 7 07/2022 and a CarPlay map (issue 13, with photographs), in Map View and in a
full-screen theme. `fit` `contain` (all of the map in the window, car app 0.2.23) is tested
locally only.

## Text layers (added 2026-11-25, car app 0.2.25)

Plain lines of text as cluster-render 0.8.11's text layers, behind the setting _Texts drawn by
the renderer_, off by default: developed and tested locally (the shipped client takes the font,
the layers and their strings; the line's layout compared with the service's). **Not tested in a
vehicle.** To check on a car: every text present, in place and sharp, colours following the
palette, the gear and the clock changing, and the Status tab's renderer line ending in
`text layers: N`.

## Online store (added 2026-11-27, car app 0.2.30)

The app's Store tab takes themes from idv7lol.com: a signed catalog, a download checked against
it, then the USB checks; a QR code opens the site's page on a phone, and what is sent from there
installs by itself. Off by default, parked only, and it needs `mgu-uplink` in the car. Protocol
and sources in `docs/architecture/STORE.md`. **Developed, tested locally, published; not tested
in a vehicle.** To confirm in a car: that `mgu-uplink` lets the app out after an install with
`mguInternet`, that the lease file appears in the data folder and its DNS answers, that Node 8 on
the unit accepts the site's certificate (with the clock off too), a download and an install, the
bar's relabelled buttons, and that the store stops when the car moves.

## Drive modes, theme options and recordings (added 2026-12-05, car app 0.2.35)

A theme or BMW original per drive mode, theme pictures, Try 10 s, the reason nothing is drawn, the
Check Control cut-out, Record drives, theme options with readout slots, and the predictive needle:
**developed, tested locally, published; not tested in a vehicle.** To confirm in a car:

- the Store installs 0.2.35 with the new field it reads (`KombiIF` `statusMenuCCMessage`);
- each drive mode brings its theme, and BMW original gives the factory cluster back;
- Try 10 s ends by itself, and at once when the car stops being parked;
- the cut-out uncovers the whole Check Control pop-up and closes after it. Its place (740, 570,
  580 x 150) comes from another project's photo, not from a measurement of ours;
- a recorded drive reaches the USB stick and opens in the Studio.

The eighteen community templates of the same date are validated and previewed, not tried on a car.
bimmer-lab/apps reports 8 layers per connection and 32 in all for cluster-render, where
`RENDERER.md` has 64 per app. Not checked yet.

## Pending (ordered)

1. **More vehicle tests.** Install, drawing and turning off are confirmed on one car. Still to
   confirm: telltales and pop-ups on top, values against the factory gauges, Modern and Classic,
   palettes, a USB theme, a theme with pictures or an animation, and the I-step and cluster-render
   version. Record them in `COMPATIBILITY.md`.
2. Check on a car that 0.2.38 ends issue #30 (layout in stages, Show off after a cluster restart), and
   the readings of 0.2.37 (tyres, speed limit, 12 V, intake air, load, hybrid battery), and
   map what is left: electric range, hybrid mode, oil and fuel pressure, instant consumption, brake,
   steering and yaw. Fuel level and range are mapped (`KombiIF` and OBD-II)
   and were read on the X4 M with 0.2.11; the odometer still needs a check.
   Also the BC button of 0.2.39 (issue #31, off by default; tested locally): whether the signal
   (`Light.IndicatorSteeringColumn`) is there on models other than the G05 X5, and that nothing else changes
   on the cluster with it on.
3. Theme upload path: done for USB sticks (car app 0.2.0); a download path with a short code needs
   a web service and stays planned.
4. Studio: PNG export of scenario sequences, project folders with assets. Done on 2026-11-09:
   multi-select resize, nested group editing, inline text editing, My pieces, and a car preview
   that runs the car's engine and shaders with WebGL.
5. Car runtime: opacity animations (needs a `u_alpha` in shaders), conditional transform clips,
   image layers upload path, `budget` event handling (lower rates).
6. Diagnostics: export report from Studio; QR/USB log export on the car (Cluster Layouts style).
7. Release: v0.2.6 brings ten more community themes, five redrawn ones, Tauri 2.13 and car app 0.2.40
   (layouts in stages, off after a cluster restart, the BC button; tested locally). Before it, v0.2.5 brought nine more community themes, three redrawn ones and car app 0.2.37 (tyres, speed
   limit, 12 V, intake air, load and hybrid battery readings, each text in its own font; tested
   locally). Before it, v0.2.4 brought forty-one community themes by other authors (validated and drawn, not tried
   on a car) and car app 0.2.36 (sleep guard, engine power, the renderer's quarantine on the page;
   tested locally). Before it, v0.2.3 let the Studio change a theme's vehicle profile in Theme details. Before it,
   v0.2.2 brought the Studio's debug overlay, theme options, predictive needle and recorded
   drives, and the eighteen templates from other MGU projects. Before it, v0.2.1, the first without a beta suffix (Vitest 5, car app 0.2.34's text fix in
   the Studio's car view, every theme up to Rosso, Viaggio and Navi); the Store's Tags channel can
   offer it. Before it, v0.2.0-beta.7: the Studio's new view in steps beside the classic one, and the
   desktop app updating itself from the releases (compiled; the update itself is untested until a
   later release exists). Before it, v0.2.0-beta.6 came with the Studio for Windows and macOS (needle on a photo, your own
   icons and needles, alerts, text styles, VDO Classic M as a template; car app 0.2.12, which
   requires cluster-render 0.6.4, in the `catalog` release). The Store's
   Tags channel skips pre-release tags, so the next car release needs a plain version tag to be
   installable from Tags.

## Known bugs / caveats

- Image background removal is by color across the whole picture, not by subject; the brush fixes the rest.
- The preview is not the car: Canvas2D vs RAMSES shaders (anti-aliasing, glow, text). Gradients use two
  stops on the car; radial gradients linear; shadows, dashes, tint, group clip not on car.
- Display profile geometry comes from Cluster Layouts (`verified: false` until our own test).
- Studio: the inspector edits one component at a time (multi-select supports common fields and
  transforms only); the condition editor handles a single comparison (complex trees are kept
  but shown as "edit in JSON").
- `value.digital` has a `tabular` field that neither the preview nor the car applies; themes carry it, so it stays in the schema.
- Development mode (`npm run dev:studio`, no Tauri): Save downloads a file and bundle export
  downloads separate files.
- The Tauri installer is unsigned (no certificate).

## Compatibility

iDrive 7 (MGU) only; cluster-render ≥ 0.8.7 (car app 0.2.21); Node 8 on the unit. Development car: iDrive 7,
I-step `20w44.1-1-3` (a software identifier, not a renderer version). See
`docs/compatibility/COMPATIBILITY.md`.

## Important decisions

- Own declarative theme format (schemaVersion 1); the compiler maps it to one small GLSL layer
  per piece (the proven safe pattern; one huge shader restarted a KOMBI upstream).
- zod 4 with `.prefault({})` for nested defaults; types inferred from schemas.
- Text on the car via an R8 SDF atlas (Barlow, OFL) baked by our own TrueType-to-SDF pipeline;
  digits first in the glyph order so shaders can draw numerals.
- Studio: Tauri 2 + React 19 + Vite 8 + zustand; no telemetry; fonts bundled from @fontsource.
- The MGU app embeds compiled themes as JS modules + `.wad` atlas (kit ships top-level files);
  generated files are committed because the Store builds on the unit.

## Development commands

See [developer/BUILD.md](developer/BUILD.md) and [CONTRIBUTING.md](../CONTRIBUTING.md). Tests: `npm test` (122 passing).

## Next milestone

The rest of the vehicle checks (pending item 1) and the remaining signal providers (item 2).
