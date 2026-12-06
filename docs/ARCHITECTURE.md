# ModernFurby Architecture

Zero runtime dependencies. Built with Vite 8 (`base: './'`) so the static `dist/` output works from any subpath (GitHub Pages, local folder server, sandbox proxy). All fonts are bundled locally from `src/assets/fonts/` and hashed by Vite.

## Module map

```
index.html                      # #app-stage > #phone-frame (#screen-root, #modal-root) + #comair-side-panel
public/
  comair-worklet.js             # Off-thread 15-bin Goertzel AudioWorklet ('comair-dsp', loaded via document.baseURI)
  favicon.svg
  licenses/                     # SIL OFL 1.1 copies for Amatic SC & Nunito
src/
  main.js                       # 20-route hash router, cleanup stack, Esc/modal routing, audio unlock,
                                # language re-mount, 45 s needs decay, desktop 15-bar Goertzel monitor
  comair/
    constants.js                # Standard & Boost frequency tables, Hacksby / GPLib timing profiles
    checksums.js                # 4-bit ComAir checksum & Boost parity helpers
    packet.js                   # encodeCommand(cmd) -> P1/P2 12-dibit packets, interleaveSync()
    boost.js                    # 36-bit Boost swizzle, encode/decode & status field extraction
    goertzel.js                 # Single-bin sliding Goertzel magnitude
    synth.js                    # Phase-continuous MFSK/chirp PCM synthesis + 16-bit WAV encoder
    decoder.js                  # Main-thread streaming slot slicer & standard/Boost state machines (fed by worklet mags)
    player.js                   # Serialized Web Audio playback queue + optional keep-alive (#820 / 35 s)
    receiver.js                 # getUserMedia -> AudioWorklet('comair-dsp') 15-bin Goertzel -> decoder (ScriptProcessor fallback)
    session.js                  # Half-duplex TX/RX orchestrator, physical/virtual scan, UI event bus
  state/
    store.js                    # Reactive persistent state (modernfurby.save.v1), debounced writes, IT/EN tr()
    virtual-furby.js            # Standalone Boom simulation: receives synthesized PCM via DSP, replies in PCM
  data/
    boom-data.js                # 130 Furbish names + meanings, 24 fur patterns, 6 personalities, 5 illnesses/cures
    phrasebook.js               # 352 Furbish <-> IT/EN phrases (lookupPhrase, searchPhrases)
    commands.js                 # describeCommand, 23 pantry items (free water/ice first), taste/texture tables, 20 egg unlocks, 15 catalog groups
  ui/
    art.js                      # Procedural SVG characters (LCD eyes, 24 clipped fur motifs), eggs, vector logo,
                                # HUD icons, escalator, spa lounger, golden blimp
    item-art.js                 # 64x64 thick-outline cartoon SVG library for foods, ingredients, Spa tools,
                                # toilet surprises, game props & personality faces (replaces OS emoji)
    dom.js                      # el()/svgEl() hyperscript, screenTimeout(), Web Audio SFX/notes, HUD/dock/modals,
                                # toast, floating rewards, settings modal, createFurbyAvatar()
    screens/
      splash-naming.js          # Splash, Scan, Naming
      home-care.js              # Home, Shower, Pantry, Sickbay X-Ray, Poop Station
      furbling.js               # Eggs, Incubator, Nursery, Juice Bar, Spa (+ sendFurblingToCity)
      games-city.js             # Games menu, Hide & Seek, Furball, Singalong, Furby City
      comair-screens.js         # Translator, ComAir Lab, renderLogList()
  styles/
    base.css                    # @font-face, design tokens, reset, stage + phone bezel + side panel grid
    components.css              # Chunky buttons, banners, HUD, need tubes, modals, log rows, toggles
    screens.css                 # Per-room layouts, game animations, responsive & polish passes
tests/                          # Vitest suites: packet, boost, synth-dsp, data (34 tests)
```

---

## 1. Router & screen lifecycle (`src/main.js`)

Routes are hash-addressable (`#home`, `#lab`, …):

```
splash → scan → naming → home
                         ├─ shower / pantry / sickbay / poop
                         ├─ eggs → incubator → naming → nursery → juice / spa / games / city
                         └─ translator / lab
```

Every screen exports `renderX(ctx)` where:
```js
ctx = { root, navigate, back, params, addCleanup, resetSave }
```

`addCleanup(fn)` registers teardown callbacks executed synchronously before mounting the next route:
- `unsubscribe()` from the store
- `off()` session event listeners
- `cancelAnimationFrame` / `clearInterval` / `screenTimeout`
- `avatar.destroy()` (removes per-avatar blink/mood timers)

`screenTimeout(addCleanup, fn, ms)` in `dom.js` binds `setTimeout` to screen lifetime so delayed round transitions (e.g. Hide & Seek advancing to round 2) never fire against a detached DOM. The only intentionally global `setTimeout`s are post-navigation ComAir sequences (naming `404` after entering Home, egg hatch `351/365` after entering the Incubator).

Changing language in Settings re-mounts the current route with `{ keepModal: true }` so the Settings modal stays open and switches language in place.

---

## 2. State store (`src/state/store.js`)

Single plain-object state tree (schema `version: 2`) persisted under `localStorage['modernfurby.save.v1']` (writes debounced by 120 ms; legacy v1 saves are migrated and re-persisted immediately on load):
- `version: 2, lang ('it'|'en'), onboarded, furbucks, xp (0..99), level, mode ('none'|'virtual'|'physical')`
- `furby: { nameId, patternId, personalityId, named, needs: {shower, food, toilet, health}, sick, illnessId, showerPref, lastBoostAt }`
- `eggs: { discovered: string[], inventory: Record<eggId, count>, grantCount: number, incubating: { eggId, progress, lastTick } | null }`, `lastEggGrant: { eggId, isNewDesign, level, reason, at } | null`
- `furblings: Array<{ uid, eggId, nameId, patternId, personalityId, named, needs: {play, spa, juice}, hatchedAt }>`, `activeFurblingUid: string | null`
- `city: Resident[]` (max 54), `cityGiftTier`, `crystalUnlocked`
- `settings: { profile, volume, micThreshold, keepAlive, sfx, upsideDown: 'auto' | 'on' | 'off' }`
- `connection: { micState, scanState, lastTx, lastRx }`, `log: LogEntry[]` (capped rolling buffer)

`update(mutator)` deep-clones state, runs the mutation, accepts only a full-state object as replacement (helper return values from concise arrow mutators can never clobber state), notifies subscribers and schedules persistence. `deepMerge` preserves dynamic saved keys (such as per-egg `inventory` counts) while filling new defaults. `addXp()` loops over each crossed 100-XP threshold (`xp -= 100; level += 1; furbucks += 50; grantEggToken()`); `trySpendFurbucks(cost)` deducts atomically or leaves the balance untouched. `subscribe(fn)` returns an `unsubscribe` function. `tr(it, en)` (or `tr(bilingualObject)`) selects the active locale.

---

## 3. Session orchestrator & Virtual Furby (`src/comair/session.js`, `src/state/virtual-furby.js`)

`session.send(command, { animate })`:
1. Resolves/creates the `AudioContext` on first user gesture (`session.unlock()`).
2. Appends a `tx` entry to the log and sets `connection.lastTx`, emits `tx-start` / `ui-reaction`.
3. Mutes RX decoding (unless `loopbackEnabled`) to reject speaker echo.
4. Synthesizes PCM via `synthesizeCommand` and queues playback on `player` (serial, never overlapping commands).
5. In `virtual` mode, feeds a copy of the synthesized PCM stream into the virtual Boom's own `ComAirDecoder`.
6. When the virtual Boom recognizes a command, it updates its internal needs/mood/personality, syncs Boost-equivalent state into `store`, and may synthesize a **reply command** (e.g. personality `900–909`, `813` → phrasebook ID). That reply PCM is decoded through the **same Goertzel decoder** and logged as `RX` — no fake UI shortcuts.

Physical Boost packets decoded by the mic receiver emit `boost-found`, populate `furby` state from the Boost fields, set `scanState = 'found'` and update `connection.lastRx`.

### UI event bus
`onSessionEvent(type, handler)` supports:
`toast`, `boost-found`, `scan-timeout`, `rx-packet`, `rx-command`, `tx-start`, `tx-end`, `ui-reaction`, `meter`, `mic-state`.

---

## 4. Procedural art & audio

- **`art.js` — `furbySvg({ patternId, mood, size, furbling, hat })`:**
  - Each of the 24 fur motifs is an inline SVG `<pattern>` clipped to a thick-outlined round body path.
  - Ears (pointed for Boom, long oval cyan/pink interiors for Furblings), hair tuft and orange feet are separate stroked shapes.
  - Faceplate + LCD eyes support moods: `normal` (pixel hearts/stars), `happy`, `love`, `sick` (green pixels + droop), `angry` (flames/brows), `dizzy`, `singing`, `eat` (open beak).
  - `createFurbyAvatar()` adds gentle idle bobbing, blinking, speech bubbles (`say(furbish, translation)`), timed mood reverts (`setMood(mood, ms)`) and pointer/rub interactions.
- **`item-art.js`:** hand-drawn 64×64 SVGs (`#120a24` outline, flat cartoon fills + highlights) so food, medicine clues inside the X-ray stomach, Spa items and game HUD icons render identically on every OS without relying on color-emoji fonts. `itemArtInner(key)` embeds shapes directly inside the X-ray SVG stomach group.
- **Audio:** all UI SFX (`tap`, `coin`, `success`, `error`, `pop`, `splash`, `flush`, `blend`, `hatch`) and the three Singalong lane tones (`DOH`/`KAH`/`BOO`) are synthesized on demand with short oscillator/envelope voices (`playSfx`, `playTone`) — zero audio asset downloads.

---

## 5. Responsive layout & preview hosting

- Below `1080px`: `#phone-frame` fills the viewport (`100dvh`, safe-area padding for iOS notches).
- At `≥1080px`: centered two-column stage — `480px` portrait phone bezel (max `900px` tall, `9:16`-ish viewport) on the left and `340px` ComAir Monitor on the right.
- Vite dev server binds `0.0.0.0:5173` with `allowedHosts: true` so reverse-proxied sandbox previews work out of the box. Browser code never hardcodes `localhost` — all fetches/worklets/fonts resolve relative to `document.baseURI`.


## 7. Phone / tablet 180° orientation (`src/ui/orientation.js`)

Native `screen.orientation.lock('portrait-secondary')` is unavailable in normal mobile browser tabs (notably iOS Safari), so upside-down mode rotates `#phone-frame` with `transform: rotate(180deg)` around its center. Because `#screen-root`, `#modal-root` and `.toast-stack` all live inside `#phone-frame`, screens, dialogs and notifications flip together; `body.is-upside-down` hides the desktop ComAir side monitor on wide tablets.
- **Policy:** `resolveUpsideDown('auto', isTouchDevice())` flips only when `(pointer: coarse)` matches (phones/tablets); desktop/laptop stays upright unless the user explicitly chooses `'on'`. Applied synchronously before the first `mount()` so there is no boot spin; manual toggles animate over 450 ms.
- **Safe areas:** `--safe-top/right/bottom/left` wrap `env(safe-area-inset-*)` and swap top↔bottom / left↔right inside `#phone-frame.is-upside-down`.
- **Gestures:** hit-testing follows CSS transforms natively, but viewport `clientX/clientY` deltas and `getBoundingClientRect()` Y ratios do not. Gesture handlers multiply deltas by `gestureSign()` (`-1` when flipped) — wall pet swipes, shelf mouse drag, naming wheels, Furby swipe-up and pantry toss — and the shower levers invert `(rect.bottom - clientY)` to `(clientY - rect.top)`.
