# Troubleshooting

## Studio

**The installer warns about an unknown publisher.** The executable is not code-signed (no
certificate). Click _More info_, then _Run anyway_, if you downloaded it from this project's releases.

**Nothing moves on the canvas.** The simulator is paused: press **Simulate** (F5) or the ▶
button in the canvas corner. Check the simulator's ignition toggle and that the scenario is not
_cold start_ at the end (non-looping scenarios pause when done: press Reset).

**A component shows dashes.** Its signal is unavailable in the simulator: it is not part of the
vehicle profile (Simulator > Vehicle profile), it is dropped (⚡ in the signals table), or
communication loss is on. The fallback is set in the Inspector, under Signal.

**Validation says "enters the keep-clear zone".** The component touches a slanted glass corner.
Move it right/down (corners end at x ≈ 395 and y ≈ 217).

**"needs N renderer layers; the cluster renderer allows 64".** Reduce components or merge
texts; the Layers panel shows each component's cost. Status panels cost 1 per row.

**Characters the car font cannot draw.** The atlas has digits, Latin letters and common
punctuation; accents and symbols are skipped on the car. Use plain ASCII in texts.

**Save does nothing when running `npm run dev:studio`.** Development mode in a browser downloads
the file instead of writing it. Use the desktop app for Save, Open and bundle export.

**Compile is disabled.** Validation has errors; fix them first.

**Build & Deploy says the atlas is missing.** `apps/studio/public/fonts/` was not generated:
run `npx tsx tools/build/bake-fonts.ts` before `npm run build` / `tauri build`.

## Car app

**The app does not appear in the Store.** Check the source (`ALMSTRA/idv7lol`, **Releases** or
**Branch** `main`). The Tags channel lists idv7lol only from
`v0.2.1` on, the first tag without a pre-release suffix. The Store shows a source error when a component cannot be used.

**"no catalog release and no <id>@<x.y.z>.tgz or .mgu in its releases".** The source was added
on Releases before the repository had its `catalog` release (November 2026). Let the Store check
its sources again, or remove the source and add it again; **Branch** `main` works as well.

**The Store says "coding is missing: it holds default values".** The head unit has no coding,
usually because the SSH unlock flash erased it. MainApp doesn't start on default coding, so no
app can be installed (mgu-store #102). Code the head unit again (BimmerCode, E-Sys or a
workshop), then retry. See "Before you install the MGU Store" in
[DEPLOYMENT.md](../user/DEPLOYMENT.md).

**Black boxes on the cluster that stay after switching idv7lol off** (issue #7, a G82 M4).
Some KOMBIs, M cars among them, put black boxes over a full-screen layout that covers the
cluster's own bottom strip, in the middle and right of the panel, and keep them until the head unit
restarts. From car app 0.2.3 the layout ends at y 646 so the bottom strip (gear, drive mode,
ranges, time, outside temperature) shows below it; other cluster projects found that the boxes no
longer appear then. A measurement on a 2022 G80 M3 says the same (idrive-apps #199): a 1920x720
layer left two boxes, about 240x100 at 820, 250 and 160x70 at 1240, 280, that opening a door
cleared, and a layer that stopped at y 646 left none. If you see boxes: update the app, then restart the head unit (hold the volume
knob for about 30 s) to clear them. The setting **Bottom strip > Covered by the layout** draws
layouts whole again, boxes and all.

**Install fails with a signal/interface error.** A field declared in `apps/idv7lol/app.json`
`signals` does not exist in this car's SOME/IP catalog. Since the kit build of November 2026 the
Store build leaves out fields and interfaces the unit lacks and logs what was left out
(idrive7-apps #145), so update to the latest idv7lol first. If it still fails, open an issue with
the error text and your car model.

**Installed, but no tile in the apps menu.** Some iDrive 7 units report HMI version 3, and older
Store versions gave apps marked only `ID7` no tile there (mgu-store #255). The Store's deploy tool
0.8.11 and later repairs apps already installed and marks a restart pending, and 0.8.13 lists again
apps missing from the menu (mgu-store #265). Update the Store's tools, then use the Store's
**Restart now**.

**An update installed, but the app behaves like the old version.** The Store's deploy tool before
0.8.12 could run a cached copy of the previous code when the new bundle had the same length
(mgu-store #261). idv7lol requires 0.8.27 (0.8.12 fixed this), so the Store updates it first; on an
older Store, update its tools and restart the head unit.

**The install rolled back with "run the install again later".** MainApp was busy installing
something else, so the deploy tool didn't restart it (mgu-store #216). Wait a few minutes and
install again.

**The Store's status line says Safe mode, and the app says the renderer is not connected.** After
four head-unit starts in a row that each failed within about two minutes, the Store's deploy tool
(0.8.16 and later) keeps every tool's services off, `cluster-render` included, so the factory
cluster stays (mgu-store #236, #286). Find out what restarted the head unit first. Then press
**Leave safe mode** on the Store's start screen, or install or update any app or tool; the tools
start again at the next head-unit start.

**The iDrive knob doesn't work on the idv7lol page.** The Store's renderer gives touch and the knob
back to the HMI while a pop-up or the header menu covers an app (mgu-store #288). If it stays
stuck, the head unit's log names who holds the controller:
`journalctl -u mgu-render.service | grep -E "controller:|covered"` (over SSH).

**The head unit boot-loops after the Store's first install (firmware 030.016).** A file
permission problem fixed in the Store's deploy tool (mgu-store #173, #185). Follow the Store's
README to recover, and use its current version.

**A Store update shows for idv7lol after every commit.** Fixed from November 2026: the Branch
channel now offers an update only when the car app or the kit changes (`build.shared` in
`mgu-repo.json`, mgu-store #205).

**The app page says "not connected".** cluster-render is not installed or not running. Install
it from the Store (source `robertnisipeanu/idrive-apps`); the app requires version 0.8.7+.

**The map window of a theme shows its fill, not a map.** The window shows a map only while
another app draws one on the cluster: Waze, or Android Auto or CarPlay maps, through
waze-on-cluster (source `robertnisipeanu/idrive-apps`), with navigation or the map open on the
phone. Check Settings > Map in the theme is On. The Status tab's renderer line ends with
`map:` and what the renderer says: `the map is drawn in the window`, or `waiting` and why.
Not tested in a vehicle.

**"Waiting for live car data".** No signal has arrived: with the engine off and the car asleep
the bus is silent. Start the car, or set _Demo data: On_ to check the layout.

**The layout shows then disappears after a few seconds.** Car data went stale (3 s) and the
fail-safe dropped the layout; it returns when data flows. Check the Signals page (Diagnostics).

**The factory gear box / telltales cover part of my layout.** Expected: the panel sits below the
factory telltales and the KOMBI keeps its gear bracket. Keep readings out of the reserved zones
(the Studio draws them).

**The cluster restarted, or the cluster and the HUD went dark.** Park. If it stays dark, switch the car
off and lock it for a few minutes. Car app 0.2.38 turns **Show on the cluster** off by itself at the
first restart and the page says "Turned off: the cluster restarted"; with an older one turn it off
yourself, or the layout goes up again at the next start (issue #30). Then update the app, and open an
issue with the theme and the photos of Settings > QR log. Since cluster-render 0.5.12 a dropped display service is only a
line in its log; nothing is turned off afterwards. Another project saw a cluster
restart twice from one heavy shader, with brake, ABS and stability warnings until the car slept
(idrive7-apps #120); idv7lol keeps one small shader per piece for that reason.

**A theme from the stick is "Refused" with a text about the data folder, or about `mkdir`.** The
theme itself is fine: it passed every check and the app could not save it on the head unit. The
usual cause is that the app was updated from the Store and the copy still running is the old one,
whose folder is gone. Restart the head unit, open idv7lol and plug the stick in again. From car app
0.2.20 the text says which case it is (folder gone, cannot write, no space, read-only) and the
Status tab says "Themes cannot be saved" while it lasts; before that it was the system's own
error. If it stays after a restart, uninstall idv7lol in the MGU Store and install it again. This
cause is worked out from the code and one report, not confirmed in a car.

**The layout and a HUD app no longer show at the same time.** The cluster refused the panel's own
scene id, so the panel fell back to the HUD's and the two can't show together. Since
cluster-render 0.5.12 that lasts only until the service restarts (restart the head unit); there is
no guard to reset any more (idrive-apps #128).

**The factory gauges flash for a moment when switching themes.** An empty panel hands the
cluster back for an instant (seen by another cluster app, idrive7-cluster-info #9). Since the
fix of November 2026 idv7lol keeps the old layout's background until the new layout is up, so
this should not happen; if it still does, note the two themes and open an issue.

**Restore everything.** In the app's Settings, Show on the cluster: Off restores the factory
cluster. If the cluster restarted and stays dark, park, switch the car off and leave it locked for a few
minutes. MGU Store > Installed > idv7lol > Remove uninstalls the app. The Store's rollback restores
the previous state of tools it changed.

## Collecting diagnostics

- Studio: Console tab, Validation tab, and the exported bundle's `theme.json`.
- Car: the app's Diagnostics pages (status, signals with raw payloads, renderer status, versions)
  and the app log `oap_<uid>/data/idv7lol.log` on the unit; cluster-render's log is
  `/var/opt/cluster-render/log/cluster-render.log`. Without SSH, **Settings > QR log** in the app
  (0.2.15 or newer) shows the app log as QR codes: photograph them and run
  `python kit/tools/qrlog_decode.py <photos>` on a computer (`pip install zxing-cpp pillow`).

Never include your VIN, GPS position or personal data in an issue.
