# Community themes

Layouts shared by people who use idv7lol, plus the converted Cluster Layouts, KurdBimmer
Themes and other MGU projects below. To share one,
see "Sharing a layout" in [CONTRIBUTING.md](../../CONTRIBUTING.md). Every folder here shows up in
the Studio's welcome window as a template; each shared theme carries its author and licence.

## Cluster Layouts conversions

Hand conversions of the twelve cluster layouts from
[eroobeeroo/idrive7-cluster-info](https://github.com/eroobeeroo/idrive7-cluster-info)
(`apps/cluster_layouts/`) to idv7lol's declarative theme format: seven from Cluster Layouts
0.13.2, and `gt3`, `pulse`, `sport`, `m-cluster` and `classic-m-cluster` from Cluster Layouts
0.27.2 (commit 637223f, 10 November 2026), the last version published under GPL-3.0-or-later.
Upstream's later versions are under PolyForm Noncommercial and nothing was taken from them.

## Licence and attribution

- Original layouts: Copyright (C) 2026 eroobeeroo, GPL-3.0-or-later. These conversions are
  derived works and stay under GPL-3.0-or-later; see the repository's `LICENSE`.
- Upstream's own Cluster Layouts notice also covers its MIT-licensed kit, the MPL-2.0 cluster
  render client and its Barlow font atlases. None of those were copied here: only the arrangement,
  proportions, colours and readouts of the layouts were taken over, and no upstream shader,
  JavaScript, font or image is included.
- Each theme's `author` and `description` credit upstream. Upstream's on-cluster credit mark
  (drawn by its own engine) has no equivalent in this format and is not reproduced.

## KurdBimmer Themes conversions

The other twenty-four folders that start with `kb-` (`kb-mdials` is listed further down) are hand conversions of the cluster themes in
[FDX100/KB](https://github.com/FDX100/KB) (`apps/kurdbimmer_themes/`, KurdBimmer Themes 0.20.5,
Luxe from 0.23.0, six more from 0.35.0 and Navi from 0.38.0, commit e675a4d), made by
[FDX100](https://github.com/FDX100): Navi, Apex,
Alpina, Concept, Live Cockpit, Eco, Classic, Classic Map, Night Drive, M Digital, Blue Dials,
ePower, Digital Rain, Neon City, Glass, E46 M3, Hybrid, Luxe, Arc Digital, Cream, Dewdrop, Radar,
Radar Red and Starlight.

- Original themes: Copyright (c) 2026 FDX100, MIT (the repository also names bimmer-lab, whose
  Cluster Themes app it is built on). The conversions keep the MIT licence, and each theme's
  `author` and `description` credit FDX100.
- Only the arrangement, proportions, colours and readouts were taken over, from the theme
  pictures and layout files. No upstream shader, JavaScript, font or image is included.
- Upstream says of itself that it was not yet tried on a real car; neither were these.

What differs from upstream, all of them but Navi (see its own bullet):

- Upstream draws each theme with its own shader over the whole 1920x720 panel. Here every theme
  is redrawn with this format's gauges, bars, texts and shapes at 0.66 of its size, at the left of
  the panel (x 88 to 1355, y 150 to 625), so that nothing sits under the cowl, the gear bracket,
  the eDrive box or the bottom strip. Clock, range and outside temperature are in a column right
  of the gear bracket instead of along the bottom.
- Chevron and curved scales (Alpina, Live Cockpit, M Digital) are straight segmented bars; the
  curved gauges of Concept are arcs of a circle.
- No wordmarks or brand stripes: the ALPINA wordmark, the M stripe and the texts on the E46 M3
  dial faces are left out. The names of the themes are FDX100's.
- Shader effects have no equivalent: the falling glyphs of Digital Rain are still columns, the
  skyline of Neon City is a few plain towers without windows, the hatched bands, glass shine and
  glowing floors are plain fills and lines, the analog clock of ePower is a digital one.
- The Waze map window, the per-drive-mode theme choice, the shift lights, the G-meter, the alerts
  and the Kurdish (Sorani) settings pages belong to upstream's app and are not part of a theme.
- Units are fixed to km/h, °C and bar. The gear shows the gear or the selector position, not both
  (`D3` reads `3`).
- The E46 M3 display is orange figures on a dark panel, not dark figures on orange, to stay
  legible against the layout's background check.
- Eco's "POWER %" reads the engine load; ePower's right dial reads the battery power in kW with
  the charge sector above it, and Hybrid and ePower target the `phev` profile.
- Luxe: the right dial reads the battery power in kW (upstream: the car's power meter in %); its
  charging view (charge power, time to full) and the badge spot with your own logo are left out,
  having no catalog signal or no equivalent in a theme; the analog clock is a digital one.
- Arc Digital: the rev scale is even from 0 to 9 (upstream spaces its numbers unevenly), the speed
  is in the display font without the dim ghost digits, and the ABS lamp is left out.
- Cream: numerals stand upright in a sans face instead of turning along the arc in a serif one;
  the headlamp icons are left out. Its layout background is the cream of the faces, under a dark
  panel, so that the dark readings pass the contrast check.
- Dewdrop: the drops are four rings of square beads, the outer one lit by the revs; the music
  disc, title and progress have no signal and are left out. The slanted glass is made of two wide
  gauge tracks and two rectangles.
- Radar and Radar Red: upright numerals, a plain dark sector in place of the halftone behind the
  needle, a circular arc for the neon one, and the headlamps as a few plain strokes with no glow.
- Starlight: the rev numbers are a bar's own, evenly spaced and all white; the curtain of light is
  a leaned gradient with no dust; twelve still dots for the sky. Its power bar reads the engine
  power over 0 to 300 kW.
- In these six the badge spot, the M stripes and model badges are left out, like every wordmark.
- Navi (`kb-navi`) is laid out across the whole panel, not at 0.66 at its left: the map is
  idv7lol's map window, a plain graphite card while no map shows (upstream shows what is playing
  there; the catalog has no media signals); the speed arc is 0.9 of upstream's size and lower, so
  it clears the cowl and the strip, and its red fill is stacked bands with a glowing head, without
  the running light; the speed is in the car font's one weight, not thin; the fuel and tyre cards
  stand above and below the car's own gear display; the page dots, the bottom strip and the model
  badge are left out. Upstream's M Dials, drawn after a photo of a BMW model's cluster, is not
  converted.

## Cluster Themes conversions

Nine folders that start with `ct-` (Notte and Pista are further down), Apex II, Veloce, Circuit, Aero, Vetro, Hexa, Giallo, Rosso and Viaggio, are hand
conversions of cluster themes of Cluster Themes in
[jsbaughman/apps](https://github.com/jsbaughman/apps), a fork of bimmer-lab/apps: the first five
from 0.26.0 (commit a7d7168, 24 November 2026), Hexa from 0.30.2 (commit 6d4e7fc, 28 November
2026), Giallo from 0.31.5 (commit ed16d02, 30 November 2026), Rosso and Viaggio from 0.33.2 (commit
ba150e0, 3 December 2026).

- Original themes: Copyright (c) 2026 bimmer-lab, MIT. The conversions keep the MIT licence. They
  are listed as community themes; this section and `THIRD_PARTY_NOTICES.md` carry the notice.
- Only the arrangement, proportions, colours and readouts were taken over, from the layout files,
  their generators and the two pictures upstream has. No upstream shader, JavaScript, font or
  image is included, and nothing of upstream was run.
- Not tested in a vehicle.

What differs from upstream, all nine: one font, so no italics and a solid gear where upstream's is
hollow; no bottom row of clock, range and outside temperature, where the car's own strip shows;
dials and arcs made smaller or moved so that nothing sits under the cowl, the gear bracket, the
eDrive box or the strip; no tyre temperatures (the signal catalog has none); drawn in km/h, °C and
bar and converted by the car app's Units setting; upstream's settings (backgrounds, tach response,
picks of readings, the shift light, the Waze window) belong to its app and only the defaults are
drawn.

- Apex II (`ct-apex`, upstream "Apex"; another Apex is already here): upstream's smaller dial for
  cars with the driver camera; a power readout and two rows of g where upstream has a G-meter; the
  backdrop is two red fades, without carbon.
- Veloce (`ct-veloce`): the arc is part of a circle, not of an ellipse, and smaller, so it ends
  left of the gear bracket; no needle across the tiles; the two right-hand scales are stacked
  right of the bracket.
- Circuit (`ct-circuit`): the right dial keeps its bezel and face, empty at the gear bracket,
  with the tyre pressures under it; boost reads 0 to 3 bar; Yellow and Blue dials are palettes.
- Aero (`ct-aero`): the rev rail is straight, with the revs as the end of a white line, not a
  blade; the car and the tyres are smaller, under the gear bracket; clock and outside temperature
  are at the top of the side panels.
- Vetro (`ct-vetro`): the tyre panel has no car, its four boxes stand around the gear bracket; no
  glass sheen, needle glow or shift flash; Red and Yellow dials are palettes.
- Hexa (`ct-hexa`): the arc is about three quarters of upstream's size, so it ends left of the
  gear bracket; the drive mode stands over that bracket, power and torque right of it and the fuel
  under it, where upstream stacks them along the arc; the floor is flat, not seen from above; no
  needle, peak mark or shift light on the arc, no tick bars for power and torque, no HV battery
  panel and no map window; warnings colour the reading, not the panel's frame.
- Giallo (`ct-giallo`; the bundled IDV7LOL Giallo is another theme): everything is about three
  quarters of upstream's size and the pods stand apart from the rev counter, where upstream's
  dial overlaps them; the right pod is centred on the car's own gear display, with the tyre
  pressures round it and no car or wheels drawn; the gauges are in the left pod, where upstream
  has what is playing or the Waze map (the signal catalog has no media); the spotlight background
  only, without carbon; the hood is lit in grey, not in the face's colour; no stripes at the
  band's end, no shift light, no HV battery bar; Red, Silver and Gunmetal dials are palettes.
- Rosso (`ct-rosso`): the rev counter is 0.8 of upstream's size so it fits between the cowl and
  the strip; the four bars stand two above and two under the car's own gear display, without
  held-peak marks; where upstream shows what is playing, the left panel shows the average
  consumption, the trip and the odometer; the gear does not slide on a change, the glow does not
  turn white or flash near the shift point, the carbon does not brighten with the revs and the
  arcs do not pulse; Red and Grey carbon are palettes, with no plain background.
- Viaggio (`ct-viaggio`): the map is a window between the cowl and the strip, left of the gear
  bracket, fading into the dark backdrop; the rev counter is a little smaller and higher; no turn
  card (the catalog has no turn-by-turn signal): the clock and the outside temperature stand above
  the gear display at all times; no separate layout while no map shows; the bar reads boost, oil,
  coolant and range; the five faces are palettes, without the night tint.

## Status

Validated and compiled with the theme compiler CLI and rendered with the Studio engine
locally. Nothing here has been tested in a vehicle.

## What differs from upstream, all themes

- No custom shaders in this format: no satin bezels or radial face shading (faces are two-stop
  linear gradients), no glow on text, no needle shadows or glass reflections. Glows remain only on
  gauge arcs and bars.
- Only upstream's full-screen layout is converted. Its map-centre and stock-centre variants, the
  M-car adaptations and the Settings pages have no equivalent.
- Upstream swaps electric readings for engine ones on non-hybrid cars (a setting). These themes
  target the `phev` profile, so on a combustion car the electric readouts show dashes.
- Units are fixed to km/h and °C (upstream's default is mph and °F, switchable).
- Fuel range is bound to `vehicle.range` (the catalog's remaining range), which is not strictly
  fuel only on a hybrid.
- Numerals past the redline stay in the normal colour; gauge numerals cannot change colour by zone.
- Engine-speed text is not rounded to 50 rpm as upstream does.
- `D4` is drawn as a mode letter plus the gear number (four layers). A bare `D` from the car reads
  `D` even in Sport (`S`) mode.
- Palettes follow `drive.mode` only; upstream's look also followed the selector (S/M) and hybrid
  electric mode.

## Per layout

### analog-sport

- Dials are 476 px across instead of 520 and sit a little lower and further right: the validator
  checks each gauge's bounding square against the glass corners and telltale strip.
- Speedometer numerals every 40 km/h instead of 20, to stay legible at that size.
- Power meter arcs are kept, but their tick numerals are small and the `kW` label moved down.

### digital-round

- Same dial size change as analog-sport; numerals every 40 km/h.
- The lit value arc is a second gauge inside the tick ring, because a single gauge draws its band
  outside its ticks.

### retro

- Same dial size change; numerals every 40 km/h.
- The economy gauge always reads battery power (upstream shows boost on combustion cars).

### digital-dash

- The two-minute trend lines (sparklines) are omitted: there is no such component.
- Tile icons are omitted: the built-in icons do not match, and the layer budget is full (48).
- The xDrive split is omitted: no catalog signal.
- `BOOST` does not read `OFF` with the engine off; it shows the signal's fallback.
- The battery power bar is split into regeneration (left) and drawing (right) bars, since one bar
  cannot fill from zero in both directions.

### modern-wide

- The two long arcs of 520 px radius are straight segmented vertical bars: no square box of that
  size can avoid the glass corners, cowl, gear bracket and eDrive box. They keep upstream's vertical
  extent, segments and glow, but not the curve.
- Numerals of the left bar sit to its right (`gauge.bar` only draws labels on that side).

### freedom

- The waving flag is static: seven red stripes on a grey field and a navy canton.
- Stars are rows of `*` text, kept clear of the glass corner.
- The eagles and fireworks are omitted (upstream's shaders; no images used).
- The tach arc has a 260 px radius over about 200 degrees instead of 520 px over 110: the larger
  box would cross the telltale strip and gear bracket.
- The xDrive split is omitted: no catalog signal.

### track

- The 0-60 timer and the drive's peak power tiles are omitted: both are values upstream computes
  in its app, with no catalog signal. The space below the speed stays empty.
- The xDrive split is omitted: no catalog signal.

### gt3

- Converted from upstream commit 637223f (Cluster Layouts 0.27.2), the last one under
  GPL-3.0-or-later.
- The right-hand tiles sit right of the gear bracket (x 1672-1900) and are 228 px wide instead
  of 290; upstream's stand on the gear bracket.
- The last-shift tile and its grade (EARLY, SPOT ON, LATE...) are omitted: upstream scores each
  upshift in its app, with no catalog signal. The shift lights use a fixed 4000-6700 rpm window
  instead of upstream's oil-temperature-dependent shift point.
- Tyre temperatures are omitted (no catalog signal); pressures are shown in bar.
- Battery power is always green; upstream turns it green only while regenerating.

### pulse

- Converted from upstream commit 637223f. Upstream's full-screen variant (clock and outside
  temperature in the top corners, drive mode under the cowl) with the bottom row of readings of its
  strip variant, which the picture shows.
- `ENGINE RPM` moved left (x 1220-1400) to clear the gear bracket.
- Power is always green; upstream turns it green only while regenerating.

### sport

- Converted from upstream commit 637223f.
- The slanted speed and rev brackets are straight segmented vertical bars, and their numerals are
  linear (0-280 km/h, 0-7) instead of upstream's stretched low end. The rev scale starts below
  the eDrive box and right of the gear bracket, so it is shorter than the speed scale.
- The ePower scale that replaces the rev numerals on electricity alone is omitted.
- The cruise control icon is omitted; its set speed shows in green while it holds.
- The oil gauge reads 50-150 °C and sits lower, below the gear bracket.
- The clock, range and outside temperature sit in the middle above the bottom bar, since upstream
  puts them on the car's own strip.
- The bottom bar's power half reads 0-100 kW of battery power; regeneration is not drawn.

### m-cluster

- Converted from upstream commit 637223f (layout "M"). Only its full-screen centre; the map window
  variant and the M-car box placements are omitted.
- The curved blades are straight segmented vertical bars bound to engine speed (0-8000, lit red
  from 7000). The right blade's numerals are separate texts on its inner side; it does not switch
  to battery power on electricity alone.
- The right card is split into two cards, above and below the gear bracket: battery power above
  (regeneration as a separate green bar left of its 0, 33 kW, the draw to a fixed 100 kW), battery
  temperature below.
- Icons are replaced by text names (WATER, OIL, POWER, BATTERY, FUEL, CHARGE).
- The drive-logic bars beside the gear and the gearbox-oil and boost/torque variants for
  combustion cars are omitted; the drive mode sits where upstream's stripes were.
- Readings past their red zone keep the normal colour (upstream turns them red).

### classic-m-cluster

- Converted from upstream commit 637223f (layout "Classic M"). Named "Classic Cluster".
- Dials are 476 px across and the whole group sits left (x 88-1358), so the tach clears the gear
  bracket; the right of the screen stays empty.
- Speed scale 0-330 km/h with numerals every 30, as upstream's km/h scale.
- The tach does not switch to battery power on electricity alone; the amber display always shows
  battery power, gear, speed and charge (upstream shows boost and coolant on combustion cars).
- The ring's glow and the needles' glow are omitted; the ring is a flat light-blue track.
- The sport palette (warm ring, red-orange display) is new; upstream has one look.

## Conversions from other MGU projects

Hand conversions made on 5 December 2026 from the pictures, layout data and positions of these
projects. Only arrangement, proportions, colours and readouts were taken over; no upstream shader,
JavaScript, font or image is included, and no upstream code was run. BMW's own fonts are replaced
by Barlow. Readings the car does not report to idv7lol (navigation, media, per-system drive setup,
ACC gap, peak values, 0-100 timers) are left out or replaced; each theme's description says what
it shows.

| Folders                                                                              | Source                                                                                                                                                                                                         | Licence of the conversion |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| `bl-vector`, `bl-rally`, `bl-drag`, `bl-retro80s`, `bl-m`, `bl-mview`, `bl-sport`    | [bimmer-lab/apps](https://github.com/bimmer-lab/apps) Cluster Themes, commit bfecc14, Copyright (c) 2026 bimmer-lab                                                                                            | MIT                       |
| `ad-e36`, `ad-e36-eu`                                                                | [aidac/apps](https://github.com/aidac/apps), a fork of bimmer-lab/apps, commit 60c0e8a                                                                                                                         | MIT                       |
| `jm-sport`                                                                           | [james10424/idrive7-custom](https://github.com/james10424/idrive7-custom) Custom Cluster, commit 6514d38                                                                                                       | MIT                       |
| `kb-mdials`                                                                          | [FDX100/KB](https://github.com/FDX100/KB) (the M5 layout), commit e675a4d                                                                                                                                      | MIT                       |
| `ac-m-cluster`                                                                       | [Acmilangr365/idrive7-apps](https://github.com/Acmilangr365/idrive7-apps) `apps/mcluster`, commit 9a290bd, Copyright (c) 2026 cauliflowermossgrape; rebuilt from the widget positions, upstream has no picture | MIT                       |
| `vz-performance`, `vz-performance-comfort`, `vz-three-dial`, `vz-three-dial-comfort` | [Vizualyse/idrive-apps](https://github.com/Vizualyse/idrive-apps) Performance 1 and Three-dial 2 with their Comfort versions, commit 9766d42                                                                   | GPL-3.0-or-later          |
| `hy-cockpit-plus`                                                                    | [Hyperionism/idrive7-cockpit-plus](https://github.com/Hyperionism/idrive7-cockpit-plus), commit bae7cef; an overlay upstream, redrawn as a whole panel                                                         | GPL-3.0-only              |
| `cz-cluster-plus`                                                                    | [chyiz/idrive7-cluster-plus](https://github.com/chyiz/idrive7-cluster-plus), commit f61aaf1; an overlay upstream, redrawn as a whole panel                                                                     | GPL-3.0-only              |

Several of these follow the look of BMW clusters (M stripes, M gear lettering, E36 faces). They are
drawn with idv7lol's own shapes and fonts; no BMW logo or font file is included.

## Themes added on 15 December 2026

Forty-one themes, kept as close to their originals as this format allows. Unlike the conversions
above, most of these **include their project's artwork**: its own pictures, or pictures drawn again
from its shaders and layout numbers. No upstream code was run. Each theme's `author`, `license` and
`description` say whose it is and what changed; the MIT notice is in
[LICENSES/MIT-community-themes.txt](../../LICENSES/MIT-community-themes.txt).

| Folders                                                                                                | Source                                                                                                                                                                                                                                                       | Licence      |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------ |
| `g12-arrowhead-serif`, `g12-chicane`, `g12-code-rain`                                                  | [Raslin777/Cluster-Github-Themes](https://github.com/Raslin777/Cluster-Github-Themes), commit b8ae796, already in idv7lol's format: copied with no change                                                                                                    | CC-BY-4.0    |
| `ct-notte`, `ct-pista`                                                                                 | [jsbaughman/apps](https://github.com/jsbaughman/apps) Cluster Themes, commit da7b579                                                                                                                                                                         | MIT          |
| `zg-apex`, `zg-concours`, `zg-corsa`, `zg-dark-moon`, `zg-ember`, `zg-horizon`, `zg-vfd`, `zg-vintage` | [vucko-adv/apps](https://github.com/vucko-adv/apps) Zeiger, commit 18b9c59; `zg-apex` and `zg-vintage` f84d08b; `zg-horizon`, `zg-concours` and `zg-vfd` fa2686c                                                                                             | MIT          |
| `aa-apex`, `aa-artifact`, `aa-bumerang`, `aa-curved`, `aa-lame`                                        | [alexarghir98/AAR](https://github.com/alexarghir98/AAR) Cluster Themes, commit 4c7fa7c                                                                                                                                                                       | MIT          |
| `wu-id8sport`, `wu-mclassic`, `wu-runway`, `wu-shak`                                                   | [Wusijied/apps](https://github.com/Wusijied/apps) Cluster Themes, commit 2884d85; the first two after [sargsyanvlad/neskuchno](https://github.com/sargsyanvlad/neskuchno), Shak after [ShakHybridLab/apps](https://github.com/ShakHybridLab/apps) (both MIT) | GPL-3.0-only |
| `mr-five`, `mr-hyper`, `mr-roadster`, `mr-supercar`                                                    | [MatchMyRide/idrive7-cluster-themes](https://github.com/MatchMyRide/idrive7-cluster-themes), commit 5b70bc5                                                                                                                                                  | MIT          |
| `ji-highway`, `ji-s58-race`                                                                            | [Jitters0/JittersCluster](https://github.com/Jitters0/JittersCluster), commit 4603a1d                                                                                                                                                                        | MIT          |
| `sc-artura`, `sc-artura-sport`                                                                         | [supercrossed/artura-cluster](https://github.com/supercrossed/artura-cluster), commit 7347a9a                                                                                                                                                                | MIT          |
| `sa-our-m4`                                                                                            | [samagotia/idrive7](https://github.com/samagotia/idrive7) F8X, commit effcb87                                                                                                                                                                                | MIT          |
| `tj-e39-m5`                                                                                            | [markoni1408/mgu-e39-m5-cluster](https://github.com/markoni1408/mgu-e39-m5-cluster) by Marko DEV, as kept in [tjmodsss/tjm-apps](https://github.com/tjmodsss/tjm-apps), commit 397d1c5                                                                       | MIT          |
| `kt-fighter`, `kt-glass`, `kt-neon`, `kt-sixpack`                                                      | [kittu5523/id7-cluster](https://github.com/kittu5523/id7-cluster) Kluster, commit 1331262                                                                                                                                                                    | MIT          |
| `yu-chrome`, `yu-karte`, `yu-klassik`, `yu-lambo`, `yu-synthwave`                                      | [useryusuf869/apps](https://github.com/useryusuf869/apps) Yusuf Dash, commit 7c8e49d                                                                                                                                                                         | MIT          |

What changed to make them work here, in all but the three `g12-*`:

- Live numbers and texts are in Barlow, the car app's font. Numerals and words that are part of a
  picture keep the original lettering, so they do not follow the units or the language setting.
- A reading that would sit on the gear bracket, the eDrive box, the cowl or the glass corners was
  moved by as little as clears it. Dials and artwork that cross those zones upstream still do, which
  the validator reports as warnings.
- What the signal catalog does not have is left out: what is playing, turn directions, the weather,
  tyre temperatures, average speed, peak marks. So are shader animations (flashes, start-up shows).
- BMW and M emblems and model badges are left out. So are photos whose source gives no licence:
  Ember uses its project's own Sunrise backdrop.
- The speed limit of `zg-apex`, `zg-corsa`, `zg-ember`, `zg-horizon`, `zg-vfd` and `zg-vintage` needs
  car app 0.2.37 and a car that reads signs.

None of them has been tested in a vehicle.

## Themes added on 22 December 2026

Nine themes made the same way, with their project's artwork.

| Folders                           | Source                                                                                                                   | Licence      |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------ |
| `sc-720s`, `sc-senna`, `sc-750s`  | [supercrossed/artura-cluster](https://github.com/supercrossed/artura-cluster), commit 8927d26                            | MIT          |
| `sz-horology`, `sz-horology-dark` | [SzymonStach19/horology-cluster](https://github.com/SzymonStach19/horology-cluster) by Adam (pinguinooo), commit 0847e97 | MIT          |
| `wu-cavallino`, `wu-sportnav`     | [Wusijied/apps](https://github.com/Wusijied/apps) Cluster Themes, commit 14e5495; `wu-sportnav` a2695d1                  | GPL-3.0-only |
| `jm-phantom`, `jm-grand-national` | [james10424/idrive7-custom](https://github.com/james10424/idrive7-custom), commit 0f598af; `jm-phantom` 54bc8e2          | MIT          |

What changed, besides the points above:

- The three Artura looks have no tyre temperatures, turn arrows or trip time (no signal), and one palette
  each. The power bar and the drive mode moved up, out of the car's bottom strip.
- Horology shows the electric motor's power in kW instead of a percentage. Its background covers
  the car's gear window at the bottom (x 1374 to 1480), which its author keeps clear because a black
  box showed there; the car app leaves the bottom strip to the car unless told otherwise.
- Sport Nav has a map window where the original draws streets of its own.
- Cavallino leaves out the average speed and the media and map pages.
- Phantom has no reading of the car's peak power: its power reserve takes 285 kW as full.
- Grand National's speed scale is in mph, as in the original. Its door and brake lamps are left out, so
  nothing looks like a factory warning.

None of them has been tested in a vehicle.

## Themes added on 31 December 2026

Eight themes made the same way.

| Folders             | Source                                                                                                      | Licence          |
| ------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------- |
| `zg-e39`, `zg-mapa` | [vucko-adv/apps](https://github.com/vucko-adv/apps) Zeiger, commit fa2686c                                  | MIT              |
| `ar-m8`, `ar-r8`    | [AnamRaz/m340i-id7-beta](https://github.com/AnamRaz/m340i-id7-beta), commit fc67a59                         | MIT              |
| `ws-330e-m`         | [wswaileh/330e-m-cluster](https://github.com/wswaileh/330e-m-cluster), commit 36653de                       | MIT              |
| `tk-midnight`       | [tkdwns75757272-debug/m550-midnight](https://github.com/tkdwns75757272-debug/m550-midnight), commit 950ee46 | MIT              |
| `sp-mtrack`         | [sprof1k/mtrack-oem](https://github.com/sprof1k/mtrack-oem), commit 6d8a2af                                 | MIT              |
| `dr-meridian`       | [Drake1804/meridian-cluster](https://github.com/Drake1804/meridian-cluster), commit 612cbd4                 | GPL-3.0-or-later |

What changed, besides the points above:

- E39 is the day version only and its displays use Barlow instead of dot letters. Its rev scale is uneven,
  so two needles take turns; they stay within 2° of the original.
- Mapa and Meridian show the phone's map through the car's Maps on cluster app. Meridian's welcome, media,
  calls and turn card are left out, and its bottom line (outside temperature, mileage, clock) lies in the
  strip the car app leaves to the car unless told otherwise.
- M8 and R8 leave out what is playing and the tyre temperatures, and M8 its badge. Their tyre colours
  follow the author's own pressures (2.6 bar front, 2.9 rear). R8 was compared with its layout's numbers
  only: its project has no picture of it.
- 330e M is for hybrids and uses 59 of 64 layers, so little room is left for other cluster apps. Its
  range, clock and outside temperature are higher up, clear of the bottom strip.
- Midnight keeps its Korean labels (coolant, fuel, oil, range, outside temperature). Its oil temperature
  and revs sit where some cars draw the gear.
- M Track OEM+ has no M mark, and leaves the bottom row to the car, as the original does by default. Its units
  are part of the picture.

None of them has been tested in a vehicle. The authors of 330e M, Midnight and M Track OEM+ describe
their own apps as experimental, too.

## Themes shared through the issues

As their authors sent them, under GPL-3.0-or-later unless the notes say otherwise. None has been tested in a vehicle.

| Folder            | Author and source                                                                                                                | Notes                                                                                                                                                                                                                   |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `diesel-id8-modi` | [nbaltic3](https://github.com/nbaltic3), [issue #32](https://github.com/ALMSTRA/idv7lol/issues/32), 28 December 2026             | For diesel cars, labels in German: rev counter to 6000 rpm, 60 l tank, a layout per drive mode. 59 of 64 layers, so little room is left for other cluster apps.                                                         |
| `rlab-spirit`     | [Razvan-713](https://github.com/Razvan-713) (R-LAB), [issue #33](https://github.com/ALMSTRA/idv7lol/issues/33), 29 December 2026 | MIT, as its file says. For hybrids (G20 330e / 320e): power reserve, battery and fuel; options for the dial's colour and the phone's map in the right dial. 64 of 64 layers: no room for another cluster app beside it. |
