# ModernFurby — Furby BOOM! Companion & ComAir Lab

Unofficial, open-source (GPLv3) web recreation of Hasbro's 2013 **Furby BOOM!** companion app, rebuilt from scratch in vanilla JavaScript, HTML and CSS — complete with a real-time **ComAir / ComAir Boost ultrasonic audio engine** so the app can talk to (and listen to) an original 2013 Furby Boom, or run standalone against a built-in **Virtual Furby Boom** simulator.

No frameworks, no runtime dependencies, no external image/audio downloads: every character, pattern, room, food item and sound effect is generated procedurally in SVG and Web Audio.

---

## Quick start

Note: Make sure you have git,npm and nodejs installed:
Debian/Ubuntu and derivatives: ```sudo apt install git``` && ```sudo apt install nodejs npm```
Arch Linux: ```sudo pacman -S git``` && ```sudo pacman -S nodejs npm```
Fedora: ```sudo dnf install git``` && ```sudo dnf install nodejs```
Windows (10/11+): ```winget install --id Git.Git -e --source winget``` && ```winget install -e --id OpenJS.NodeJS.LTS```
Android: install Termux-app,then ```pkg install git``` && ```pkg install nodejs```

```bash
git clone https://github.com/AvancerDev/ModernFurby/
cd ModernFurby
```

```bash
npm install
npm run dev        # http://localhost:5173
```

```bash
npm test           # 49 Vitest unit tests (packets, Boost swizzle, Goertzel DSP, game data, v2 store/economy/multi-Furbling, 180° policy)
npm run build      # static production bundle in dist/ (relative base ./ — works on any subpath)
npm run preview    # serve dist/ locally
```

### Requirements
- **Node.js ≥ 20** (tested on Node 22).
- **Browser:** Chromium, Edge, Firefox or Safari with Web Audio + `AudioWorklet` support.
- **Microphone** (for receiving Boost status packets / translator replies): browsers only grant `getUserMedia` on **`https://`** or **`http://localhost`**.

---

## Two ways to play

### 1. Physical Furby Boom (2013)
1. Turn on your Furby Boom and place it **5–15 cm** from your device, facing the speaker/microphone.
2. On the splash screen choose **SCANSIONA / SCAN** → **FURBY REALE**, or open **ComAir Lab → SCANSIONA BOOM (427)**.
3. Allow microphone access when prompted. The app transmits command **427** (status request) and listens for the 36-bit **Boost** reply on the 17 kHz / 18 kHz carriers.
4. Once a Boost packet is decoded, the app imports your Furby's **name**, **fur pattern**, **sickness flag**, **fullness**, **happiness** and **personality**.
5. Keep device volume high (~80–100%), unplug headphones (unless routing audio externally) and avoid noisy rooms. An optional **keep-alive (`#820`)** ping every 35 s keeps the Boom attentive to app commands.

> **Tip:** Hacksby's field-tested **16 ms tone + 4 ms sweep** timing profile is selected by default; you can switch to the GPLib 20 ms timing profile in **ComAir Lab** or **Settings**.

### 2. Virtual Furby Boom (no hardware needed)
Choose **USA VIRTUALE / USE VIRTUAL** on the splash screen (or in ComAir Lab).
- Every command you send in Pantry, Sickbay, Poop, Games, Naming, Eggs, etc. is **actually synthesized to PCM** and decoded back by the real Goertzel DSP pipeline (no mocked `setTimeout` state).
- The virtual Boom maintains its own fullness, happiness, illness state, personality and translator replies, and responds with authentic ComAir reply packets (e.g. personality changes `900–909`, cure reply `236 → 29`, translator `813 → random phrasebook entry`).

---

## What's inside (20 screens)

| Area | Screens | Highlights |
|---|---|---|
| **Onboarding** | Splash, Scan, Naming | Radar scan (physical 427→Boost or virtual DSP loop), dual Furbish name wheels with momentum/wheel/keyboard, Furbish meanings, 130 names (15 & 97 unselectable, like the original). |
| **Furby Care** | Home, Shower, Pantry, Sickbay X-Ray, Poop Station | Escalator room & 4 animated need tubes; shower with `TEMP` & `JET` levers + temperature dial; scrollable slanted shelf of 23 foods (free Water & Ice first, Furbucks spend confirmation before paid food) with taste/texture reactions & spitting/vomiting; X-ray skeleton revealing the 2 cure ingredients in the stomach (5 illnesses × cures, spoiled-medicine vomiting); toilet surprises & air freshener. |
| **Furblings & City** | Eggs, Incubator, Nursery, Juice Bar, Furbling Spa, Furby City | 20 single-use egg designs (1 egg + 50 F granted at every main-Furby level-up, plus ComAir egg codes & city gifts — never infinitely purchasable), rub-to-hatch incubator with crack stages, multi-Furbling Nursery with fluid ‹ › / swipe / arrow-key carousel across main Furby and all siblings, 3 Furbling needs (Play / Spa / Juice), 1–3 ingredient smoothie blender (free Water/Ice, total confirmed before blending), 3-step Spa (Wash → Pamper → Style) with personality tastes, 54-window sunset Furby City (6 towers × 9 apartments), golden blimp recall, milestone gifts at 4 / 8 / 12 residents. |
| **Mini-games** | Games menu, Hide & Seek, Furball, Singalong / Freestyle | 3×9 hot-or-cold balloon rounds (`792–797`, `805`), 5-shot power-kick Furball (`848/849/894`), 3-lane rhythm Singalong (`DOH`/`KAH`/`BOO` — tap or `A`/`S`/`D`, golden `899` Freestyle notes). |
| **ComAir Tools** | Translator, ComAir Lab + desktop ComAir Monitor | Mic-listening Furbish↔IT/EN translator (`813` query + 352-phrase searchable dictionary, tap any phrase to TX it); raw `0..1023` packet inspector with color-coded prefix/data/checksum/footer dibits and interleaved `X` sync slots; `.wav` export; acoustic speaker→mic loopback self-test; PCM→DSP virtual RX test; 15-group command catalog; live TX/RX log with raw dibits. |

On screens **≥ 1080 px wide**, the phone frame is flanked by the live **ComAir Monitor** side panel: packet structure reference, 15 real-time Goertzel magnitude bars (5 standard tones + 10 Boost carrier tones), last TX / RX summary and rolling packet log.

### Language & accessibility
- Explicit **`[IT][EN]` segmented switcher** on Splash (plus in Settings, which rebuilds the open dialog in place): `IT` always selects Italian and `EN` always selects English.
- Persistent save in `localStorage` (`modernfurby.save.v1`, schema `version: 2` with automatic in-place v1→v2 migration): live Furbucks counter (flashes green on gain / red on spend), XP/level, needs, single-use egg inventory, all hatched Furblings + active pet selection, city residents, log and audio settings. Needs decay slowly over real time (background Furblings at half rate).
- Keyboard: `Esc` closes modals / goes back; `←` / `→` switch between main Furby and Furblings on Home/Nursery (horizontal swipe on the room wall works too); `A` / `S` / `D` play the three Singalong lanes; arrow keys scroll the naming wheels.
- **Phone / tablet 180° speaker mode:** on touch-primary devices (`pointer: coarse` — phones & tablets, never desktop/laptop by default) the app flips **180°** automatically so you can hold the device upside down with its speaker pointed toward Furby. Modals, toasts, safe-area insets, wall swipes, shelf drags, naming wheels and shower levers all follow the flipped orientation. Tap **`⟲180°`** on Splash or toggle **Ruota 180°** in Pause/Settings to flip upright anytime (`settings.upsideDown: 'auto' | 'on' | 'off'`).
- Honors `prefers-reduced-motion`.

---

## Documentation
- [`docs/COMAIR-PROTOCOL.md`](docs/COMAIR-PROTOCOL.md) — bit-level ComAir packet format, checksums, Hacksby vs GPLib timing, Boost 36-bit framing & field swizzle, Goertzel DSP and AudioWorklet design.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — module map, state store, half-duplex session orchestrator, virtual Boom simulator, router/lifecycle and procedural art.
- [`docs/COMMANDS-AND-GAMEPLAY.md`](docs/COMMANDS-AND-GAMEPLAY.md) — command ranges used by each screen, naming math, personality forcing, food & medicine rules, egg unlocks and city gifts.

---

## Credits, research & licensing

This is an independent fan preservation/recreation project. **Furby** and **Furby BOOM!** are trademarks of Hasbro, Inc. This project is not affiliated with, endorsed by, or sponsored by Hasbro. All UI art, characters and audio in this repository are original procedural re-implementations; no assets were ripped from the original app.

Protocol reverse-engineering & data research drew on the open-source Furby community:
- [iafan/Hacksby](https://github.com/iafan/Hacksby) (MIT) — ComAir 16 ms + 4 ms sweep timing, 17.5 kHz sync slot interleaving, command table & 352-phrase Furbish dictionary.
- [bbbenji/furbys_playroom](https://github.com/bbbenji/furbys_playroom) (MIT) — interactive protocol notes.
- [BlueSyncLine/furbycomm](https://github.com/BlueSyncLine/furbycomm) & **furbycmd2 / GPLib** — ComAir Boost 36-bit framing, bit-field swizzle, dual-carrier (17 kHz / 18 kHz) tone sets and Δf = 100 Hz spacing.

Fonts bundled locally under the **SIL Open Font License 1.1** (see `public/licenses/`):
- **Amatic SC** (Vernon Adams / Cyreal / Sorkin Type)
- **Nunito** (Vernon Adams / Cyreal / The Nunito Project Authors)

Source code is licensed under **GPL-3.0-only** — see [`LICENSE`](LICENSE).
