# Compatibility

Status words: **developed**, **tested locally**, **compiled**, **published**, **tested in
vehicle**. Only what the _Tested in vehicle_ section lists has reached that state.

## Head units

| Platform                  | Status            | Notes                                                                                                                                                 |
| ------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| BMW iDrive 7 (MGU, "ID7") | tested in vehicle | target of this project; `cluster-render` `panel` 1920×720; one car so far (see below)                                                                 |
| BMW iDrive 8 (MGU, "ID8") | not supported     | no full-cluster target on ID8: `map` 874×749, `hud`, `guide`, `widget`/`popup` (centre only); the Store won't install idv7lol there (`mguHmi` is ID7) |

The development car reports software `20w44.1-1-3`. That identifier names the head-unit
software release (I-step), **not** the renderer or the cluster. Capabilities are detected at run
time from cluster-render's `hello` (`backend`, `targets`), never assumed from that string.

## Dependencies on the head unit

| Component                                    | Minimum                           | Source                      |
| -------------------------------------------- | --------------------------------- | --------------------------- |
| MGU Store (mgu-deploy, app-privacy, updater) | mgu-deploy 0.8.27                 | robertnisipeanu/mgu-store   |
| cluster-render                               | 0.8.7 (see RENDERER.md)           | robertnisipeanu/idrive-apps |
| Node.js on the unit                          | 8.7+ (8.16.2 on current firmware) | BMW firmware                |
| Python on the unit (build from source)       | mgu-python                        | installed by the Store      |

mgu-deploy 0.8.12 makes an update run the new code (mgu-store #261) and 0.8.19 supports iDrive 7
MainApp 6.4.8, where an install restarts only that app (mgu-store #273, #294). 0.8.21 refuses,
before it changes anything and naming what is missing, an app whose manifest asks for an
interface the head unit does not have, and gives back the registry entry of any other app the
app manager dropped during an install (mgu-store #321). 0.8.23 keeps the head unit from
restarting when a program whose file an update replaced crashes, 0.8.24 frees the app user ids
that homes left behind by earlier installs kept held ("No free user Ids left"), 0.8.26 counts a
start that ends in a power cut, a reset or an early crash towards safe mode, and 0.8.27 unpacks
and checks packages in RAM, so an install writes less to the unit's storage. idv7lol requires
0.8.27, so the Store installs it first. cluster-render 0.6.3 hides a picture layer until its pixels are written, 0.6.4
and 0.6.5 handle the KOMBI removing a scene while pictures upload, 0.6.6 keeps the scene
through a warning or an open door, and 0.6.9 asks again, from fresh, for a scene the KOMBI
accepted and never finished fetching.

## Vehicle signals

See [../developer/SIGNALS.md](../developer/SIGNALS.md). Mapped on the car: engine speed,
speed, coolant and oil temperature, torque, longitudinal/lateral acceleration, gear and gearbox
programme, drive mode, boost (cars with the sport display), outside temperature, gearbox oil
(optional interface), and fuel level, fuel range, odometer and reserve warning (optional
interfaces: the cluster's `KombiIF.statusRangeTankStatus`, plus the engine unit's OBD-II PID 2F
for the percentage). Also mapped, from the car's body and display services: turn signals, beams,
rear fog light, handbrake, cruise control, DSC mode and average consumption. Since car app 0.2.37,
not tested in a vehicle yet: tyre pressures (`TPMS`, read every 10 s), the speed limit the camera
reads (`TrafficSignRecognition`; left out on a car set to miles), and, asked of the control units
only while the theme on show uses them, the 12 V voltage, intake air temperature, engine load and a
hybrid battery's charge, power and temperature (`apps/idv7lol/car_extra.js` names each source).
Not yet mapped: the electric range, the hybrid mode, oil and fuel pressure, instant consumption,
brake, steering angle, yaw rate, time signals (the clock uses the unit clock plus a UTC offset
setting).

`KombiIF.statusRangeTankStatus` as one car sent it (G05 X5 xDrive45e, I-step
`P18_23w44.2-1-3`, 69 l tank full): `fluidLevelFuelTank` 68 (litres), `fluidLevelFuelTankLeftHand`
0 and `fluidLevelFuelTankRightHand` 137 (not usable), `statusFluidLevelFuelTankSpare`
`NICHT_AKTIV`, `range` 522 (km), `mileageKilometre` (the odometer, km).

Drivetrains: the vehicle profiles `generic-ice`, `turbo-ice`, `turbo-ice-sport`, `phev`, `bev`
only affect validation and simulation; the car app reads whatever the unit provides.

## Studio

| OS             | Status                                                                                                   |
| -------------- | -------------------------------------------------------------------------------------------------------- |
| Windows 11 x64 | developed, tested locally (dev build)                                                                    |
| Windows 10 x64 | expected to work (WebView2 required), not tested                                                         |
| macOS 10.15+   | compiled in CI (universal: Apple silicon and Intel), not tested on a Mac; see `docs/user/INSTALL_MAC.md` |
| Linux          | no desktop build is provided                                                                             |

## Tested in vehicle

Record each run here: date, car (model, year, drivetrain), I-step, cluster-render version, theme,
result, issues.

| Date          | Car                               | I-step       | cluster-render | Themes                      | Result                                                                                |
| ------------- | --------------------------------- | ------------ | -------------- | --------------------------- | ------------------------------------------------------------------------------------- |
| November 2026 | X4 M Competition (F98), 2021, ICE | not recorded | not recorded   | Performance, Supercar Track | installs from the Store (Branch channel, `main`), draws, turning off restores factory |

Not checked in that run: telltales and pop-ups on top, values against the factory gauges, other
themes and palettes, USB themes, images and animations.

## Installing from the Store

Add `ALMSTRA/idv7lol` on **Branch** `main` (the Store builds the app on the head unit; tested on a
car) or on **Releases** (the `catalog` release's ready package, without BMW's SDK; not tried on a
car yet). The Tags channel builds the newest version tag (`v0.2.1` on); not tried on a car.
