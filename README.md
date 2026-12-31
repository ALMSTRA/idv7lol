<p align="center"><img src="docs/assets/logo.png" alt="idv7lol" width="480"></p>

# idv7lol

Custom digital cluster layouts for BMW iDrive 7 (MGU) cars, plus an editor for Windows and macOS to design them.

<table align="center"><tr><td align="center">

### 🎉 Now in beta: [idv7lol.com](https://www.idv7lol.com)

**Browse** more than 130 themes with a live preview, **download** any of them for the car (a USB stick, no
account needed), **sign in** to **upload** your own layouts and **vote** for the ones you like.

**New: the [web editor](https://www.idv7lol.com/editor/).** idv7lol Studio in the browser, nothing
to install: design, try it with the simulator, compile for the car and share, with a free account
on a computer (Chrome, Edge or Firefox). The desktop app is still the better pick for the car.

The site and the [install guide](https://www.idv7lol.com/instalar/) are in English, Español,
Русский, 日本語 and 简体中文, and there's a place to
[report bugs](https://www.idv7lol.com/reportar/) with a picture or a video.
[Read the announcement](https://www.idv7lol.com/beta/).

**New, to try: the store in the car.** From car app 0.2.30 the app's own page has a **Store** tab:
browse the site's catalog on the central display and install a theme with two presses, no USB
stick. Or scan the QR code it shows, tap **Send to my car** on your phone, and the themes arrive
by themselves. It is off until you turn on _Settings › Online store_, works only while parked,
and needs internet for apps in the car: `mgu-uplink` from the MGU Store with a phone hotspot (the
car's own LTE does not reach apps). Not tested in a vehicle yet:
[how it works](docs/user/DEPLOYMENT.md#themes-from-the-online-store).

</td></tr></table>

You draw your cluster on the PC, drive it with a simulated car to see how it behaves, check it
against the limits of the cluster renderer, and build a package that the
[MGU Store](https://github.com/robertnisipeanu/mgu-store) can install. When idv7lol is switched
off, the car shows its factory cluster again.

## Get it on your car in five steps

The recommended way is the [MGU Store](https://github.com/robertnisipeanu/mgu-store): it installs
the app, what the app needs, and its updates. Do it parked, with the car on stable power.

1. **Have the MGU Store on the head unit.** Installing the Store needs root SSH access once; its
   README explains how. Read the
   [warning about the SSH unlock](docs/user/DEPLOYMENT.md#before-you-install-the-mgu-store-the-ssh-unlock-erases-the-head-units-coding)
   first: that flash erases the head unit's coding.
2. **Add this repository.** In the Store on the car: **Settings** > **Sources** > **Add GitHub
   repository**, and type `ALMSTRA/idv7lol`. Leave it on **Releases**, the Store's own choice
   (not Tags).
3. **Install idv7lol.** Open it in the Store's list and press **Install**. The Store installs
   `cluster-render` first if it is missing. Restart the head unit if the Store asks.
4. **Open it and press Show.** Apps menu > **idv7lol**. Pick a theme on the Themes tab, then
   **Show** puts it on the cluster; **Show** again gives the factory cluster back.
5. **Get more themes.** Download any from [idv7lol.com](https://www.idv7lol.com) or save your own
   from the Studio to a USB stick, into `idv7lol/themes/`. Plug it in and the app installs it.

No internet on the head unit? The Store also installs from a USB stick. The longer version, what
you need and how to remove everything are in [Putting it on the car](#putting-it-on-the-car), and
day-to-day use is in [Using it in the car](#using-it-in-the-car). It has worked on one car so
far; see the status below.

> **Disclaimer.** This is an unofficial hobby project. It has nothing to do with BMW AG. Changing
> what your cluster shows can distract you, and it may affect your warranty or break local rules.
> Use it parked or on a closed course, keep the factory warnings visible, and read
> [SECURITY.md](SECURITY.md) first.

**Status: 0.2.6, experimental.** Tested on one car: on a 2021 X4 M
Competition (iDrive 7) the app installs and updates from the MGU Store, its themes draw on the
cluster with live car data (fuel and range included), and switching it off brings the factory
cluster back. Its owner reports that everything tried worked well. Other cars and themes loaded
from a USB stick haven't been confirmed yet. Details in
[docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md).

**New in 0.2.6** (developed and tested locally, not tried on a car yet):

- **Ten more community templates:** Diesel ID8 Modi and R-LAB Spirit, sent through the issues; E39, Mapa,
  M8, R8, 330e M, M550i Midnight, M Track OEM+ and Meridian. Horizon, Concours, VFD, Sport Nav and Phantom as
  their authors redrew them.
  [Where each comes from](themes/community/README.md#themes-added-on-31-december-2026).
- **Car app 0.2.40:** a layout goes up in stages and stays off after a cluster restart, and the BC button on
  the stalk can step a theme's readout (off by default).

**New in 0.2.5** (developed and tested locally, not tried on a car yet):

- **Car app 0.2.37** reads the tyres' pressures, the speed limit sign, the 12 V battery, the intake air
  and a hybrid's battery where the car sends them, and draws each text in its own font: themes with
  two or three fonts had them all in one.
- **Nine more community templates:** Artura 720S, Senna and 750S, Horology and Horology Dark,
  Cavallino, Sport Nav, Phantom and Grand National; and Zeiger's Vintage, VFD and Apex as their
  author redrew them. [Where each comes from](themes/community/README.md#themes-added-on-22-december-2026).

**New in 0.2.4** (developed and tested locally, not tried on a car yet):

- **Forty-one more community templates** by other authors, most with their own artwork: Notte,
  Pista, Concours, Corsa, Dark Moon, Vintage, Supercar, Artura, E39 M5 Classic, Synthwave, Glass
  Cockpit and more. [Where each comes from](themes/community/README.md#themes-added-on-15-december-2026).
- **Car app 0.2.36:** it stops asking the car for readings once you have locked it and left, so the
  car can go to sleep; shows the engine's power; and says so when the renderer keeps a layout off.

**New in 0.2.3:** the Studio lets you pick the car a theme is made for in Theme details (before,
only in theme.json), so a hybrid reading no longer leaves a warning you could not clear.

**New in 0.2.2** (developed and tested locally, not tried on a car yet):

- **Car app 0.2.35:** a theme, or BMW's own cluster, for each drive mode; real pictures of the
  bundled themes in the picker; **Try 10 s** while parked; a line that says why nothing is drawn;
  room for BMW's Check Control pop-ups; and recording a drive to replay it in the Studio.
- **Theme options:** a theme can let the driver pick its colours, its background or which reading
  goes in a panel. Modern has three to try.
- **Editor:** a debug overlay, a predictive needle for slow readings, and replay of recorded
  drives, in the desktop app and in the [web editor](https://www.idv7lol.com/editor/).
- **Eighteen more community templates**, among them Vector, Rally, Drag, Retro 80s, E36, M Dials
  and Performance: [where each comes from](themes/community/README.md#conversions-from-other-mgu-projects).

**New in 0.2.1:** the first release without a beta suffix. The Studio previews a theme in the
units a driver may pick (mph, miles, °F, psi), themes can hold a map window for the Waze, Android
Auto or CarPlay map, and thirty-six more community templates come with it, up to Rosso, Viaggio
and Navi. The car view draws texts with car app 0.2.34's fix (no stroke after an "l").

**New in beta 7:** the Studio has a **new view** that takes the work a step at a time (Template,
Design, Simulate, Validate, To the car). It asks which one you want, and the classic view is still
there under **…** > View. The desktop app **looks for a newer version when it starts** and can
update itself, asking first unless you tell it not to; that works from beta 7 on, so install this
one by hand. The Windows installer now comes in all five languages. In the car, the app has a new
screen with tabs, sketches of the themes and the idv7lol icon; since app 0.2.18 every theme follows the car's units (mph, miles, °F and psi, or a Units setting), a swipe or a tap on a neighbour changes the theme there, and
the sketches show a theme's pictures too. Its Settings can show its log as QR codes to photograph.

**Download:** the Windows installer of idv7lol Studio is on the
[Releases page](https://github.com/ALMSTRA/idv7lol/releases). It isn't signed, so Windows
SmartScreen warns the first time; choose _More info_ and _Run anyway_. The Studio speaks English,
Español, Русский, 日本語 and 简体中文 (**…** > Language); it starts in your system's language
when it has it, otherwise in English.

**In the browser:** the same Studio runs at [idv7lol.com/editor](https://www.idv7lol.com/editor/),
with a free account. Files open and save through the browser instead of straight to a USB stick.

**On a Mac:** there is a build for Apple silicon and Intel Macs (macOS 10.15 or newer). It is
compiled but not tested on a Mac yet; how to get it and open it the first time is in
[docs/user/INSTALL_MAC.md](docs/user/INSTALL_MAC.md).

## Screenshots

### The editor has two styles: the new modern one and the classic one

**New (modern) style**, the default since beta 7. It takes the work a step at a time along the
top: Template, Design, Simulate, Validate, To the car.

![idv7lol Studio in its new modern style, on the Simulate step with the Lily Pad theme](docs/assets/screenshots/studio-new-view.jpg)

Each step shows only what it needs. The last one, To the car, checks the theme and saves it for a
USB stick:

![The To the car step of the new style](docs/assets/screenshots/studio-new-view-to-the-car.jpg)

**Classic style**, every panel at once, as the versions before beta 7 looked. Nothing was taken
away: it is the same editor with the same tools.

![idv7lol Studio in its classic style, with the Supercar Track theme](docs/assets/screenshots/studio-classic-view.jpg)

The Studio asks which one you want the first time, and **…** > View switches between them at any
time. The pictures below were taken in the classic style.

### More of the editor

The editor with the Performance theme while the simulator drives a track lap:

![idv7lol Studio editing the Performance theme](docs/assets/screenshots/editor.jpg)

The welcome window, where you start from a template, open a theme or begin with an empty layout:

![Welcome window with the bundled and community templates](docs/assets/screenshots/welcome.jpg)

| Image editor                                              | Build & Deploy                                                             |
| --------------------------------------------------------- | -------------------------------------------------------------------------- |
| ![Image editor](docs/assets/screenshots/image-editor.jpg) | ![Compiling a theme for the car](docs/assets/screenshots/build-deploy.jpg) |

| Light mode, Classic theme                                               | Community template: Digital Dash                                |
| ----------------------------------------------------------------------- | --------------------------------------------------------------- |
| ![Classic theme in light mode](docs/assets/screenshots/light-theme.jpg) | ![Digital Dash](docs/assets/screenshots/community-template.jpg) |

Giallo, a yellow rev counter with the speed and the gear over it (the grey box is its map window
without a map):

![Giallo](docs/assets/screenshots/giallo.jpg)

Map View, with its window for the Waze, Android Auto or CarPlay map (the streets are the
Studio's sample; the car puts the live map there):

![Map View](docs/assets/screenshots/map-view.jpg)

| Template: Rally Dash                                  | Template: Night Minimal (Sport palette)                     |
| ----------------------------------------------------- | ----------------------------------------------------------- |
| ![Rally Dash](docs/assets/screenshots/rally-dash.jpg) | ![Night Minimal](docs/assets/screenshots/night-minimal.jpg) |

| Car preview: the car app's own engine and shaders       | Library blocks next to Supercar Track                         |
| ------------------------------------------------------- | ------------------------------------------------------------- |
| ![Car preview](docs/assets/screenshots/car-preview.jpg) | ![Library blocks](docs/assets/screenshots/library-blocks.jpg) |

Theme details and sharing a theme with the community:

![Theme details and File › Share with the community](docs/assets/screenshots/theme-details-share.jpg)

These are screenshots of the Studio running on a PC. They are not photos of a car.

### The app in the car

The car app has two screens too. The **modern** one has tabs: Themes, with a sketch of the theme
on show and its neighbours, Data, and four pages for diagnostics. The **classic** one is four
pages of text. _Settings > App screen_ picks between them.

| Modern: Themes                                                           | Modern: Data                                                         |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| ![Themes tab of the car app](docs/assets/screenshots/car-app-themes.jpg) | ![Data tab of the car app](docs/assets/screenshots/car-app-data.jpg) |

![The car app's classic screen](docs/assets/screenshots/car-app-classic.jpg)

These three are drawn on a PC by the car app's own code with demo data, not photographed in a
car: that is why they say _Renderer not connected_. In the car the head unit adds its own title
and the row of buttons under the page.

## Using it in the car

A short guide for once the app is installed
([docs/user/DEPLOYMENT.md](docs/user/DEPLOYMENT.md) has the installation, the requirements and
the warning about the SSH unlock; read it first).

1. **Open it.** Apps menu > **idv7lol**. Nothing changes on the cluster yet.
2. **Pick a theme.** On the Themes tab, swipe sideways or tap the sketch of the theme before or
   after; the controller's knob stops on both sketches too. The **Theme** button under the page
   goes to the next one. **Palette** changes its colours where the theme has several.
3. **Show it.** Press **Show**. The layout appears on the cluster while the car is sending data;
   the page says where it stands and, when nothing is drawn, why: _Off_, _Stopped by Stop all_,
   _BMW original_ (chosen for the drive mode), _Waiting for the car_ (switched off or starting),
   _Waiting for car data_, _Renderer not connected_, _Layout failed_, _Theme failed to load_ or
   _On the cluster_.
   **Try 10 s** on the Themes tab, while parked (P or the parking brake on), puts the theme the
   tab shows on the cluster for 10 seconds, then everything is as before.
4. **Give the cluster back.** Press **Show** again and the factory cluster comes back. If the
   cluster restarted and stays dark, park, switch the car off and leave it locked for a few minutes
   ([troubleshooting](docs/troubleshooting/TROUBLESHOOTING.md)).
   The car's own warnings and telltales stay on top the whole time.
5. **Settings** (the button under the page):
   - _Units_: Auto follows the car (mph and miles when the car shows miles), or pick km/h, mph, or
     mph with °F and psi.
   - _Theme in Comfort / Sport / Sport+ / Eco Pro / Adaptive / Track mode_: the Theme setting's
     theme, another bundled theme, or _BMW original_ (the factory cluster in that mode). A new
     mode counts once it has held 6 s, and the layout changes at most once every 20 s.
   - _App screen_: Modern (tabs) or Classic (text pages).
   - _Map in the theme_: a theme with a map window (Map View) shows the map that Waze, Android
     Auto or CarPlay draw on the cluster, through waze-on-cluster. Off keeps the window plain.
   - _Texts drawn by the renderer_: off by default. On, with cluster-render 0.8.11 or newer,
     plain lines of text are drawn by the renderer itself, which costs the cluster less. Not
     tested in a car yet: turn it off again if a text is missing or out of place.
   - _Bottom strip_: leave it on _The car's own_ unless you know your cluster takes a layout over
     it.
   - _Check Control pop-ups_: on by default. While BMW's cluster lists a new Check Control
     message, the layout leaves a window free at the bottom middle (cluster-render 0.8.15 or newer,
     its cut-outs) so the pop-up shows through. Not tested in a car yet.
   - _Record drives_: off by default. On, the car's signals go to a recording the Studio replays
     (see `apps/idv7lol/README.md`), copied to a USB stick's `idv7lol/recordings` folder.
   - _Start-up sweep_, _Time zone_, _Fuel tank size_ and _Demo data_.
   - _QR log_: the log of the app as QR codes to photograph, for a bug report without SSH.
6. **Your own themes.** Save a theme from the Studio to a USB stick (**To the car**), or download
   one from [idv7lol.com](https://www.idv7lol.com). Plug the stick into the car: the app installs
   it by itself in a few seconds and it shows up on the Themes tab.
7. **The other tabs.** Data shows what the app reads from the car. Status, Signals, Renderer and
   About are for finding out why something does not show; **Page** steps through the tabs where
   they cannot be tapped.

If the cluster looks wrong, press **Show** to switch the layout off. Uninstalling the app from the
MGU Store removes it completely. This is experimental software: see
[docs/troubleshooting/TROUBLESHOOTING.md](docs/troubleshooting/TROUBLESHOOTING.md) and the
[Putting it on the car](#putting-it-on-the-car) before relying on it.

## What you get

- **idv7lol Studio**, the editor for Windows and macOS. Drag gauges, bars, readouts and text onto the layout,
  import pictures, GIFs or short videos and edit them, try it with the simulator, and build. In
  English, Spanish, Russian, Japanese and Simplified Chinese, on the desktop or in the
  [browser](https://www.idv7lol.com/editor/).
- **Themes to start from.** The newest first: Giallo (a yellow rev counter to 10 in the middle
  with the speed and the gear on two dark panels over it, a map window, tyre pressures and a
  carbon band along the bottom), Lily Pad (a night pond where a tree frog hops in
  the rev ring, faster the faster you go, with fireflies for shift lights and reeds for fuel, oil
  and water), Supercar Track (a thick segmented rev band to 10 under a yellow rim, a huge red gear
  and a hexagon floor, in the style of Italian supercar clusters), Neon Drive (cyberpunk: neon
  speed in turning holo rings, a segmented rev bar and a glitch past 130), Heritage 89 (round
  dials with chrome bezels and amber lighting, inspired by late-80s and 90s BMW clusters) and Volt
  Runner (bright yellow, with a running bolt in the middle). Map View has a window for the map
  that Waze, Android Auto or CarPlay draw on the cluster. Then Performance, Modern, Classic,
  Night Minimal and Rally Dash, plus twelve free community layouts converted from eroobeeroo's
  Cluster Layouts (GPL, credited in each theme), twenty-four converted from FDX100's KurdBimmer
  Themes (MIT, credited in each theme) and nine more community conversions (Apex II, Veloce,
  Circuit, Aero, Vetro, Hexa, Giallo, Rosso and Viaggio, MIT).
- **The car app**, which runs on the head unit, draws the active theme through `cluster-render`,
  and lets you turn it on or off and switch themes from the iDrive menu. It carries sixteen
  themes (Giallo, Lily Pad, Map View, Modern, Neon Drive, Night Minimal, Supercar Track, VDO Classic M, Analog Sport, Classic Cluster, Aero, Apex II, Digital Dash, GT3, Live Cockpit and Neon City); any other goes to the car from the app's Store tab (the site's catalog, with internet in the car) or on a USB stick, from the Studio or the site.
- **The pieces behind them:** a signal catalog, the theme format, a renderer for the PC preview,
  a simulator and the compiler that turns a theme into what the car runs.

## Where things stand

| Part                                         | State                                                                                 |
| -------------------------------------------- | ------------------------------------------------------------------------------------- |
| Signals, theme format, engine, simulator     | written, covered by tests, published                                                  |
| Compiler (GLSL layers, SDF fonts, validator) | written, covered by tests, published                                                  |
| Bundled themes                               | pass validation, compiled into the car app                                            |
| idv7lol Studio for Windows and macOS         | tested on a PC; Mac build compiled, not tested on a Mac; unsigned installers released |
| Car app (Node 8)                             | installs and draws on a car (one car so far)                                          |
| Tested in a vehicle                          | **yes**, X4 M Competition 2021: the car app, its themes and live data                 |

## Building it

You need Node.js 20 or newer (24 works best) and npm 10. For the desktop app you also need Rust
(MSVC toolchain), Visual Studio Build Tools 2022 with the C++ workload, and WebView2.

```bash
git clone https://github.com/ALMSTRA/idv7lol.git
```

```bash
cd idv7lol && npm install
```

```bash
npm test
```

```bash
npm run tauri:dev
```

There is more in [docs/QUICKSTART.md](docs/QUICKSTART.md) and
[docs/developer/BUILD.md](docs/developer/BUILD.md). Spanish speakers can start with
[docs/user/GUIA_USUARIO_ES.md](docs/user/GUIA_USUARIO_ES.md).

## Putting it on the car

> These steps have worked on one car so far. Do them parked with the car on stable power, and know
> how to remove the app before you start (last step below). The full guide is
> [docs/user/DEPLOYMENT.md](docs/user/DEPLOYMENT.md).

You need a BMW with an iDrive 7 (MGU) head unit and the
[MGU Store](https://github.com/robertnisipeanu/mgu-store) installed on it. Installing the Store
needs root SSH access once; its README explains how.

> **Heads-up before the SSH unlock:** the flash that enables SSH erases the head unit's coding.
> Its settings reset, the Store refuses to install until the unit is coded again (BimmerCode or
> E-Sys), and Digital Key pairings are usually lost. Back up your coding first and flash only once.
> Details in [DEPLOYMENT.md](docs/user/DEPLOYMENT.md#before-you-install-the-mgu-store-the-ssh-unlock-erases-the-head-units-coding).

1. In the Store on the car, open **Settings**, then **Sources**, then **Add GitHub repository**,
   and enter `ALMSTRA/idv7lol`. The Store offers **Releases** first: that works (it reads the
   `catalog` release, a ready package), and so does **Branch** `main` (the Store builds the app on
   the head unit from the latest code). Tags builds the newest version tag (`v0.2.1` on) and
   stays on it until the next one; not tried on a car.
2. Open **idv7lol** in the list and press **Install**. The Store installs `cluster-render` first if
   it is missing, then builds idv7lol on the head unit. That takes about a minute.
3. Restart the head unit if the Store asks for it.
4. Open the **idv7lol** app from the apps menu. Its first tab, **Themes**, shows a sketch of the
   theme on show with its neighbours. Nothing is drawn on the cluster until you press **Show**, and
   the layout only appears while car data is live.
5. Pick the theme and palette with **Theme** and **Palette**, or in **Settings**. **Page** (or a
   tap on a tab) goes to the car's data and the diagnostics pages.
6. To go back to the factory cluster, press **Show** again. To uninstall, use **Remove** in the
   Store's list of installed apps.

No internet on the head unit? Copy the repository to a USB stick and add it in the Store with
**Add from USB**. The Store builds it the same way.

### Your own theme, with a USB stick

Once idv7lol 0.2.0 or newer is on the car, your own themes go over on a USB stick. No GitHub, no
rebuild and no internet.

1. In the Studio, open **Build & Deploy**, press **Compile theme**, then **Save for the car (USB)**
   and pick your USB stick. The theme is saved as `idv7lol/themes/<theme>.idv7pkg` on the stick.
2. Plug the stick into the car with the idv7lol app open. Within a few seconds the app finds the
   theme, checks it and installs it. The app page says what it installed, or why a file was
   refused.
3. Press **Theme** until your theme shows. Nothing changes on the cluster before that.
4. To delete it, show it and choose **Settings > Theme from USB on show > Remove it from the car**.
   Themes built into the app can't be removed. If the file is still on the stick, it installs again
   the next time you plug the stick in.

The car checks every package before installing it: layer count, image sizes, renderer memory,
that everything sits on the panel and that it only names shaders the app already has. Packages
carry no shader code of their own. Up to 20 themes can be installed this way.

The USB path hasn't been tried on a car yet. In particular, it is not confirmed that the app can
read the stick. Cluster Layouts writes its logs to sticks in the same place, which is a good sign.

### Changing the built-in themes

To change the themes that come inside the app, fork this repository, put the theme in your fork as
`themes/<your-theme>/theme.json`, check it and regenerate the car files:

```bash
npm run themes:validate
```

```bash
npx tsx tools/build/build-mgu-themes.ts
```

Then commit, push, and add your fork in the Store instead of `ALMSTRA/idv7lol`.

On the car, the 12 V battery is not read yet and shows dashes; the fuel level and range come from
the cluster and the engine unit (read on the X4 M). Opacity animations don't play there either.
The current list of known limits is in the deployment guide.

## How it works

A theme is a JSON file (`themes/<id>/theme.json`) with a list of components. Each one reads a
signal such as `engine.rpm` and takes its colours from the theme's palette. The Studio edits that
file and draws it on a canvas. For the car, the compiler turns the same file into one small GLSL
ES 1.00 shader layer per piece (the renderer allows 64 per app), a glyph atlas for text, and data
for a Node 8 app. That app reads vehicle signals over SOME/IP and feeds them to `cluster-render`,
which passes the scene to the cluster's own RAMSES renderer. Turning the app off removes the
layers, and the factory cluster comes back.

## Docs

- [Architecture](docs/architecture/ARCHITECTURE.md) and [renderer notes](docs/architecture/RENDERER.md)
- [Making themes](docs/developer/THEME_DEVELOPMENT.md), [components](docs/developer/COMPONENT_API.md)
  and [signals](docs/developer/SIGNALS.md)
- [Building](docs/developer/BUILD.md), [installing on the car](docs/user/DEPLOYMENT.md),
  [compatibility](docs/compatibility/COMPATIBILITY.md) and
  [troubleshooting](docs/troubleshooting/TROUBLESHOOTING.md)
- [Project status](docs/PROJECT_STATUS.md) and [changelog](CHANGELOG.md)

## License and contributing

GPL-3.0-or-later. Third-party parts keep their own licences, listed in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Contributions are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md). Ask questions in GitHub
Discussions. Report security problems privately as described in [SECURITY.md](SECURITY.md).

## Credits

idv7lol is made by [@1vs1m88](https://www.instagram.com/1vs1m88/) on Instagram: say hi there,
or show what your cluster looks like.

It is built on top of other people's open-source work. Thank you to all of them.

- **[eroobeeroo/idrive7-cluster-info](https://github.com/eroobeeroo/idrive7-cluster-info)**:
  Cluster Layouts proved that a fully custom layout works on the KOMBI, and it is the project this
  one started from. Its twelve layouts are included as free templates, converted to idv7lol's format
  (GPL-3.0-or-later, see [themes/community/README.md](themes/community/README.md)).
- **[FDX100/KB](https://github.com/FDX100/KB)**: KurdBimmer Themes, by
  [FDX100](https://github.com/FDX100). Twenty-four of its cluster themes are included as free templates,
  converted to idv7lol's format (MIT, see [themes/community/README.md](themes/community/README.md)).
- The authors of the other community themes, among them vucko-adv, jsbaughman, alexarghir98, Wusijied,
  MatchMyRide, Jitters0, supercrossed, samagotia, Marko DEV, kittu5523, useryusuf869, james10424, Adam (pinguinooo), AnamRaz,
  wswaileh, tkdwns75757272-debug, sprof1k, Drake1804, nbaltic3, Razvan-713 and Raslin777:
  each theme carries its author and licence, and the same page links every project.
- **[cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps)**:
  the app kit and GPU renderer. The kit is included in `kit/` under the MIT licence.
- **[robertnisipeanu/idrive-apps](https://github.com/robertnisipeanu/idrive-apps)**:
  `cluster-render`, the service that draws on the cluster. Its client is included under MPL-2.0.
- **[robertnisipeanu/mgu-store](https://github.com/robertnisipeanu/mgu-store)**: the Store that
  installs apps on the head unit.
- **[Barlow](https://github.com/jpt/barlow)** by Jeremy Tribby (SIL Open Font License) for the
  cluster font, and **[Lucide](https://lucide.dev)** (ISC) for the editor's icons.

Full licence details are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

### Made with Claude Code

[Claude Code](https://claude.com/claude-code) measured its own share from its session logs on
2026-11-11: about **80%** of the code and docs match lines it wrote (60% counting the themes'
data files, which scripts and the Studio produce). The rest is the author's own work, or was
reformatted or generated afterwards. Vendored code (`kit/`, the renderer client) and generated
files are left out of the count.

<p align="center"><img src="docs/assets/claude-code.gif" alt="A Claude Code session working on idv7lol: segmenting the rev arc on the car and running the tests" width="600"></p>

And the tokens it took to get here:

<p align="center"><img src="https://gifdb.com/images/thumbnail/spongebob-fire-gif-h4xrvu291i9tohcs.gif" alt="SpongeBob in front of a fire" width="320"></p>
