# Commands & Gameplay Rules Reference

Every command ID and rule below is verified directly against `src/data/{boom-data,commands,phrasebook}.js` and the `session.send(...)` / `send(...)` calls in `src/ui/screens/*.js`. Human-readable names for any `0..1023` code come from `describeCommand(cmd)`.

---

## 1. Naming & personalities

### Name IDs (`1..130`)
The official naming screen has two wheels of 13 syllables:
```
nameId = firstWheelIndex * 10 + secondWheelIndex + 1   // indices 0..12 -> 1..13, 11..23, …, 121..133
```
IDs **15** and **97** are marked `selectable: false` in the official app and shown as unavailable in ModernFurby. Each name includes its Furbish meaning in Italian and English (e.g. `Tay-Boo` — *Masticacaramelle*, `Ah-Bay` — *Dolce coccolone*).

| Action | ComAir code(s) |
|---|---|
| Confirm name on entering Home | `896` immediately, then `404` after 1.6 s |
| Force **RockStar** (id 3, *Rockin'*) | `550` |
| Force **Kooky** (id 2, *Hyper / Iperattivo*) | `551` |
| Force **Gobbler** (id 5, *Jolly / Allegro*) | `552` |
| Force **ToughGirl** (id 1, *Feisty / Grintoso*) | `553` |
| Force **SweetBelle** (id 4, *Sweet / Dolce*) | `554` |

`900..911` are **personality reports sent by Furby to the app** (`PERSONALITY_REPORTS`, e.g. `902` = Diva, `903` = Warrior, `906` = Snuggleby) and map back to the five Boom personality families via `boomId`. Personalities also carry distinct `spaLikes` / `spaDislikes` and `foodLikes` / `foodDislikes`.

---

## 2. Furby care rooms — exact transmitted codes

| Screen | Action | ComAir code(s) |
|---|---|---|
| **Home** | Interact / tickle / poke & personality menu | `2`, `863`, `866`, plus `550..554` |
| **Shower** | Enter wash mode | `375` |
| | Temperature lever mismatch (too hot / too cold) | `729` |
| | Water toggle / spray | `733` |
| | Scrub complete (100% clean) | `731` |
| **Pantry** | Feed food | `item.command = foodCommand(flavor, texture)` (matrix below); dislike reaction family `879..889` |
| **Sickbay** | Enter / X-ray flash scan | `773` |
| | Simulate illness (test button) | `772` |
| | Mixing / cure reaction | `866`; **correct cure → `236`** (virtual Boom replies `29`); spoiled/wrong medicine → `714` |
| **Poop Station** | Sit on toilet + potty sequence | `735` then `865` |
| | Air freshener spray | `888` |

### 2.1 Food command matrix (`commands.js`)
Every pantry item maps to `foodCommand(flavorKey, textureKey) = flavor.base + flavor.offsets[textureIndex]`:

**Texture stride** (`FOOD_TEXTURES`):
`crunch` (0), `chomp` (1), `nibbles` (2), `slurp` (3), `glug` (4) — with matching eating animations `874..878`.
- Regular flavors use **`GAPPED_OFFSETS = [0, 2, 3, 4, 5]`** (`base+1` is reserved for special app actions like `351`, `357`, `375`, `381`…).
- Rejection flavors (`spitting`, `vomit`) use **`CONTIGUOUS_OFFSETS = [0, 1, 2, 3, 4]`**.

| Flavor | Base | Example | Command |
|---|---:|---|---:|
| `like` (Saporito) | 350 | Banana (`nibbles`, idx 2 → `+3`) | **353** |
| `dislike` (Sgradevole) | 356 | Chicken bone (`crunch`, `+0`) | **356** |
| `sweet` (Dolce) | 368 | Wedding cake (`chomp`, `+2`) | **370** |
| `sour` (Aspro) | 374 | Lemon (`nibbles`, `+3`) | **377** |
| `hot` (Caldo) | 380 | Hot tea (`glug`, `+5`) | **385** |
| `cold` (Freddo) | 386 | Ice cream (`slurp`, `+4`) / Ice cubes (`crunch`, `+0`) | **390 / 386** |
| `spicy` (Piccante) | 392 | Chili (`crunch`, `+0`) / Wasabi (`nibbles`, `+3`) | **392 / 395** |
| `refreshing` | 398 | Fresh water (`glug`, `+5`, **free**) / Mint cooler (`glug`, `+5`) | **403** |

### 2.2 Pantry economy & free food
- The slanted shelf scrolls via touch drag, mouse drag, mouse wheel/trackpad and the overlay `‹` / `›` buttons.
- **Fresh Water (`water`, cmd `403`)** and **Ice Cubes (`icecubes`, cmd `386`)** sit first on the shelf at **0 F (`GRATIS` / `FREE`)**; Chicken Bone (`356`), Rubber Chicken (`417`) and Toilet Paper (`419`) are also free.
- Free items feed immediately. Paid items (`price > 0`) open `confirmSpend()` first (showing current balance, cost and balance after); Furbucks are deducted atomically via `trySpendFurbucks(cost)` only on confirm, and the HUD bill flashes red / floats `−F{cost}`.
| `caffeinated` | 410 | Cola (`glug`, `+5`) | **415** |
| `spitting` | 416 | Rubber chicken (`chomp`, `+1`) / Toilet paper (`slurp`, `+3`) | **417 / 419** |
| `vomit` | 421 | Oyster (`slurp`, `+3`) | **424** |

### 2.3 Sickbay illnesses & cures (`ILLNESSES`, `checkCure`)
Mixer ingredients: **Honey (`honey`), Freshmint Candy (`mint`), Cola (`cola`), Hot Teapot (`teapot`), Ice Cubes (`ice`)**.
- Each illness accepts **two alternative recipes** (shown in `ILLNESSES[id].cures`; the primary recipe's ingredient icons are drawn inside the X-ray stomach).
- **Order does not matter**, and **double doses of the same ingredient are allowed** (tap the same shelf jar twice).

| Illness | Recipe A | Recipe B |
|---|---|---|
| **Difurrhea** (mal di pancia peloso) | Honey + Honey | Mint + Cola |
| **Hypofurbia** (brividi da freddo) | Teapot + Teapot | Honey + Teapot |
| **Forlorn** (tristezza acuta) | Honey + Cola | Mint + Ice |
| **Furbilitis** (starnuti glitterati) | Mint + Mint | Teapot + Mint |
| **Muscle Furtigue** (stanchezza muscolare) | Ice + Ice | Cola + Ice |

---

## 3. Eggs, Furblings & Furby City

### 3.1 Egg & Furbling codes

| Stage / action | ComAir code(s) |
|---|---|
| Lay / start incubating selected egg | `228`, then `351` (+1.6 s), then `365` (+3.2 s) |
| Rub egg to add warmth in Incubator | `366` |
| Hatch egg (100% warmth) | `819` |
| Nursery Furbling single tap / double tap | `821` (love, +4 play) / `775` (dizzy) |
| Juice Bar smoothie: loved / liked / disliked | `822` / `821` / `774` |
| Furbling Spa item: loved / disliked / neutral-complete | `821` / `774` / `866` |

### 3.2 Egg unlocks (`EGG_UNLOCKS`, 20 designs)
Eggs are **single-use** and **cannot be bought infinitely with Furbucks**:
- **Starter egg:** new saves start at level 1 with 1 `triangles` egg token (`eggs.inventory`).
- **Level-ups:** each time the main Furby gains a level (`100 XP`), `addXp()` awards **+50 Furbucks** and calls `grantEggToken()` once — unlocking the first still-undiscovered design in `EGG_UNLOCKS` and showing a level-up celebration (modal, or toast if a modal/naming/incubator is active).
- **Single use:** starting incubation calls `consumeEggToken(draft, eggId)`, decrementing that egg's count immediately. `eggs.discovered` keeps the codex design visible (marked `✓ / GIÀ USATO` once its count reaches 0).
- **ComAir egg codes:** physical Boom/QR egg commands (`584–589`, `732`, `734`, `736–744`, `810`, plus crystal/golden entries) grant 1 single-use token for that design (15 s de-duplication per code); Boost personality reports also grant their mapped egg once when undiscovered.
- **After all 20 designs are discovered:** repeat grants cycle the regular pool (excluding Golden, Crystal and Rainbow motifs), switching to the full 20-egg pool every 5th repeat (`repeats % 5 === 4`).
- **Juice Bar:** Water and Ice Cubes are free (`juicePrice: 0`). Adding ingredients does not charge immediately; tapping the blender confirms the total once via `confirmSpend()` before blending. Emptying (`SVUOTA`) is always free.

### 3.3 Multi-Furbling Nursery & pet carousel
- Every hatched (or recalled) Furbling is appended to `furblings[]` via `addFurbling()` with its own unique `uid` — **siblings are never overwritten**.
- The active pet is `activeFurblingUid` (`null` = main Furby Boom). `getPetList()` orders `[main Furby, ...furblings]`; `nextPetTarget(±1)` / `stepActivePet(±1)` wrap in both directions.
- Home and Nursery show the `petSwitcherStrip` (`‹  dots  NAME · i/N  ›`), animate directional slides (`pet-slide-from-right` / `pet-slide-from-left`), respond to `ArrowLeft` / `ArrowRight` and horizontal wall swipes (≥ 48 px), and coalesce consecutive carousel steps into one history entry so Back does not replay every swipe.
- Inactive Furblings' needs decay at half speed (1 point per 6 ticks vs 3 ticks for the active Furbling).
- Sending one Furbling to Furby City (`sendFurblingToCity(uid)`) removes only that `uid`; recalling from the city zeppelin opens a resident picker and works even when other Furblings are already in the Nursery.

### 3.4 Sending Furblings to Furby City (`sendFurblingToCity`)
- Free (and **+40 F / +30 XP bonus**) if average Furbling need `(play + spa + juice) / 3 >= 60`; otherwise costs **50 F**.
- Every **4th resident** (`city.length % 4 === 0`) grants 1 single-use egg token via `grantEggToken()`. Tower roofs paint designs from `eggs.discovered`.
- Towers: **6 towers × 9 windows = 54 apartments**, each tower roof painted with an unlocked egg pattern.
- Milestone gift track (`CITY_GIFTS`, claimed via the gift button / `cityGiftTier`):
  - **4 residents:** +50 F + surprise egg
  - **8 residents:** +100 F + rare egg
  - **12 residents:** +200 F + Crystal egg
- Tapping an occupied window opens the resident card (name, pattern, personality) with recall to Nursery.

---

## 4. Mini-games

| Game | ComAir codes | Rules |
|---|---|---|
| **Hide & Seek** (`Nascondino`) | `230` on entry, `788` (+1.7 s) start prompt, `792` freezing, `793` cold, `795` warm, `796` hot, `797` boiling, `805` found, `789` next round | 3×9 = 27 balloons across 3 rounds. Misses give hot/cold hints from grid Euclidean distance to Furby's balloon (+2 F). Finding Furby in all 3 rounds awards +40 F completion bonus. |
| **Furball** | `232` start, `848` goal, `849` saved, `894` over the bar (power > 92%), `364` post-goal cheer (+1.7 s) | 5 shots. Hold ball to charge oscillating power and release ≤ 92%, then tap LEFT / CENTER / RIGHT in goal; goalie dives with power-weighted save chance. +10 F per goal. |
| **Singalong** | `229` start, `787` prompt (+1.7 s), `899` on golden Freestyle notes | 3 lanes (`DOH` / `KAH` / `BOO`, tap pads or `A`/`S`/`D`). Hit within ±190 ms of the yellow line; ≤ 90 ms = *PERFETTO!* (100 base pts vs 60, plus combo bonus up to +50 and +150 for golden notes). |
| **Freestyle Jam** | `899` on entry; `868` (lane 0), `872` (lane 1), `873` (lane 2) every 90 pts | Free-play mode: every pad tap plays its synthesized lane tone and scores +10; every 9 taps sends the lane's ComAir sing code to Furby. |

---

## 5. Translator & session codes

| Code | Meaning |
|---:|---|
| `427` | Request Boom status → 36-bit dual-carrier **Boost** reply |
| `820` | Keep-alive / listen-mode ping (auto every 35 s when enabled) |
| `813` | "Ask Furby / translate" → Furby replies with a phrase ID from the 352-entry phrasebook |
| `900..911` | Personality reports from Furby |
| `29` | Healthy / cured acknowledgement (simulated reply to `236`) |

The **Translator** searches all **352 phrases** across Furbish, Italian and English (`searchPhrases(query, lang)`). Tapping a dictionary entry transmits its ComAir phrase ID to your Furby; incoming RX phrase IDs are resolved with `lookupPhrase(id)` and shown in Furbish + the active UI language.
