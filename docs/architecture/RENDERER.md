# Renderer: how idv7lol draws on the instrument cluster

This document condenses what idv7lol relies on from the reference implementations
(`native/cluster-render` in `robertnisipeanu/idrive-apps`, and `apps/cluster_layouts` in
`eroobeeroo/idrive7-cluster-info`). Nothing here is invented; where
idv7lol has not verified a fact on a car it says so. Keep it current when the renderer changes.

## The pipeline

```
theme.json ──compiler──▶ pieces (GLSL ES 1.00 + uniforms) ──runtime (Node 8)──▶ cluster-render ──RAMSES──▶ KOMBI
                                                                 ▲
                                        SOME/IP vehicle signals ─┘
```

- cluster-render is a C++ service on the head unit (RAMSES participant, Dcsm2 slots on
  iDrive 7). It builds RAMSES scenes from what clients send and publishes them; the cluster's
  own renderer draws them. It is installed as a root tool by the MGU Store.
- Clients (apps) talk to it over the Unix socket `/dev/shm/cluster-render/render.sock`
  (group `tm_oap_app`, which every OAP app has).
- Framing: `u32 LE length | u8 type | body`; type `J` = JSON, `F` = frame (pixels), `M` =
  mesh. Max frame 5,529,664 bytes.
- Handshake: the client sends `{"op":"hello","app":"<id>","proto":1}` and gets back
  `{"ev":"hello","proto":1,"backend":"id7"|"id8","targets":"map:1088x480,panel:1920x720,hud:800x480","repeat":1}`.
  idv7lol reads `targets` instead of hard-coding sizes (other apps can change a target's size in
  the service's config). iDrive 8 has no `panel`; its hello lists
  `map:874x749,hud:353x203,guide:702x213,widget:2240x896,popup:2240x896` (`PROTOCOL.md`).

## Targets (iDrive 7)

| Target  | Slot / scene       | Size                  | Where                                                                                     |
| ------- | ------------------ | --------------------- | ----------------------------------------------------------------------------------------- |
| `panel` | 0x203 / 0x010004f8 | 1920×720              | the whole cluster, _above_ the stock gauges and _below_ the factory telltales and pop-ups |
| `map`   | 0x100 / 0x010004f0 | 1088×480 at (416,120) | the stock map window under the gauges                                                     |
| `hud`   | 0x323 / 0x01000400 | 800×480               | head-up display                                                                           |

idv7lol targets `panel`. Since cluster-render 0.5.1 the panel has its own scene id,
0x010004f8, so the panel and the HUD can show at the same time (upstream: "reported on one
car"). If the cluster refuses that id, the panel falls back to 0x01000400, the HUD's, and then
the two can't show together, as before 0.5.1 (`cluster-render.conf`, `panel_scene_id` /
`panel_fallback_scene_id`). Since 0.5.12 that lasts until the service restarts. Before it, a
mapping guard counted a strike when the display service went away within 10 s of a mapping and
kept the fallback (or turned the target off) for good after two, until `cluster-render
guard-reset`; 0.5.12 removed the guard, its file and `guard-reset`, and a drop is one log line
(idrive-apps #128, #54; commit 0534f04).

idv7lol requires cluster-render **0.8.7** or newer since car app 0.2.21 (0.6.9 before): its
client is the one of that release (idrive-apps 7dd5e04, copied verbatim), and the map window
below needs 0.8.2. What the releases up to 0.6.9 fixed, which is why that was the floor:

- before 0.5.2, stopping a renderer-side animation left RAMSES 19's animation system broken, and
  the next request for the target crashed the service (idrive-apps #132). The car app starts and
  stops animations.
- 0.5.5 and 0.5.6 ask again for a scene the cluster accepted and then never mapped: a cluster
  that is still starting, or a lock that unmapped a parked scene, left the panel blank until the
  next request (idrive-apps #147, #151).
- 0.5.9: a layer sampling a texture the renderer refused is in error and no longer wants its
  target, as every other layer in error (idrive-apps #159). The panel stays while other layers
  want it; if the glyph atlas, which every text samples, were refused, the layout would keep only
  its shapes. The car app sends an animation's refused ETC2 atlas again as `rgba8`.
- 0.6.3: an image layer stays hidden in each new scene until its first whole write has gone, so
  no flush shows its buffer before it holds the picture (commit 93d31ef, documented in d7450ea).
  The car app makes its picture layers first and writes their pixels after.
- 0.6.4: a shown scene the KOMBI removes while the upload cap is above 4000 KB/s bars that cap
  level until the service restarts, and a fetch the KOMBI fails within 1 s after such a removal
  is asked again (up to four times) (commit 44934a6, mgu-store #292). Pictures and animations may
  upload more slowly for the rest of that run; the car app logs the `budget` event.
- 0.6.5: that lower level is remembered across drives (`/var/opt/cluster-render/state/upload-ceiling`),
  so a later drive starts there instead of losing the scene again on the way up; after three
  clean drives the service tries one step higher (commit b163331, mgu-store #292). The `budget`
  event has no field for the remembered level, so the car app shows only what the event carries.
- 0.6.6: a slot the cluster locks during a warning or with a door open no longer drops the scene:
  it stays fetched and is mapped again, without a new fetch, at the first report of the slot
  unlocked; a lock longer than 3 min releases it and the scene is asked for whole (commit 996bb41).
  Nothing changes in the client. Not tested in a vehicle with idv7lol.
- 0.6.7: a video layer's optional `always_packed` (commit fe9dc44), which idv7lol does not use.
- 0.6.9: a fetch the KOMBI accepts and never completes is given up at 5 s; from the second in a
  row the scene is unpublished and published fresh at the next request, and every third in a row
  the display framework reconnects, at most once a minute. At start-up the first request waits
  until the stock HMI's content is mapped, or 10 s, so it does not race the KOMBI's own first
  fetches (commit d431c87). Nothing changes in the client. Not tested in a vehicle with idv7lol.
- After 0.6.9, not in a release yet: a `host` message may ask for an edge on the hosted picture
  (`edge_top`, `edge_bottom`, `edge_fade`, `edge_dim`, `edge_blur`) from a service whose hello
  has `host_edge` 1 (commit 243da9b). idv7lol sends no edge.
- 0.7.0 `preload`, 0.8.0 `others_fps` (bandwidth for a layer), 0.8.1 render state, mipmaps and
  samplers, 0.8.3 canvases, 0.8.5 eased animations, part hierarchies, instances, cube maps,
  shared values and a text helper, 0.8.6 instances on by default on iDrive 7: all in the client,
  none used by idv7lol yet.
- 0.8.2: **hosting from layers**. A client that draws a target with layers only hosts another
  target there: `host` with `into` (PROTOCOL.md "Hosting from layers"), to a service whose hello
  has `host_layers` 1. idv7lol uses it for a theme's map window: `host` into `panel` of target
  `map` at the window's rect, with the middle part of the map in the window's proportions
  (`src_x`, `src_y`, `src_w`, `src_h`, from the `map:WxH` of the hello's `targets`), and `unhost`
  before the layout's layers go. The service draws the producer's picture just under the
  client's lowest layer over the rect, so the compiler cuts the rectangles under the window open
  (`flat-hole` shader). The `hosting` event says whether the host is `live` or `waiting` and why;
  the window's own layer keeps its fill until it is live (`u_on`). A producer that follows hosts
  is needed for anything to show (waze-on-cluster). Not tested in a vehicle.
- 0.8.4: the cluster map no longer disappears about 2 s after it shows when a cluster theme is
  installed and the car's logging has RAMSES's messages off. 0.8.7: a finished session's
  animations are freed on iDrive 7.
- 0.8.8 to 0.8.12 (the client idv7lol carries is 0.8.12's; none of this is required, and only
  text layers are used, behind a setting, see "Text layers" below):
  video frames through shared memory; 0.8.9 a map the cluster stops drawing while DLT is off is
  asked for again within about 2 s, and a scene file's animation sequences can be played
  (`--play`, `--skip`); 0.8.10 `over_order`; 0.8.11 **text layers**: a font sent once, then only
  strings, up to 256 glyphs a line, the hello's `text` 1 says the service takes them; 0.8.12
  `--skip` on iDrive 7.
- 0.8.13 and 0.8.14 (the client idv7lol carries is 0.8.14's since car app 0.2.26; not used or
  required): the service runs in the head unit's slice for standard services; a host from layers
  sent with `hide` and `shown` 0 hides the hosted picture while its target is on screen, the
  hello's `host_hide` 1 says the service takes it; a video layer's `fresh_ms`.
- 0.8.15 to 0.8.19 (the client idv7lol carries is 0.8.19's since car app 0.2.32; not used or
  required): uploads paced from the start, DCSM heartbeats on iDrive 7, and **cut-outs**
  (PROTOCOL.md "Cut-outs"): `cutout(target, rect, id)` opens a window through every layer of a
  target, at most 8 a target, so what the display draws below shows there; the hello's `cutout`
  1 says the service takes them. Car app 0.2.35 opens one over BMW's Check Control pop-up
  (`check_control.js`, rect 740, 570, 580, 150 from james10424/idrive7-custom) while the
  cluster's message list (KombiIF `statusMenuCCMessage`) holds a new message. Not tested in a
  vehicle.
- 0.8.20 to 0.9.7 (the client idv7lol carried in car app 0.2.36; not required).
  0.9.0 changes two things a layout feels on iDrive 7:
  - **shader pacing**: the cluster gets new app shaders in bursts of up to 16 and the rest a few at
    a time, so a theme with many different pieces can appear in parts, for a second or so, instead
    of stalling the cluster;
  - **quarantine**: an app whose layers keep making the cluster restart is kept off it until the
    next ignition cycle and gets a `quarantine` event with the reason. The client then sends
    nothing. The car app shows it on its page as "Stopped by the renderer".

  0.9.4 shows BMW's own map again when the cluster hid its slot after a head-unit restart.

- 0.9.8 to 0.11.8 (the client idv7lol carries is 0.11.8's since car app 0.2.40; not required). The
  service lowers the map's upload when the cluster answers late or drops off its link, and keeps the
  lower limit for later drives. An app that hosts the map can name the layout it wants (`layout`,
  0.10.0) and the place for its turn card (`card_x`, `card_top`, `card_w`, `card_bottom`, 0.11.0).
  idv7lol's map window doesn't send either.
  0.11.1 to 0.11.4 bring the map back when a display reply is missing or late, let go of the display
  slots on shutdown and keep the other layers when an app sends an invalid frame; 0.11.6 keeps the
  map's colours steady while it moves.

- **What the car app adds (0.2.38, issue #30).** Quarantine needs two restarts and ends with the
  ignition cycle or the service's next start, and pacing lets the first 16 new shaders through at
  once (`shader_burst`), while a bundled theme has 3 to 10. So the app itself turns **Show** off at the
  first display loss within 10 s of a change on the display (`display_guard.js`), for good until the
  driver presses it parked, and makes its layers one new shader at a time (`stageMs` in `engine.js`),
  each after the panel's state says `shown`. Not tested in a vehicle.

Reported elsewhere, cause unknown: james10424/idrive7-custom logged the cluster leaving the car's
network during a drive (once 7 min 44 s in) and staying without app layers until it restarted.
That project added a button that restarts the cluster over diagnostics (UDS ECUReset). idv7lol has
none and won't: it would be a command to an ECU. Switching the car off and on does the same.

## Text layers (car app 0.2.25, off by default)

PROTOCOL.md "Text" (cluster-render 0.8.11): a client sends a font once, an `r8` atlas and a table
`code:x,y,w,h,left,top,advance` in whole atlas pixels with `line` and `sdf`, and a text layer
(`layer` with `kind` `text`: `font`, `max`, `align`, `spacing`, `size`, `color`, `text`) draws one
line from it; a `text` message sets its string or its style. Such a layer takes no `uniform`,
`bind` or `link`. The client holds fonts and text layers until a hello with `text` 1.

With the setting _Texts drawn by the renderer_ on and such a hello, `apps/idv7lol/engine.js` makes
the font over the glyph atlas it already sends (`fontTable()` in `text.js`: each glyph's box is
its 56x64 cell, `line` 64, `sdf` 8, the atlas's spread) and makes a text layer, not an effect
layer with the `text` shader, of each piece that is one plain line: one colour, one size, no
glow, no animation (`plainLine()`). Its `size` is the piece's height, so a layer cut at the bottom
strip keeps its line's height. `textLine()` gives the string (only glyphs the font has) and a
`spacing` that makes the line as wide as `layoutLine()` makes it. Palette, zone and manual-gear
colours go as the layer's `color`. The layout is made again, the other way, when the setting
changes, when a renderer with or without `text` connects, and for good as effect layers once the
renderer refuses a font or a text layer or reports one in `error`. Not tested in a vehicle.

## iDrive 8 (not supported by idv7lol)

There is no full-cluster target on iDrive 8: the factory gauges always stay. The largest area is
the `widget`/`popup` canvas of 2240×896, of which only the middle is visible (about x 400–1720,
y 143–765, with a notch at the top), and only when the driver picks the widget. Limits and the
GLSL ES 1.00 shaders are the same as on iDrive 7. Upstream verified drawing there on one M4; the
MGU Store says iDrive 8 "is not yet tested on a real car". A port of idv7lol would be a
centre-widget theme type, not a full layout. See `docs/compatibility/COMPATIBILITY.md`.

## Operations

`hello, layer, asset, set, uniform, bind, part, transform, animate, stop, scene, edit, drop,
repeat, status`. Events: `hello, layer, target, budget, error, status`. Unknown fields are
ignored (forward compatible).

- `layer` kinds: `effect` (fragment-shader quad, what idv7lol uses), `image` (RGBA8, dirty
  rects), `video`, `mesh`. Fields include `target, x, y, w, h, z, class, opacity, rotate,
exclusive, time`, plus `guide_hold` (iDrive 7 `map` only) and `yield` (0.5.3, targets with
  yield slots, today `hud`: 0 keeps the layer over the stock HMI's pop-ups). idv7lol uses
  neither; on `panel` the factory telltales and pop-ups always stay on top.
- `asset`: `r8`/`rgba8` textures ≤ 2048², and from 0.5.9 `etc2rgba`/`etc2rgb` (ETC2, w and h
  multiples of 4, sent once, charged once to the pixel memory), sampled by effects (`bind`).
  idv7lol uploads an R8 glyph atlas for each font family the theme's texts use (one before car app
  0.2.37), and each animation's frames as one `etc2rgba` atlas of at
  most 2048×1024 (the size upstream's ETC2 test drew on the instrument cluster, TEST-ETC2.md). If
  the renderer refuses an ETC2 texture, the sampling layer goes to `error` with
  `asset N: the renderer refused its WxH etc2rgba texture`; the car app then decodes the atlas
  (`apps/idv7lol/etc2.js`) and sends it again as `rgba8`.
- `uniform`: `v` = 1–4 numbers, or with `type` (`float|vec2|vec3|vec4|mat4`) arrays up to 1024
  numbers. A name the shader lacks is silently dropped.
- `animate`: renderer-side keyframes (`keys "t:v,…"`, `loop`, `interp`) on `rotate`,
  `translate`, `scale` or a `uniform`; `time: 1` on an effect is meant to drive `u_time` from the
  renderer's clock, but another cluster project found it never ran on a car and sends `u_time`
  itself (eroobeeroo/idrive7-cluster-info 58c58ee); idv7lol uses no `u_time`. A finished animation
  holds its last key and starts again when the scene is published again, so the car app stops its
  start-up sweep's animations once it is over. Nothing has to be sent per frame for decorative
  motion.
- `drop` releases a layer; closing the socket releases everything.

## Limits (cluster-render ≥ 0.4.2, server-enforced)

| Limit                    | Value                                                                                               |
| ------------------------ | --------------------------------------------------------------------------------------------------- |
| Effect layers per client | 64 (96 for all clients together)                                                                    |
| Uniforms per layer       | 32 (reference tests assert ≤ 30)                                                                    |
| Floats per layer         | 4096; ≤ 1024 per array uniform                                                                      |
| Animations per layer     | 16                                                                                                  |
| Assets                   | 16 per client / 32 total, ≤ 16 MiB pixel memory; image layers and uncompressed assets count twice   |
| Video layers             | 8 for all clients, composed into 2 display buffers (0.5.7)                                          |
| Clients / binds          | 16 clients; 32 binds (0.5.x)                                                                        |
| Layer geometry           | x,y ±4096; w,h 1..4096; opacity 0..1; rotate ±36000°                                                |
| Bandwidth                | shared budget, ceiling 5500 KB/s (8000 flashed the cluster black); `budget` events announce the cap |
| Bandwidth floor          | 2000 KB/s (0.5.x); the HUD gets its own share, up to half, without raising the ceiling              |

Reserved uniform names (RAMSES matrices): `u_mvp u_mv u_m u_v u_p u_normal`. Never declare
them in a shader. A shader that fails to compile is refused at `layer` time
("effect did not compile"). **One large shader drawing many pieces made the KOMBI restart**;
keep one small shader per piece. Two other cluster projects report the same with heavy
full-screen shaders (the cluster display restarted; locking the car for about two minutes
brought it back). A flat full-panel background, like idv7lol's, has run fine on a car.

## Shaders

- `#version 100`, GLSL ES 1.00, precision qualifiers required (`precision highp float` when
  available, fallback `mediump`).
- The default vertex shader gives `varying vec2 v_uv` with (0,0) at the layer's top-left.
  Fragment shaders convert to pixels with a `u_size` uniform.
- Blending: SrcAlpha / OneMinusSrcAlpha, no depth. Unpainted (alpha 0) pixels show the factory
  cluster beneath.
- Text: there is no font primitive. The proven method is an R8 signed-distance-field atlas
  (reference: Barlow Semi Condensed, 56×64 cells, 32 columns × 3 rows, spread 8 px) bound as
  `u_font`, with glyph codes and x-centres passed as `vec4[8]` arrays (≤ 32 glyphs per layer);
  glyph height = layer height.

## Runtime behaviour the reference proved

- Needles/bars: client-side exponential easing at 60 Hz (τ ≈ 30 ms, 0.15 %-of-scale deadband),
  nudged on each fresh sample; texts and colours ≤ 30 Hz and only on change. Measured traffic
  ≈ 2.5 KB/s while driving, 0 when static, ≈ 600 KB at start (atlas + shaders).
- Fail-safe: layers exist only while the layout is on and data is live (3 s stale + 1.5 s
  grace); dropping all layers hands the slot back to the stock HMI. The KOMBI watchdog drops
  content ≈ 10 s after a client dies.
- A start-up "sweep" is a renderer-side `animate` on the value uniform.

## Reserved zones of the 1920×720 panel

Factory content drawn over the panel, from the Cluster Layouts geometry (`layout_common.js`):

| Zone                        | Rect (x, y, w, h)             | Kind       |
| --------------------------- | ----------------------------- | ---------- |
| Top cowl (telltales)        | 730, 0, 460, 128              | factory    |
| Gear bracket                | 1410, 262, 252, 192           | factory    |
| eDrive status box (hybrids) | 1770, 170, 150, 95            | factory    |
| Bottom telltale strip       | 560, 652, 960, 68             | factory    |
| Slanted glass corners       | y < 217 − 0.55·min(x, 1920−x) | keep clear |
| Stock map window            | 416, 120, 1088, 480           | info       |

They are encoded in `packages/theme-schema/src/display-profiles.ts` and enforced by the
validator (errors for keep-clear, warnings for factory). idv7lol has drawn on one car (a 2021
X4 M) but has **not measured these zones there yet**.

Other projects report more, measured on their cars or from photos. idv7lol shows them in the
Studio as hints (info zones, no findings) until someone checks them:

| Zone                         | Rect (x, y, w, h)  | Source                                                                                                                   |
| ---------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Bottom strip                 | 0, 646, 1920, 74   | Cluster Layouts ends layouts at `STRIP_Y = 646` so the cluster doesn't draw black boxes; bimmer-lab #5, idrive-apps #199 |
| M cars: two cluster boxes    | 793, 289, 246, 92  | Cluster Layouts `M_BOXES`, "from one photo of a car" (±10 px)                                                            |
|                              | 1223, 328, 171, 78 |                                                                                                                          |
| Driver camera notch (if any) | 740, 128, 440, 19  | cruzen991/Cluster: the notch reaches y ≈ 147                                                                             |

## Recovery and risks

- `drop` / socket close / SIGTERM release layers; the Store's uninstall removes
  `/var/opt/cluster-render`.
- Real risks documented upstream: a crashing _service_ restarts the head unit; a bad slot
  mapping restarts the cluster or HUD. (The guard file and `cluster-render guard-reset` are gone
  since 0.5.12; the service removes an old guard file at start.) idv7lol only uses the
  allow-listed `panel` target and never sends custom scene ids.
- Vehicle data does **not** come from cluster-render: the app reads SOME/IP fields through
  the OAP SDK proxies declared in its manifest (see `docs/developer/SIGNALS.md`).

## Licensing of what idv7lol copies

- `cluster_render_client.js` and `PROTOCOL.md`: MPL-2.0 (Robert Nisipeanu). Copied
  verbatim with header into `apps/idv7lol`, listed in `THIRD_PARTY_NOTICES.md`.
- Barlow fonts: SIL OFL 1.1.
- Cluster Layouts code (GPL-3.0-or-later) is a reference, not copied; idv7lol writes its own
  engine, shaders and compiler. Since commit `10cefda` Cluster Layouts is PolyForm
  Noncommercial: nothing from later versions is copied or converted, and the community
  templates come from the earlier GPL version.
- Proprietary and never redistributed: BMW rootfs, `libramses`, `libvsomeip3`, vsomeip
  configs, the OAP SDK.

## Versions seen

| Component       | Version      | Note                                                                                                                                          |
| --------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| cluster-render  | 0.4.2, 0.4.3 | 0.4.2 raised layers from 8 to 64/96; 0.4.3 zero-copy receive                                                                                  |
| cluster-render  | 0.5.0–0.5.5  | 0.5.0 scene files (off by default); 0.5.1 panel's own scene id; 0.5.3 `yield`; 0.5.4–0.5.5 fixes                                              |
| cluster-render  | 0.5.6–0.5.9  | 0.5.6 re-ask of an accepted, unmapped scene; 0.5.7 video compose; 0.5.8 exclusive; 0.5.9 ETC2                                                 |
| cluster-render  | 0.5.10–0.6.4 | 0.5.12 no mapping guard; 0.6.0 scene hosts; 0.6.3 images hidden until written; 0.6.4 upload cap                                               |
| cluster-render  | 0.6.5–0.6.9  | 0.6.5 upload ceiling kept across drives; 0.6.6 scene kept through a slot lock; 0.6.9 stalled fetch recovered (required)                       |
| cluster-render  | 0.7.0–0.8.7  | 0.8.2 hosting from layers (the map window); 0.8.4 map kept with a theme installed; 0.8.7 session memory freed (required)                      |
| cluster-render  | 0.8.8–0.8.12 | 0.8.9 map asked for again with DLT off; 0.8.11 text layers; client copied, nothing of it required                                             |
| mgu-deploy      | 0.8.27       | required by idv7lol (0.8.16 safe mode, 0.8.19 MainApp 6.4.8, 0.8.21 manifest check, 0.8.26 safe mode counts every start, 0.8.27 fewer writes) |
| Cluster Layouts | 0.13.2       | requires cluster-render 0.4.2, idrive7-renderd 2.1.7, mgu-inputgate 1.0.0                                                                     |
| Cluster Layouts | 0.28.1       | still requires cluster-render 0.4.2; PolyForm Noncommercial since commit `10cefda`                                                            |
| mgu-deploy      | 0.7.11       | pinned by waze-on-cluster                                                                                                                     |
