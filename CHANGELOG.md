# Changelog

All notable changes to idv7lol are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

Status words used below: **developed** (code exists), **tested locally** (automated tests or a
PC preview), **compiled** (artifacts built), **published** (on GitHub), **tested in vehicle**
(confirmed on a car). They are not interchangeable.

## [Unreleased]

## [0.2.6] - 2026-12-31

### Added

- Car app 0.2.39: the **BC button** on the end of the indicator stalk can step a theme's readout to its
  next value (issue #31, nbaltic3). Off by default: Settings > BC button. The app only listens to
  the signal, which Cluster Threeads (MIT) found and uses on a G05 X5; other models are unknown (tested
  locally, not tried on a car).
- Community theme Diesel ID8 Modi by nbaltic3 (issue #32), as its author sent it. Validated and drawn,
  not tested in a vehicle.
- Community theme R-LAB Spirit by Razvan-713 (issue #33), as its author sent it: hybrid dials with an
  option for the phone's map. It uses all 64 layers an app may have. Validated and drawn, not tested in
  a vehicle.
- Eight community themes by other authors: E39 and Mapa (vucko-adv), M8 and R8 (AnamRaz), 330e M (wswaileh),
  M550i Midnight (tkdwns75757272-debug), M Track OEM+ (sprof1k) and Meridian (Drake1804). Sources, licences
  and changes are in `themes/community/README.md`. Validated and drawn, not tested in a vehicle.

### Changed

- Zeiger's Horizon, Concours and VFD, Sport Nav and Phantom follow their authors' new drawings.
- Studio: Tauri 2.13 and current packages.
- Car app 0.2.40: the app kit from cauliflowermossgrape/idrive7-apps 0a5f8bb and cluster-render's client
  from 0.11.8, which cleans up in one place after a lost connection and refuses a mesh with a wrong
  index. When the head unit runs short of memory, the log says which app holds how much (tested locally,
  not tried on a car).
- A change of a theme option makes only the layers it changes again; the whole layout was drawn again
  before.

### Fixed

- Car app 0.2.38: a cluster that restarts with a layout on it no longer gets the layout again at every
  start (issue #30, a G20 M340i: the cluster and the HUD went dark until the app was removed). Its log
  shows the display service going away 2.5 s after the layout reached it, twice, on a start where the
  saved **Show on the cluster** had put the layout up by itself. The first such restart, within 10 s of
  a change on the display, now turns Show off, and it stays off over restarts until it is pressed with
  the car parked. The page says so, where it said "Renderer not connected" (tested locally, not tried
  on a car).
- A layout goes up in stages: one new shader every 250 ms, each after the cluster shows the one before.
  The KOMBI compiles new shaders inside its render loop and restarts when one pass takes 1.2 s, and
  cluster-render spreads them only past 16, more than a bundled theme has. This is the likely cause of
  that restart, not a confirmed one. A bundled theme is complete 0.5 to 2.3 s after it shows (tested
  locally, not tried on a car).

## [0.2.5] - 2026-12-22

### Added

- Car app 0.2.37 reads more of the car, each only while the theme on show uses it: the tyres' pressures,
  the speed limit sign, the 12 V battery, the intake air, the engine's load and, on hybrids, the
  high-voltage battery's charge, power and temperature. Themes that already had a place for them
  showed dashes. The sources are other apps' readings (car_vitals, Zeiger, eDrive Live and Redline, all
  MIT); a car that doesn't send one keeps the dashes (tested locally, not tried on a car).
- Nine community themes by other authors, with their own artwork: Artura 720S, Senna and 750S
  (supercrossed), Horology and Horology Dark (Adam, pinguinooo), Cavallino and Sport Nav (Wusijied),
  Phantom and Grand National (james10424). Sources, licences and changes are in
  `themes/community/README.md`. Validated and drawn, not tested in a vehicle.

### Changed

- Zeiger's Vintage, VFD and Apex follow their author's new drawings: slanted block bars, cruise
  control, speed limit and outside temperature (0.2.0).
- Car app: the app kit from cauliflowermossgrape/idrive7-apps d7f8b92 and cluster-render's client from
  0.11.0. Nothing newer than cluster-render 0.8.7 is required.
- Studio: the "Tabular digits" switch is gone; neither the preview nor the car ever applied it.

### Fixed

- Car app: each text is drawn in its own font. Themes with two or three (53 of them) had every text in
  the first one (tested locally in the Studio's car view, which runs the car's engine).
- Car app: the rows of a data panel have the label at the left and the value at the right, as in the
  Studio's preview; the car put the label next to the value.
- Car app: glowing shift lights are as wide as in the preview.

## [0.2.4] - 2026-12-15

### Added

- Forty-one community themes by other authors, as close to their originals as the format allows, most
  with their own artwork: Notte and Pista; Zeiger's Apex, Concours, Corsa, Dark Moon, Ember Sunrise,
  Horizon, VFD and Vintage; AAR's Apex, Artifact, Bumerang, Curved and Lame; ID8 Sport, M Neskuchno,
  Runway and Shak; Five, Hyper, Roadster and Supercar; S58 Race and Highway; Artura Comfort and
  Sport; F8X; E39 M5 Classic; Neon, Six Pack, Glass Cockpit and Fighter HUD; Synthwave, Chrom,
  Klassik, Karte and Lambo; Arrowhead Serif, Chicane and Code Rain. Sources, licences and changes are
  in `themes/community/README.md`. Validated and drawn, not tested in a vehicle.
- Car app 0.2.36: nothing is asked of the car over diagnostics once it has been locked and left, or
  the head unit switched off, for a minute, so the car can go to sleep (the app kit's sleep guard, from
  cauliflowermossgrape/idrive7-apps cf4f92f). The car's state is also read from its second copy,
  the only one some cars send (tested locally).
- Car app: themes that show the engine's power get it from the car's torque and engine speed
  (tested locally).
- Car app: the page says "Stopped by the renderer" when cluster-render 0.9.0 or newer keeps the
  layout off the cluster because it restarted with it on (tested locally).

### Changed

- Aero 0.1.1 has its source's current text and redline colours.
- Studio: the template list loads each community theme when its card comes into view, and its still
  shows the theme's pictures (tested locally).
- Car app: cluster-render's client from 0.9.7. Nothing newer than 0.8.7 is required.

## [0.2.3] - 2026-12-11

### Fixed

- Studio: a theme's vehicle profile can now be changed in Theme details ("Car it is made for").
  Before, it could only be edited in theme.json, so switching the simulator to Plug-in hybrid
  kept a "Signal … is not available on vehicle profile" warning that looked impossible to
  clear. The simulator now says when its profile differs from the theme's (tested locally).

## [0.2.2] - 2026-12-08

### Fixed

- **The Theme options panel fits the Studio's side panel.** Its rows were wider than the panel, so
  the buttons to delete a value or add a change were cut off. Checked in the running Studio.

### Added

- **Eighteen more community templates**, hand conversions of other MGU projects: Vector, Rally,
  Drag, Retro 80s, M, M view and Sport (bimmer-lab/apps), E36 and E36 EU (aidac/apps), Sport
  (james10424/idrive7-custom), M Dials (FDX100/KB), M Cluster (Acmilangr365/idrive7-apps),
  Performance and Three-dial with their Comfort versions (Vizualyse/idrive-apps), Cockpit+
  (Hyperionism) and Cluster+ (chyiz). Validated and previewed locally; not tested in a vehicle.
- **Car app 0.2.35.** A theme (or BMW original) per drive mode, after the mode holds 6 s and at
  most one change every 20 s; real pictures of the bundled themes in the Themes tab (drawn at
  build time, 43 KiB in all; the sketch where there is none); Try 10 s while parked; the page says
  why nothing is drawn; BMW's Check Control pop-up area kept free through a cluster-render cut-out
  while the cluster lists a new message (KombiIF `statusMenuCCMessage`, as james10424/idrive7-custom
  found); Record drives writes the simulator's recording format and copies it to a USB stick;
  the driver picks theme options under Settings > Theme options. Developed and tested locally;
  not tested in a vehicle.
- **Theme options and readout slots.** A theme can offer choices inside itself (colours, component
  fields, which reading goes in a panel). The Studio defines and previews them under Palettes >
  Theme options, the compiler swaps each value into the layers the theme already has, and Modern
  carries three as an example. Developed and tested locally.
- **Studio tools.** A debug overlay on the canvas (boxes, ids, layers per piece, reserved zones,
  live values of the selection); a predictive needle (`binding.predict`, opt-in) that carries
  needles and bars on between slow readings, in the engine, the Studio preview and the car app;
  open a recorded drive and replay it in the simulator with pause, speed and seek; a simulator
  "car update" interval to preview slow data. Developed and tested locally.

## [0.2.1] - 2026-12-04

The first release without a pre-release suffix. It gathers everything since beta 3, including
what came out as betas 4 to 7.

### Changed

- **Car app 0.2.33: the app kit as upstream has it at idrive7-apps fa3889a.** On a car whose HMI
  has no controller gate, the app's screens now follow the iDrive knob, its press and its tilts
  east and south from the car's own controller messages (north and west stay with the HMI, as
  BMW's menu and BACK); the build asks for read access to that one field
  (`FrontCCU.statusRotaryEncoderState`), as every kit app does upstream. The kit's demo feed no
  longer runs a timer 20 times a second while the app shows the car's data, and the car-time
  reading no longer lets go of another watch on the cluster's interface. The kit's own
  translations are not taken over: the app keeps its own. Compiled as an offline preview and
  checked on Node 8; **not tested in a vehicle**.
- **Car app 0.2.32: the kit's new look and cluster-render 0.8.19's client.** The app kit as
  upstream has it at idrive7-apps fcee7de: tabs, buttons, choices and badges in normal case, the
  chosen one lit from below, and an app's touch areas sent again when the renderer connects. The
  renderer's client is cluster-render 0.8.19's, copied as it is; its cut-outs (a window through
  every layer) are not used. Compiled as an offline preview and checked on Node 8; **not tested
  in a vehicle**.
- Dependencies: Tauri 2.12.7 with its plugins and tools, Vite 8.4, lucide-react 1.85, Prettier
  3.10, typescript-eslint 8.74, Vitest 5.1 (the old one's test runner had security advisories),
  and `actions/upload-artifact` 7 in the build workflow.

### Fixed

- **Texts no longer show a faint stroke after a lower-case "l" (car app 0.2.34).** The text
  shader looked at each letter a little wider than its cell in the font atlas and caught the
  left stem of the "m" stored next to the "l"; it now keeps to the letter's own cell. Every
  theme that draws texts as effect layers had it, in the car and in the Studio's car view.
  Tested locally (a test over the whole atlas, drawn with the car engine on a PC); **not tested
  in a vehicle**.
- The format check of the repository passes again: `apps/idv7lol/app.json` and `shaders.js`,
  which the theme build writes, are now written in the repository's format.

### Added

- **Three community themes: Rosso, Viaggio and Navi.** Rosso (`themes/community/ct-rosso`): a
  round rev counter with the gear in its middle between two panels on red carbon (grey as a
  palette), the speed and the drive mode on the left, four gauge bars round the car's own gear
  display on the right. Viaggio (`ct-viaggio`): the map across the panel with a small rev counter
  at the left in a smoked glass housing (five face colours as palettes) and a glass bar of
  readings at the bottom right. Both converted by hand from Cluster Themes 0.33.2. Navi
  (`kb-navi`): a map window on the left, the speed inside a red arc that fills with it, fuel and
  tyre-pressure cards round the gear display; converted from KurdBimmer Themes 0.38.0. 59 themes
  in all; they come by the online store or a USB stick, not with the car app. Tested locally
  (validated, drawn with the car engine on a PC); **not tested in a vehicle**.
- **A community theme: Giallo** (`themes/community/ct-giallo`). A hooded rev counter with a yellow
  band between two round pods: the speed in gold, the drive mode, the gear, the clock and the
  outside temperature inside the dial, boost, oil, coolant and oil pressure with slim gold bars in
  the left pod, the tyre pressures round the car's own gear display with the fuel and the range in
  the right one. Red, silver and gunmetal dials are palettes. Converted by hand from Cluster
  Themes 0.31.5 (MIT, see `themes/community/README.md`); 56 themes in all. It comes by the online
  store or a USB stick, not with the car app. Tested locally (validated, drawn with the car engine
  on a PC); **not tested in a vehicle**.
- **A community theme: Hexa** (`themes/community/ct-hexa`). A wide glass rev arc of 23 blocks over
  a floor of lit hex tiles, the gear in red and the speed in the black well under it, boost,
  coolant, oil and intake in glass panels on the left, the drive mode, power, torque, the fuel and
  the range on the right. Converted by hand from Cluster Themes 0.30.2 (MIT, see
  `themes/community/README.md`); 55 themes in all. It is not one of the sixteen the car app
  carries: it comes by the online store or a USB stick. Tested locally (validated, drawn with the
  car engine on a PC); **not tested in a vehicle**.
- **Car app 0.2.31: the app kit as upstream has it** (idrive7-apps 23e128f). What that brings:
  _safe boot_ (after two failed starts in a row the app starts with default settings in memory
  and a page that says what failed), _Stop all_ at the top of the app's settings (every kit app
  stops what it does on the car; idv7lol gives the cluster back until it ends), _Settings
  history_ (the last ten changes, each undone in one tap), the app counts as ready as soon as it
  can draw, and the car's time is taken from the time the cluster shows. The build now asks for
  read access to that one field (`KombiIF.statusShowTimeDate`), as every kit app does upstream.
  Compiled as an offline preview and checked on Node 8; **not tested in a vehicle**.
- **The store in the car (car app 0.2.30).** A **Store** tab on the app's page offers the themes
  of idv7lol.com: _Next_ goes through the catalog, _Install_ and _Yes, install_ download one, and
  it joins the Themes tab without changing the cluster. The tab also shows a QR code: scanned
  with a phone it opens the site's page for that car, and what is sent from there installs by
  itself while the tab is open. Off until _Settings › Online store_ is on, only while parked, and
  only in a car with internet for apps (`mgu-uplink` from the MGU Store and a phone hotspot; the
  package now says `"mguInternet": true`). The catalog must carry idv7lol's signature (ECDSA
  P-256), a theme must be the file the catalog names (size and SHA-256), and it then passes the
  same checks as a USB package. Nothing about the car is sent. `docs/architecture/STORE.md` has
  the protocol; `apps/idv7lol/certs.js` is mgu-store's certificate check, copied verbatim
  (GPL-3.0-or-later). Tested locally (a stand-in server, the page drawn on a PC, Node 8 against
  the live site); **not tested in a vehicle**.
- **Five community themes**: Apex II (a round rev counter with a red needle and the gear in its
  middle), Veloce (a wide arc of rev tiles), Circuit (three round dials on carbon), Aero (a rev
  rail across the screen on navy) and Vetro (a dial under glass on a perforated floor, in black,
  red or yellow). Converted by hand from Cluster Themes 0.26.0 (MIT, see
  `themes/community/README.md`); 54 themes in all. Tested locally (validated, drawn with the car
  app's engine on a PC); not tested in a vehicle.

### Changed

- **The car app declares 50 MiB of disk (car app 0.2.29)**, `maxDiskUsage` in
  `apps/idv7lol/app.json`, where it had the kit's default of 20 MiB. It still carries sixteen
  themes and takes 13.1 MB with the kit, so the room is for themes installed from a USB stick.
  Other apps of the same kit declare 25 and 100 MiB; that this app installs with the higher
  figure is not tested in a vehicle.

### Fixed

- **Car app 0.2.27 did not install** (reported from a car: `E_APP_MANAGER_MAX_DISK_USAGE_EXCEEDED`,
  nothing installed). Unpacked it took 22.3 MB and the package declares 20 MiB; 0.2.26 took 10.5 MB.
  **Car app 0.2.28** carries sixteen themes and takes 10.9 MB: Circuit, Veloce and Vetro, whose
  backdrops are the heaviest pictures, are no longer in the app and go to the car on a USB stick
  like the rest. The build now fails when the app would take over 12 MiB unpacked. Tested locally
  (sizes measured, package built); the install is not tested in a vehicle.

### Changed

- **The car app carries nineteen themes (car app 0.2.27)**, eight of its own and eleven community
  ones: Giallo, Lily Pad, Map View, Modern, Neon Drive, Night Minimal, Supercar Track, VDO Classic M, Analog Sport, Classic Cluster, Aero, Apex II, Circuit, Veloce, Vetro, Digital Dash, GT3, Live Cockpit and Neon City. Classic, Heritage 89, Performance, Rally Dash and Volt Runner are no longer in the
  app; they stay in the Studio and on the site and go to the car on a USB stick. A car that had
  one of those five chosen shows the first theme of the list after the update, and a new install
  starts with Modern (it was Performance). The list is `BUNDLED` in
  `tools/build/build-mgu-themes.ts`, which now also removes what an earlier build left of a theme
  no longer carried. Tested locally; the eleven community themes are not tested in a vehicle.
- **Car app 0.2.26** with the two below. Tested locally; not tested in a vehicle.
- `apps/idv7lol/cluster_render_client.js` from idrive-apps b0f8237 (cluster-render 0.8.14): a
  host from layers can be sent hidden (`hide`), so a map hosted nowhere is not drawn on its own
  slot either. Copied verbatim; idv7lol does not use it yet, and the renderer it asks for stays
  0.8.7.
- `kit/runtime/car.js`, `mgu.js` and `signals.js` from idrive7-apps 527e9b2: a watch's re-read
  stops when the watch is shut down (it went on asking a proxy that was gone), a gear can come
  from an app's own source on a car that sends none, and home-screen widget texts in Simplified
  Chinese.
- **Texts drawn by the renderer (car app 0.2.25, a setting, off by default).** With _Texts drawn
  by the renderer_ on and cluster-render 0.8.11 or newer, a plain line of text (a label, a value
  without a unit beside it, the gear, the driving mode, the clock) is one of the renderer's text
  layers: the glyph atlas goes once as a font, then only the string when it changes, and the
  service lays the line out, where the app's own layer looks every pixel up in 32 glyphs. A line
  with a second colour or size (a value with its unit, a status row), a glow or an animation
  stays as it was, and so does everything with the setting off, an older renderer, or after the
  renderer refuses a text layer. The font table holds whole atlas pixels, so such a line can sit
  up to a pixel and 2% of its height off where the Studio draws it. Tested locally (the client
  the app ships takes the messages; the layout compared with cluster-render's own); **not tested
  in a vehicle**, which is why it is off unless asked for.
- **Car app 0.2.24** with the two below. Tested locally; not tested in a vehicle.
- `apps/idv7lol/cluster_render_client.js` from idrive-apps 3fe7c37 (cluster-render 0.8.12): video
  frames through shared memory, a scene file's animation sequences (`--play`, `--skip`), a scene's
  `over_order`, and text layers the service lays out (0.8.11). Copied verbatim; loads on Node
  8.9.4. idv7lol uses none of the new calls yet (its texts stay glyph layers from its own atlas),
  so the renderer it asks for stays 0.8.7.
- `kit/runtime/display.js` and `kit/runtime/gauges.js` from idrive7-apps 454e47f: the kit's new
  look for the app's page on the central screen (tabs, buttons and chips) and the controller's
  mark, a white ring in a halo of the theme's colour.
- `apps/idv7lol/cluster_render_client.js` follows upstream again (idrive-apps 7dd5e04,
  cluster-render 0.8.7): hosting from layers, canvases, shared values, eased animations, the text
  helper's messages and the rest of 0.7.0 to 0.8.7. Copied verbatim; loads on Node 8.9.4.
- `kit/runtime/car.js` from idrive7-apps 683a4a4: a manual's gear no longer stays on R after
  reverse, and learned gear ratios are kept between drives (`gear_ratios.json` in the app's data
  folder). The kit's new Traditional Chinese is not taken: the vendored kit has no localization
  fonts, and the app's own strings have no zh-TW translation.
- **Themes tab of the car app (0.2.16, 0.2.17):** a finger pulled sideways moves the three sketches with
  it and, past 90 px, changes the theme (to the left: the next one); a tap on the sketch of the
  theme before or after picks it; and both sketches are places the controller's knob stops at and
  presses. The Theme button still goes to the next one. Touch needs the Store's renderer drawing
  the page, as on the car this was reported from. Tested locally (the kit's display code driven
  on a PC); not tested in a vehicle.
- **A theme's sketch shows its pictures**, as a mosaic of their colours (at most 900 tiles, the
  tiles growing until they fit); before, a picture was left out, or a plain panel when it covered
  most of the layout, so a theme made of pictures looked nearly empty. The compiler writes that
  sketch into `theme.sketch` and leaves `theme.preview` as it was, so themes exported from the
  Studio from now on carry both and a car app before 0.2.17 goes on drawing the plain one; a
  turned picture is still left out. Car app 0.2.17 reads `sketch` from a package installed from
  USB too (0.2.16 drew the mosaic of bundled themes only). The neighbours' sketches are dimmed less.
- Car app 0.2.15 requires cluster-render 0.6.9 (was 0.6.6) and the Store's
  deploy tool 0.8.27 (was 0.8.21). cluster-render 0.6.9 gives up at 5 s a fetch the KOMBI accepts
  and never completes and publishes the scene fresh instead of leaving the panel waiting, and at
  start-up waits for the cluster's own content before its first request. mgu-deploy 0.8.23 to
  0.8.27 keep the head unit from restarting when an updated program crashes, free app user ids
  left held by earlier installs, count starts that end in a power cut or an early crash towards
  safe mode, and write less to the unit's storage on installs. Not tested in a vehicle.
- The app kit's runtime is refreshed from cauliflowermossgrape/idrive7-apps (35bca28): a
  diagnostic read no longer takes another app's answer to a different identifier as its own, or
  lets another app's refusal replace an answer; a tall glyph atlas goes to the head unit's
  renderer in pieces; `ctx.onTouch` for a gesture; an engine's own Auto redline. The Spanish
  build of the kit (`--language es`) and its iDrive 8 screen description are not taken:
  `kit/tools/build.py` stays as it was.
- `apps/idv7lol/cluster_render_client.js` follows upstream (idrive-apps 2dcead2): `host()` can
  ask for an edge on a hosted picture, which idv7lol does not use.
- `apps/idv7lol/cluster_render_client.js` follows upstream again (idrive-apps a3b9058,
  cluster-render 0.8.0): a layer can ask for its target to stay loaded off screen (`preload`) and
  for upload bandwidth (`others_fps`), and the client tells when another app holds its videos
  (`fps_cap`). idv7lol uses none of them yet, so it still asks for cluster-render 0.6.9.
- README: pictures of the Studio's new and classic views and of the car app's modern and classic
  screens (drawn on a PC), and a short guide to using the app in the car.
- Before it, car app 0.2.14 raised them to cluster-render 0.6.6 (from 0.6.4) and the Store's
  deploy tool 0.8.21 (from 0.8.19). cluster-render 0.6.5 remembers across drives the upload level
  the KOMBI accepts, and 0.6.6 keeps the scene through a warning or an open door and maps it
  again when the slot unlocks, instead of leaving the panel blank until a new fetch. mgu-deploy
  0.8.21 refuses, before changing anything, an app that asks for something the head unit lacks,
  and restores other apps the app manager dropped during an install. Not tested in a vehicle.
- The app kit's `kit/runtime/signals.js` is refreshed from cauliflowermossgrape/idrive7-apps
  (bae1732): method calls and the set-up of their proxies go ahead of the `watch()` set-ups
  waiting, and after four of them in a row a set-up goes next. The car app reads fuel over
  diagnostics while it watches some fifteen interfaces, so those reads no longer wait behind
  every set-up. Tested locally.
- `apps/idv7lol/cluster_render_client.js` is the upstream file again (idrive-apps dd61304): it
  had fallen behind by `host()`, the `host` event and a scene's `layers` options, which idv7lol
  does not use.
- The setting _Bottom strip > Covered by the layout_ says it may leave black boxes. A measurement
  on a G80 M3 (idrive-apps #199) agrees with the default: a layout that ends at y 646 leaves none.
- The car app's buttons are **Show**, **Theme**, **Palette**, **Page** and **Settings**: the five
  labels were wider than the screen (Palette was cut and Remove USB theme never showed), and
  there was no way to open the app's Settings (time zone, tank size, bottom strip). A theme that
  came from USB is removed with _Settings > Theme from USB on show > Remove it from the car_.
- The cluster's theme is the setting `clusterTheme`. It was `theme`, which is the kit's own name
  for the colours of an app's page: the kit could set it back to the first theme once, and the
  page could not follow the kit's colour scheme. The theme chosen before is carried over.
- **Supercar Track** is redrawn closer to an Italian supercar's digital cluster: a thick rev band
  of 30 blocks counting to 10 (red from 7) under a yellow and red rim, a yellow inner line with the
  numbers, a huge red gear with the drive mode beside it and the odometer to its right, the speed
  bottom right, a hexagon floor with a lane in perspective (original artwork), side panels with
  leaning bars for oil, water, fuel and gearbox oil, the time and outside temperature, and a pill
  that says Low fuel. Its Track and Corsa palettes keep their names. Tested locally; not tested in
  a vehicle.
- The car app is version 0.2.13, so the MGU Store's Releases channel offers the new app screen,
  the idv7lol icon, the fixes below, the newer cluster-render and deploy tool, alerts, your own icons and needles, text styles, the X4 M
  fixes, VDO Classic M, Lily Pad, Neon Drive, Heritage 89, the new Supercar Track, Volt Runner, the
  fuel readings, the needle fix, the bottom strip fix, ETC2 animations and the fixes taken from
  upstream below as an update. The `catalog` release holds the new package.
- The car app requires cluster-render 0.6.4 or newer (was 0.5.2, then 0.5.9), so the Store brings
  its fixes along: a scene the cluster accepted and then never mapped (a cluster still starting, or
  a lock while parked) is asked for again instead of leaving the panel blank (0.5.5, 0.5.6); a
  layer whose atlas the renderer refused lets go of the cluster, which goes back to its own gauges,
  instead of holding an empty panel (0.5.9); no mapping guard turns a target off for good after
  two display drops, a drop is only logged (0.5.12); a picture layer stays hidden until its pixels
  are written, so the cluster never shows its empty buffer for a moment (0.6.3); and a scene the
  KOMBI removes during an upload lowers the upload rate for the rest of the run instead of
  stepping up again (0.6.4). See `docs/architecture/RENDERER.md`. Not tested in a vehicle with
  these versions.
- The car app requires the Store's deploy tool 0.8.19 (was 0.8.12): it repairs missing tiles on
  iDrive 7 (0.8.13), has the Store's safe mode (0.8.16), and on iDrive 7 MainApp 6.4.8 restarts
  only the app it installs (0.8.19, mgu-store #273).
- The MIT app kit's `kit/runtime/mgu.js` is refreshed from cauliflowermossgrape/idrive7-apps
  (b288063): a SETTINGS state is looked for only when no menu screen shows the settings itself. No
  change for idv7lol, which has a SETTINGS state.

### Added

- **All of the map in a map window**: the `map` component has a `fit`. `cover`, as before, fills
  the window with the middle of the map; the new `contain` shows all of the map as large as fits
  and keeps the window's fill around it, so a small window no longer cuts the map's sides (a
  720x480 window showed the middle 720 of 1088 columns). In the Studio it is **Map shown** in the
  inspector. Car app 0.2.23; an older app shows such a window as `cover`. The size of the map
  itself is the phone's (1088x480 on iDrive 7, set by waze-on-cluster) and a theme cannot ask for
  another: the documentation now says so (issue 13). Tested locally, the shader drawn on WebGL;
  **not tested in a vehicle**.
- **Giallo**, a new bundled theme: a yellow rev counter to 10 in the middle (8 to 10 in red), the
  speed and the gear on two dark panels over it, a map window and trip readings on the left, tyre
  pressures and temperatures around the factory gear display on the right, and a carbon band
  along the bottom. A second palette, Nero, turns the dial dark. 47 layers. Car app 0.2.22 has
  it. Drawn with the car's shaders on WebGL; **not tested in a vehicle**.
- **A map window in themes**: the new `map` component is a window where the car shows the map
  another app draws on the cluster (Waze, Android Auto or CarPlay maps through waze-on-cluster).
  The theme says where; the car app asks cluster-render for the map there (`host` into `panel`,
  cluster-render 0.8.2) and shows the middle of it in the window's proportions. The compiler cuts
  the rectangles under the window open, since the renderer draws the map under the theme's
  layers, and warns about anything else under it. The window keeps its fill until the renderer
  says the map is drawn in it, and with no map app, an older renderer or the new setting
  **Map in the theme** off. The Studio has the component in its library and draws sample streets.
  New bundled theme **Map View**. Packages with a map window ask for car app 0.2.21. Tested
  locally (the car's shaders drawn on WebGL, the messages against the protocol's own example);
  **not tested in a vehicle**.
- Car app 0.2.21: the map window, the client and the kit fix below. It now requires
  cluster-render 0.8.7 (0.6.9 before), which the Store installs with it.
- **The car app's own pages in Simplified Chinese**, by JackieZ123430
  ([#11](https://github.com/ALMSTRA/idv7lol/pull/11)): settings, page headings and messages
  translated, 61 more glyphs in the kit's Noto Sans SC atlas, and labels drawn through the kit's
  translator in a build made with `python kit/tools/build.py --language zh-CN idv7lol`. The
  English build draws as before. Tested locally (both builds stage, Node 8 checks pass); not
  tested in a vehicle.
- README: "Get it on your car in five steps" near the top, the MGU Store way.
- **Six more community templates from FDX100's KurdBimmer Themes** (0.35.0, MIT): Arc Digital,
  Cream, Dewdrop, Radar, Radar Red and Starlight, in `themes/community/kb-*`, redrawn with this
  format's own components and credited like the other seventeen; what differs from the originals
  is in `themes/community/README.md`. Like every theme they follow the driver's units. Tested
  locally (validator clean in km/h and in mph, drawn by the Studio's engine); not tested in a
  vehicle.
- Car app 0.2.19: the cluster-render client below, nothing else.
- Validator: a layer that reaches more than a panel's size outside the layout is an error
  (`layout.too-large`). The car app has always refused such a package from a USB stick; before,
  only the car said so. A gauge on a very large circle is the usual cause.
- **Units for every theme: mph, miles, °F and psi (car app 0.2.18).** Themes are drawn in km/h,
  km, °C and bar; the car app's new **Units** setting shows any of them in mph and miles, or in
  mph, miles, °F and psi, without a second copy of the theme. With **Auto**, the default, the
  layout follows the car's own board computer: its mph (KombiIF `statusBordcomputerAverage`,
  `statusUnitOfMeasurementSpeedBC`, the signal the kit's Live Data app reads) for speed and
  distance, and °F and psi too where it counts consumption in US miles per gallon; a car that
  shows km/h sees every theme exactly as before. What the car said is remembered, so the next
  start draws the layout in the right units at once. The app's own Data tab shows the speed in
  the same unit.
  How: `convertThemeUnits` (theme-schema `unit-systems.ts`) rewrites a theme for a choice of
  units: bindings, ranges, colour zones, redlines, markers and shift lights are converted; a
  gauge that draws its own numerals gets a round scale (0–260 km/h becomes 0–160 mph in tens)
  with no more numerals than its author fitted; a gauge without drawn numerals keeps its needle
  exactly where it was (a dial painted in a picture stays right); unit words in texts and labels
  follow (`km/h`, `km`, `°C`, `bar`, in the case they were written in), and a psi figure shows
  one decimal less than its bar one. A value its author set to another unit (a boost gauge in
  psi), a scaled value, and everything compared with the car's own value (conditions, animation
  triggers, an animated picture's speed) are left alone. The compiler puts the pieces that
  differ into the compiled theme (`units.speed`, `units.temperature`, `units.pressure`, about a
  sixth more JSON) and the car app only swaps them, so bundled themes, themes from a USB stick
  and themes from the site all follow, with no arithmetic of their own on the head unit. A
  package's unit pieces pass the same checks as its layers and are dropped whole if one does not
  fit. Themes installed before this stay as drawn until exported again; car apps before 0.2.18
  ignore the new field. Consumption stays in l/100 km. Studio: **Preview units** in the
  Simulator panel shows the theme being edited as a driver would see it, in the editor's
  preview and in the car-shader preview; the theme itself is not changed.
  Tested locally: all 41 themes converted to both systems validate with no new finding and run
  through a package and the car's engine in each; drawn by the Studio's engine. Not tested in a
  vehicle: the board computer's unit signal is read as the kit reads it but has not been seen
  from a car set to miles.
- **Five more community templates from eroobeeroo's Cluster Layouts**: GT3, Pulse, Sport, M Cluster
  and Classic Cluster (`themes/community/gt3`, `pulse`, `sport`, `m-cluster`, `classic-m-cluster`),
  converted from Cluster Layouts 0.27.2, the last version published under GPL-3.0-or-later; its
  later versions are PolyForm Noncommercial and were not used. Redrawn with this format's own
  components, no upstream code, shader, font or image, no logos or M stripe; differences in
  `themes/community/README.md`. Tested locally (validator clean, drawn by the Studio's engine); not
  tested in a vehicle.
- **Luxe**, a seventeenth community template from FDX100's KurdBimmer Themes 0.23.0 (MIT,
  `themes/community/kb-luxe`): gold-rimmed dials for speed and battery power with a charge sector.
  Tested locally; not tested in a vehicle.
- **Sixteen community templates converted from FDX100's KurdBimmer Themes**
  ([FDX100/KB](https://github.com/FDX100/KB), MIT): Apex, Alpina, Concept, Live Cockpit, Eco,
  Classic, Classic Map, Night Drive, M Digital, Blue Dials, ePower, Digital Rain, Neon City,
  Glass, E46 M3 and Hybrid, in `themes/community/kb-*`. Each is redrawn with this format's own
  components at 0.66 of its size, clear of the factory zones, and credits FDX100; no upstream
  shader, script, font or image is included, and wordmarks are left out. What differs from the
  originals is in `themes/community/README.md`. They show in the Studio's welcome window with the
  other community templates. Tested locally (validator clean, drawn by the Studio's engine); not
  tested in a vehicle, and upstream was not either.
- The car app's **Settings > QR log** shows its log as QR codes to photograph, so a problem can
  be reported without SSH; `python kit/tools/qrlog_decode.py <photos>` turns the photos back into
  the log (needs `pip install zxing-cpp pillow`). It comes with the app kit (idrive7-apps
  94b6e8f, 7e96aff). The codes hold the app's own log lines; look at them before sharing a
  photo. Tested locally; not tested in a vehicle.

- **A new view for the Studio**, beside the classic one. The work goes as steps along the top:
  Template, Design, Simulate, Validate, To the car, with a Continue button to the next one. Design
  has a bar of icons on the left (Pieces, Layers, Images, Palettes, Animate) that puts one thing
  in the left panel at a time, the Inspector on the right and the simulator under the canvas;
  Simulate gives the canvas the whole width; Validate lists the findings under it; To the car is a
  page of its own with the build. It holds the same panels as the classic window, which stays as
  it was. The desktop app asks which view you want the first time it runs and the web editor every
  time it opens; _… > View_ switches at any time. Tested locally in a browser.
- **The desktop Studio looks for a newer version when it starts** and asks whether to update: it
  downloads the signed installer from the project's GitHub releases, installs it and restarts.
  _… > Install updates without asking_ does it unasked when nothing unsaved is open, _… > Look for
  updates at startup_ turns the check off, and _… > Look for updates now_ runs it. The check reads
  one file from GitHub and sends nothing about you or your themes. Updating works from beta 7 on:
  earlier versions have no updater, so install this one by hand. Compiled on Windows; the update
  itself is not tested until a later release exists, and not on a Mac.
- The Windows installer also comes in Russian, Japanese and Simplified Chinese, the languages
  the Studio has besides English and Spanish.

- **A new screen for the car app.** Tabs instead of one page of text: **Themes** shows a sketch of
  the theme on show, with the one before and the one after, its palette and whether it is on the
  cluster; **Data** shows the car's speed, revs, gear, shift programme, fuel and temperatures;
  **Status**, **Signals**, **Renderer** and **About** are the pages the app had. The sketches are
  flat shapes the theme compiler makes from each theme (`preview` in a compiled theme, in USB
  packages too), because the Store's renderer takes no pictures on an app's page. The page is
  drawn again only when what it shows changes. _Settings > App screen > Classic_ brings the old
  text pages back as they were. Tested locally (the real kit on a PC, Node 8.16.2 and Node 24,
  software drawing); not tested in a vehicle.
- The car app's icon is the idv7lol logo (it was the kit's generic gauge), in the Store and in the
  car's app list.
- The car app's package carries its licences: the GPL in `LICENSE`, and the MIT licence of the app
  kit and the SIL Open Font License of Barlow in `NOTICE`; its `package.json` says
  GPL-3.0-or-later instead of UNLICENSED. The Studio's installers carry `LICENSE`,
  `THIRD_PARTY_NOTICES.md` and `LICENSES/`.
- **Needle on a photo.** A button in the canvas toolbar turns three clicks on a dial in a picture
  (its centre, its first mark and its last mark) into a needle-only circular gauge placed, sized
  and turned to match, bound to the signal and range you pick. Tested locally; not tested in a
  vehicle.
- **Your own icons and needles.** A custom telltale (and an alert's icon) draws a picture of your
  own, PNG or SVG, lit in its colours, now on the car too (a mask and a small shader; they were not
  drawn on the car before). A circular gauge's needle can be a picture of your own that turns with
  the value. The Inspector's Icon picture and Needle picture fields import one without placing it;
  Save as piece keeps the result for any theme. USB packages carry the pictures. Tested locally
  (compiler, car engine, USB package); not tested in a vehicle.
- **Alerts** with a priority: a new component, a warning box with a text, an icon, a fill and a
  border, that shows while its condition (Show only when) holds; when several hold only the
  highest priority shows, and it can blink. The car app draws it with the pieces it already has and
  picks the alert that wins as the values change. In the Studio a selected alert shows on the
  canvas whatever its condition; the Library has a low fuel and an engine hot alert. Tested locally
  (unit tests on the compiler and the car engine); not tested in a vehicle.
- **Text styles** with a name: save a text's look as a style from the Inspector's style picker
  and link other texts to it; changing a linked text changes the style and every text that uses
  it, while each keeps its own alignment. The Palettes panel lists the styles to rename or remove
  them (texts keep their look). Theme format: `textStyles` and `TextStyle.use`; the compiler and the
  editor resolve them, so the car app needs no change. Tested locally.
- **VDO Classic M** (contributed): a classic round-dial M cluster built from a photo, widened over
  the whole glass. It has live needles (speed, revs, fuel, coolant, consumption, oil temperature),
  the odometer and the trip since refuel, and a bottom bar: drive mode, gear, low beam, parking
  brake and DSC on the left; a boost readout and bar in the middle; battery, cruise with its set
  speed, and the clock on the right. The fuel pump lights when fuel is low, and the coolant symbol
  is blue while cold and red when hot. It frames the factory's own turn arrows. **Tested in
  vehicle** (F98 X4 M Competition).
- Signal `chassis.dsc.mode` (ON, OFF, DTC, MDM) from the DSC button's state (`FES.statusDSCSwitchHMI`).
- Boost from the engine unit when the car's sport display sends none, read over the read-only link as
  Cluster Layouts and M Vitals read it (charge pressure less ambient). Tested locally.
- A Time zone setting with daylight saving (Australian, New Zealand, European and US rules; `tz.js`).
  It defaults to the fixed offset, so existing installs keep their clock.
- `vehicle.trip.distance` is the distance since the last refuel (the tank 5 l up while standing),
  kept across restarts (`trip.json`). Not yet confirmed on a car.
- **Lily Pad**, a night pond: an original pixel-art tree frog hops on its lily pad in the middle
  of a segmented rev ring, faster the faster the car goes; fireflies are the shift lights, the
  speed is a needle on a lily pad (in a group, with a swirl turning round it), fuel, oil and water
  stand as reeds, ripples breathe under the frog, the gear flashes on each change, the frog croaks
  near the redline and says ribbit at a stop. Pond, Firefly night, Toxic (Sport) and Lotus (Eco
  Pro) palettes. Tested locally (car preview); not tested in a vehicle.
- **Neon Drive**, cyberpunk: huge neon speed in holo rings turning both ways, a segmented rev bar
  with a sync strip that flashes at the limit, the gear in a diamond, a system readout, a fuel cell
  and range; the speed glitches past 130, OVERDRIVE flashes near the redline and STANDBY breathes
  at a stop. Neon, Blood (Sport) and Acid (Eco Pro) palettes. Tested locally; not tested in a
  vehicle.
- **Heritage 89**, inspired by late-80s and 90s BMW clusters (no logos): a speedometer and a
  tachometer with chrome bezels and orange-red needles, fuel and temperature dials inside them,
  check lamps, a gear window, a green-yellow-red row of lamps for the oil warming up and an amber
  on-board computer. Amber night, Daylight and Red night palettes. Tested locally; not tested in a
  vehicle.
- The newest themes open the Studio's template list: VDO Classic M, Lily Pad, Supercar Track, Neon
  Drive, Heritage 89, Volt Runner. VDO Classic M carries its pictures in its file (1.2 MB), so it
  loads when the list opens instead of with the Studio, which starts as fast as before.

- **Volt Runner**, a new bright yellow theme built around an animation: a running lightning bolt
  (original pixel art) in the middle that runs faster the faster the car goes, the speed big on
  the left, the gear on the right, engine speed as the road under the runner, and fuel, oil and
  water along the bottom. Volt, Dusk and Sport palettes. Swap the runner for your own GIF in the
  Studio. Tested locally (Studio and car preview); not tested in a vehicle.
- Animated pictures can follow a signal: `speedFrom` on an image plays it faster as the signal
  rises (for example `vehicle.speed`), in the Studio and on the car, where the app restarts the
  renderer's animation at the new speed only when it changes by a step. In the Inspector under
  **Faster with**. Tested locally; not tested in a vehicle.

- The car app reads the fuel level, the fuel range and the odometer, and the reserve warning
  (`fuel.level`, `fuel.volume`, `vehicle.range`, `vehicle.odometer`, `fuel.low`), from the
  cluster's `KombiIF.statusRangeTankStatus`, the signal other iDrive 7 apps read. The cluster gives
  litres, so the percentage comes from the engine unit's OBD-II PID 2F while it answers, read over
  the kit's read-only diagnostic link (one request every 10 s, every 5 min once it hasn't answered
  3 times). Otherwise it is litres over the tank size: the new setting _Fuel tank size_, else the
  size worked out from the litres and the engine unit's percentage, else the largest level that
  held, never less than 65 l so a half tank doesn't read full. What it learns is kept in the app's
  data folder (`fuel.json`), and the app's page says where the level comes from. Both interfaces
  are optional: a car without them installs as before, with dashes. Tested locally (unit tests,
  and `vehicle.js` run against a fake car); the cluster's values were read on a G05 X5 xDrive45e
  with a full 69 l tank (68 l). **Tested in vehicle** with car app 0.2.11 on an F98 X4 M
  Competition: the level from the engine unit (30 %, 18 l) and the range (156 km).

- Animations go to the car as ETC2 textures (`etc2rgba`, cluster-render 0.5.9): a quarter of
  the bytes of RGBA8, sent once and charged once against the renderer's pixel memory instead of
  twice, so an animation costs an eighth of the memory it did. Volt Runner's runner atlas goes from
  4.6 MB to 1.2 MB. The theme compiler encodes the atlas (`packages/theme-compiler/src/etc2.ts`,
  frames in whole 4×4 blocks, up to 2048×1024), the car app sends it as an `etc2rgba` asset and,
  if a renderer refuses the texture, decodes it and sends it again as RGBA8. USB packages carry
  the atlas as `images/<id>.etc2`; the Studio's car preview decodes it to show what the car draws.
  An older car app refuses a USB package with an ETC2 animation (it reads it as a bad file name).
  Tested locally (unit tests; the encoder's blocks decode byte for byte the same with
  cluster-render's reference decoder; the car preview); not tested in a vehicle.

### Fixed

- Car app 0.2.20: a theme from a USB stick that passed every check but could not be saved was
  "Refused" with the system's raw error (`... mkdir ...`,
  [#10](https://github.com/ALMSTRA/idv7lol/issues/10)). The text now says what happened and what
  to do (data folder gone after an update, cannot write, no space, read-only: restart the head
  unit and plug the stick in again), the raw error goes to the log, and the Status tab says
  "Themes cannot be saved" while it lasts. The app no longer tries to make folders above its own
  data folder when that one is gone. Also ships the Simplified Chinese pages above. Tested
  locally; the cause in the reporter's car is not confirmed.
- ePower (community template): its charge sector lit while the battery was being drawn from; it
  now fills only while charging (negative battery power).
- Build & Deploy listed cluster-render 0.5.9 and mgu-deploy 0.7.11 as what the car needs; the
  car app asks for 0.6.4 and 0.8.19.
- Studio (desktop): the question before discarding unsaved changes is waited for. `window.confirm`
  returns a promise inside the desktop app, so a new template, a recent file or an opened file
  replaced the work whatever the answer, and deleting a picture in use or leaving the image editor
  went ahead too. Closing the window with unsaved changes now asks as well. Tested locally (unit
  tests); not tried in the desktop app yet.
- Studio: a file it saves can be opened again. A number typed outside its range (an alert's
  priority above 9) is brought back into it, names stop at the length the format allows, and a
  theme that would not open is not written: the Studio says what is wrong instead.
- An alert with an icon that is as tall as it is wide, or taller, no longer breaks validation and
  the build: it keeps its box and its icon, with a warning that there is no room for the text.
- Car app: with a USB stick in when the app starts, a new or a refused theme left the app's page
  blank and its buttons dead until a restart (the page was drawn before it was ready). The stick
  is read last, and a failure there is logged.
- Car app: a theme package is inflated a piece at a time and stopped at the limit. A file of a
  megabyte or two made to inflate to gigabytes was read whole before it was refused, with the
  cluster frozen meanwhile; a file over the size limit is no longer read at all. Tested on Node
  8.16.2: 300 kB of such a file are refused in a third of a second.
- Car app: a needle whose signal uses the "last value" fallback moves again when the signal comes
  back. Without a value its angle became not-a-number, and stayed so until the layout was rebuilt.
- Car app: the page no longer says the layout is showing when cluster-render is not connected. One
  state everywhere: Off, Waiting for the car, Waiting for car data, Renderer not connected, Layout
  failed, On the cluster.
- Car app: theme names and messages with accented letters are written without the accent on the
  page (the kit's fonts have none; they came out as "?").
- The Node 8 check compiles every file of the car app, `main.js`, `vehicle.js` and `tz.js` too, so
  syntax newer than ES2017 can't reach a car, and draws every bundled theme's sketch.
- The car app's diagnostic link (TASU) never reached the car: app.json named its method and broadcast
  as plain strings, which `kit/tools/build.py` checked letter by letter against the unit's catalog, so
  the whole interface was dropped on install and every engine-unit read failed silently. They are
  lists now, the build accepts either form, a test guards it, and a link that fails to start is
  logged. **Tested in vehicle** (F98 X4 M Competition) for the signals below; the diagnostic link fix is
  tested locally.
- Signals on an F98 X4 M Competition (**tested in vehicle**): drive mode from M Drive's engine mode
  (`MDrive.controlDisplayMSystems`: Efficient, Sport, Sport+); the electric parking brake
  (`Vehicle2.statusStandstillFunctions`; the mechanical handbrake switch only without one); low beam
  from the dipped beam lamp (`Light.LampExterior2`), so it goes out with the lights; cruise from the
  older display data on cars that don't fill `DisplayDataServer2`.
- The Studio's car preview drew a layer with uniforms left over from the last layer of the same
  shader: WebGL keeps them per program, while on the car each layer has its own and an unset one
  reads 0. A shape drawn after a background cut at the bottom strip came out stretched. Each layer
  now resets what it doesn't set.
- The car app requires the Store's deploy tool 0.8.12, which removes an app's code cache on
  install so an update runs the new code (mgu-store #261, the Store pins it the same way). The app
  folder has its `icon.png`, so the Branch channel shows the icon before install and after removal
  (mgu-store #241); it is the icon the kit made, unchanged. The install and troubleshooting guides
  cover the Store's safe mode, the tile repair, removing `cluster-render`, I-Step updates, USB
  sticks and the knob.
- The shader lint counts uniform vectors as GLSL ES does and refuses more than 48, and refuses a
  loop left with `break`. A shader of about 70 vectors restarted a G21's KOMBI (the MIT kit's
  Redline), and another cluster project suspected an early exit from a loop around texture reads of
  the same. None of idv7lol's shaders does either; the most is the shift lights' 39, drawn on a car.
- Under a layout cut at the bottom strip, a black band (to y 662, to 658 over the strip's drive
  mode and gear at x 1196–1424) hides the factory dials' lower edges and the separator line, which
  showed there in photos of a car (another cluster project, a G05). One layer with a small shader
  of its own, made only when the layout leaves room for it.
- The start-up sweep's animations are stopped once it is over and the gauges' values sent again. A
  finished animation holds its last key and plays again whenever cluster-render publishes the scene
  again (its PROTOCOL.md), which 0.5.5 and later do more often; a steady gauge (fuel, a temperature)
  could have dropped back to zero with nothing sent to correct it.
- The layout keeps off the cluster while the car is off or switching on and off: none with the
  car parked, in standby or with the ignition off (vehicle state 5 or lower), it goes when drive
  readiness ends (12), and none new goes up while drive readiness starts (8) or the car sends a
  state it can't name. A panel mapped while the KOMBI switches on or off counts against
  cluster-render's mapping guard, which turns the target off for good after two strikes (the kit's
  Redline holds its layer back the same way, issue #141 there). Cars that send no state work as
  before.
- The layout goes up only once it has been wanted for 1.2 s without a break, so services coming up
  one by one at start don't put it up and down (seen by another cluster project on cars). Taking it
  down stays immediate.
- Picking the theme or the bottom strip setting it already has no longer rebuilds the layout (the
  kit tells every setting it is given, and a rebuild flashes the cluster).
- Each change of the renderer target (shown, waiting, a speech dialog, the guard) goes to the log.
- The engine unit's fuel percentage came back only after the app restarted once the unit had
  missed five times in a row: the kit's read-only link skips such a unit until it is woken, and the
  5-minute retries never woke it. Each retry and the car coming on now wake it. A vehicle state the
  car can't name (15, no value) no longer keeps the last one: activity decides, so a car switching
  off isn't asked. `fuel.json` is written whole (a temp file renamed over it).
- Boost from the car's sport display (`FES.displayBoostPressure`) is read in hundredths of a bar.
  It was read in tenths, ten times the real figure: another cluster project fixed the same after a
  user's photos against the engine unit, and the MIT kit's own apps read it so. 255 is no value.
- The drive mode is read by BMW's name or wire number (`actualValueModeDrivingExperience`, as the
  kit's apps read it): Sport+ (`SPORT_EXPERT`, 2) was shown as Sport, numbers weren't read, and a
  plug-in hybrid's modes now map to the catalog (Sport+ and Boost to Sport, Hybrid and Electric to
  Comfort, which has no hybrid mode). 0 and 61–63 carry no mode.
- Speeds over 400 km/h, which a car sends while it wakes, are no value (as the kit's eDrive app
  reads them); they pegged the speed needle and counted as driving.
- Animations didn't show on the car in 0.2.5: the car app's copy of the renderer client predated
  cluster-render 0.5.9's ETC2 support, so it sized an `etc2rgba` atlas at four bytes a pixel and
  didn't send it (Volt Runner's runner stayed blank, a 2048×1024 atlas was refused). The client is
  copied again from cluster-render, a test now runs the real client with ETC2 atlases, and the car
  app logs when the client doesn't take an atlas. Tested locally; not tested in a vehicle.
- Needles turn the way their scale runs on the car and in the Studio's car preview. The needle
  shader built its rotation the wrong way round, so a needle sent to angle _a_ was drawn at _−a_:
  mirrored top to bottom against its ticks, its band and the editor's own drawing. A dial at zero
  pointed to the upper left instead of the lower left; in Performance the boost needle sat as far
  below the horizontal as the end of the arc was above it. `apps/idv7lol/shaders.js` and the two
  bundled themes with needles (Classic, Performance) are regenerated. Tested locally (a unit test
  on the shader's matrix, and the car preview); not tested in a vehicle.
- In the editor, the `turn-left` and `turn-right` telltales point the way they are named. They
  were swapped there; the car's shader already drew them right. Tested locally.
- Black boxes over the layout that stayed until the head unit restarted, seen on a G82 M4
  (issue #7). Some KOMBIs, M cars among them, leave them over a full-screen layout that covers the
  cluster's own bottom strip; cluster projects tested on cars found that a layout ending at y 646
  leaves none. The car app now cuts every layer at y 646 by default, keeping its drawing as it was
  (a new `u_keep` uniform in the shaders; image layers send only the rows above), so the car's own
  strip shows below the layout. The new setting **Bottom strip** (_The car's own_ / _Covered by the
  layout_) brings the old behaviour back. The Studio's car preview cuts the same way, the validator
  warns about readings below y 646, and the texts of Supercar Track and Track that reached below
  it sit a few pixels higher. Tested locally (unit tests and the car preview); not tested in a
  vehicle.
- The car app asks the engine unit for the fuel percentage only while the car is switched on
  (BMW's vehicle state `VehicleCondition`: ignition on, ready to drive, driving or switching off),
  or, before the car has told its state, within 3 minutes of moving or running. It asked every 10 s
  whenever the car's signals were there, parked too. Another iDrive 7 project found that
  diagnostic requests to a locked car go through its gateway, keep its networks awake, and leave
  faults ("no sleep in parking state", a battery management warning). The interface is optional
  like the others. Tested locally (unit tests, and `vehicle.js` run against a fake car: no request
  while parked, requests once on); not tested in a vehicle.
- The image memory check counts pictures and glyph atlases twice, as cluster-render charges image
  layers and uncompressed assets against its 16 MiB of pixel memory (its `PROTOCOL.md`, "Choosing a
  pixel format"). A theme that passed while needing more than the renderer has is now refused, and
  the warning starts earlier. No bundled theme is affected. Tested locally.
- The MIT app kit's runtime (`kit/runtime`) is refreshed from cauliflowermossgrape/idrive7-apps.
  Settings and other small files are written whole (a temp file renamed over the old one), so a power
  cut while saving no longer leaves a half-written `settings.json`. An app that comes to the front
  without the iDrive controller (the Store's renderer held it while the app restarted after an
  update) connects to the renderer again, up to three times, so the controller reaches it. The
  app page's drawn frames go to RAM instead of the head unit's flash, with a fallback to the old
  folder. The vehicle state the kit reads is logged once per new value. The CI's Node 8 check now
  compiles every kit runtime file. Tested locally (Node 8.16.2); not tested in a vehicle.

## [0.2.0-beta.3] - 2026-11-12

Third pre-release: idv7lol Studio in three more languages, and the car app on the Store's Releases
channel.

### Added

- The car app installs from the MGU Store's **Releases** channel too, the one the Store offers
  first once the repository has releases. A `catalog` release lists a ready package of the app,
  built by `tools/build/build-store-catalog.py` without BMW's SDK (the head unit makes that module
  from one of its own apps). Its layout matches packages that install from the Store on the test
  car; this one hasn't been tried on a car yet. Before, a source added on Releases showed "no
  catalog release".
- The Studio speaks Russian, Japanese and Simplified Chinese, next to English and Spanish
  (… > Language). It starts in the system's language when it has it, otherwise in English.

## [0.2.0-beta.2] - 2026-11-11

Second pre-release: idv7lol Studio 0.2.0 for Windows and, new, for macOS, plus the car app from
`main`. The car app has run on one car (install, two themes drawn, turning off restores the
factory cluster); everything marked below as not tried on a car still needs a test there.

### Added

- idv7lol Studio for macOS: CI builds one universal `.dmg` (Apple silicon and Intel, macOS 10.15
  or newer), signed ad hoc, and checks its architectures, signature and the `.idv7theme`
  association. Double-clicking a theme in Finder opens it. Compiled, not tested on a Mac; how to
  open it the first time is in `docs/user/INSTALL_MAC.md`.
- Studio: **Theme details** in the Inspector when nothing is selected (name, id, author, version,
  licence, description), with undo. Tested locally in the browser.
- Studio: **File > Share with the community** checks the theme (no errors, an author, an id that
  isn't a template's), saves it with a picture and opens the new theme form on GitHub. Nothing is
  uploaded by the Studio. Tested locally in the browser; the desktop folder dialog is not tried yet.
- A "Share a theme" issue form and a "Sharing a layout (no car needed)" section in CONTRIBUTING.
- Studio library: 23 more entries. **Blocks** add several arranged components at once (speed and
  gear, turn signal pair, temperature columns, data row, modes); new gauges (sweep and half-moon
  tachometers, lateral G meter, oil column, oil pressure, torque ring), readouts (driving mode,
  outside temperature, odometer, torque), a big gear, a 15-LED shift bar and six telltales. Every
  entry is tested to validate and compile for the car.
- Two new themes, also bundled in the car app: **Night Minimal** (a thin rev arc over a big speed,
  quiet side readouts; Night, Amber and Sport palettes, 17 layers) and **Rally Dash** (a 15-LED
  shift strip and rev bar across the top, a huge gear, six data cards; Rally, Stage and Ice
  palettes, 34 layers). Both validate clean and pass the car path test; not tried on a car.
- Display profile: zones other cluster projects report from their cars, shown in the Studio as
  hints only (no findings): the bottom strip below y 646 where the cluster draws black boxes,
  two boxes on M cars, and the driver camera notch. Not measured by idv7lol yet.
- Validator: warns when the numerals of an arc gauge run into each other, such as a 0–260 km/h
  dial labelled at every tick (reported for another cluster app, idrive7-cluster-info #5).

### Fixed

- Driving mode texts read SPORT+ and ECO PRO instead of `SPORT_PLUS` and `ECO_PRO`, in the
  Studio and on the car (the same rule in both engines, checked by a test).
- Car app: switching themes no longer leaves the panel empty for a moment. The old layout's
  bottom layer stays until the new one is up, so the factory gauges don't flash in between
  (reported for another cluster app, idrive7-cluster-info #9). Tested locally with the car's
  engine; not tried on a car.

### Changed

- Car app: requires cluster-render 0.5.2 or newer. From 0.5.1 the panel has its own scene id and
  can show together with a HUD app; 0.5.2 fixes a crash after a renderer-side animation is
  stopped (idrive-apps #132), which the car app does. The renderer client is refreshed from
  upstream (0.5.5; it only adds the `yield` field, which idv7lol doesn't use). Checked locally: the client loads and
  parses as ES2017, and every theme still passes the car path test. Not tried on a car with
  0.5.x yet.
- Car app build: the kit's `build.py` is refreshed from upstream (MIT). On the head unit it now
  leaves out SOME/IP fields, accesses and instances the unit's firmware lacks and logs them,
  instead of BMW's installer refusing the whole app (idrive7-apps #145). Checked locally against
  a made-up interface catalog; not tried on a car.
- `mgu-repo.json` names `build.shared` (`kit`, `oap-sdk`), so on the Branch channel a Studio or
  docs commit is no longer offered to cars as an idv7lol update (mgu-store #205).
- CI builds every theme and every USB package with the car app's modules on Node 8.9.4 and
  8.16.2, the versions head units run.
- Docs: a warning before installing the MGU Store that the SSH unlock flash erases the head
  unit's coding (what is lost, recoding, Digital Key, flash only once), and install problems
  reported upstream in the troubleshooting guide.
- Renderer and compatibility docs follow cluster-render 0.5.x: the panel's scene id, panel and
  HUD together, `yield`, the new limits, and the iDrive 8 targets.
- First vehicle test: on a 2021 X4 M Competition (iDrive 7) the car app installed from the MGU
  Store, drew the Performance and Supercar Track themes, and turning it off restored the factory
  cluster. Status, compatibility and deployment docs now say so, and list what is still
  unconfirmed on a car.
- Docs: install from the Store with the Branch channel (`main`). The Tags channel skips
  pre-release tags such as `v0.2.0-beta.1`.

## [0.2.0-beta.1] - 2026-11-10

First pre-release: idv7lol Studio 0.2.0 for Windows and the car app 0.2.0. Experimental and
**not tested in a vehicle**.

### Added

- Car preview in the Studio: a canvas toggle runs the car app's own engine against a WebGL stand-in
  for cluster-render, so a theme can be seen drawn by the car's shaders before it goes to the car.
  Tested locally; the car's RAMSES renderer can still differ.
- Supercar Track theme: a wide segmented rev arc, a huge gear in the middle, oil, water and fuel
  columns and speed bottom right, with Track and Corsa palettes. Validates clean, 43 of 64 layers.
- My pieces: save components, pictures included, and reuse them in any theme.
- Resize several selected components at once; group and ungroup inside groups, with Escape stepping
  out to the group; edit text right on the canvas (double-click, Enter or F2).
- A test that runs every theme in the repository through the car path: compile, USB package, the
  car app's checks and the car's engine.

- Themes from a USB stick: the Studio's **Save for the car (USB)** writes a `.idv7pkg` package to
  `idv7lol/themes/` on a stick, and the car app (0.2.0) finds, checks and installs it by itself,
  with **Remove USB theme** to delete it. Packages carry no shaders. Tested locally; not tested in a
  vehicle.

- Images in the Studio: import from the computer by button, drag and drop or paste; assets embedded
  in the theme; full-window non-destructive editor with adjustments, looks, crop, rotate and flip,
  background removal, erase/restore brush, effects, compare, undo and a live view on the cluster.
- Compiler bakes each image's edits at its layer size and validates renderer pixel memory.
- MGU app draws image layers (tested locally against a fake renderer; not tested in a vehicle).
- Animated pictures: GIF, animated WebP, APNG and short videos (up to 12 s, 15 fps, 120 frames, no
  sound) import as a sprite sheet, play in the editor and compile to one atlas that the renderer
  loops by itself, with nothing sent per frame. Tested locally; not tested in a vehicle.
- Optional free templates in the Studio's welcome window: conversions of the seven Cluster Layouts by
  eroobeeroo (GPL-3.0-or-later), with credits and differences in `themes/community/README.md`.
- Monorepo foundation: npm workspaces, TypeScript project references, Vitest, ESLint, Prettier,
  GPL-3.0-or-later licence, contribution and security policies, issue and PR templates, CI.
- `@idv7lol/vehicle-signals`: signal catalog (60+ signals with units, ranges, availability),
  unit conversion, vehicle profiles (combustion, turbo, M, PHEV, BEV) and a timestamped signal
  bus. Tested locally.
- `@idv7lol/theme-schema`: versioned theme document format (schemaVersion 1) with 15 component
  types, bindings, conditions, keyframe animations, palettes per driving mode, display profile
  of the iDrive 7 cluster with its reserved zones. Tested locally.
- `@idv7lol/theme-engine`: Canvas2D renderer for every component type, binding evaluation
  with smoothing and staleness, animation player with triggers, hit testing, reserved-zone
  overlap detection, layer-cost estimation against the cluster-render limits. Tested locally.
- `@idv7lol/simulator`: virtual vehicle model, scenarios (idle, cold start, city, highway,
  track, redline, manual shifts, drive modes, signal loss, communication failure), overrides,
  faults, latency, recording and replay. Tested locally.
- `@idv7lol/theme-compiler`: validation with readable findings, compiler from components
  to GLSL layers (10 shaders), exact renderer layer budget, SDF atlas baking from TrueType/WOFF,
  PNG codec, bundle writer and CLI. Tested locally.
- Themes: IDV7LOL Performance, Modern, Classic and a minimal example; all validate clean.
- idv7lol Studio (Tauri 2 + React): canvas editor, library, inspector, layers, palettes,
  simulator, validation, animation clips, Build & Deploy, console, welcome templates, undo/redo,
  Spanish/English, dark/light, file dialogs, PNG export. Windows NSIS installer compiled
  (unsigned).
- idv7lol MGU app (Node 8): cluster-render engine with 60 Hz easing and fail-safe, signal
  providers via the MIT kit, menu with status/diagnostics pages, compiled themes embedded,
  `mgu-repo.json` for the MGU Store. Engine tested locally against a fake renderer client;
  **not tested in a vehicle**.
- Documentation: quick start, Studio user guide (EN) and guía de usuario (ES), theme
  development, component API, generated signals reference, build, deployment, compatibility,
  troubleshooting.

### Changed

- Studio interface: the supplied idv7lol logo and its colours, one icon set instead of text symbols,
  a File menu and a shorter toolbar, resizable panels that remember their size, and drawers in small
  windows. Tested locally in a browser.

### Fixed

- A theme could relax the display's reserved zones by redeclaring one with the same id.
- Save for the car and Export bundle could use a compile older than the latest edits.
- USB packages: a shader named like an Object property (`constructor`) passed the check, and
  malformed animations were not refused. A new copy of the theme on show is now reloaded.
- The car app retried a theme that failed to build on every tick, resending its layers.
- Importing a long or large video could take gigabytes before the frames were scaled down.
- On the car, segmented arcs drew as solid bands and the first and last arc numerals were cut;
  animated pictures could bleed between frames on wide sheets.
- Hidden groups still showed on the car; group opacity and conditions now reach their components.
- The Inspector showed raw keys such as `components.gauge.arc` instead of the component's name.
- Shortcuts acted on the theme behind the welcome window; Escape now closes it.
- Two quick image imports could take the same name, and the second replaced the first.
- Animation speed in the editor now matches the car; flush edges no longer count as covering a
  reserved zone; wide rev arcs are judged by the area they paint; an animation needs one duration
  per frame.
- Simulator: manual control kept a fault scenario's dropped signals, and the signal health read
  100 % during communication loss.
- Bring to front and Send to back swapped several selected components and ignored grouped ones;
  Build & Deploy forgot the compile when switching tabs; renaming a saved piece inserted it twice;
  menus now work from the keyboard; panel splitters had a dead zone; the Inspector fields, the
  simulator and the Build tab are now in Spanish; rulers follow light mode.

- The validator skipped the factory zones when a theme did not list them in its own layout.
- Studio desktop build: HTML5 drag and drop was disabled by Tauri's `dragDropEnabled`.
- Compiled `theme.json` was written before image sizes were settled.
