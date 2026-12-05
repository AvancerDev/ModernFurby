# ComAir & ComAir Boost Protocol Reference

Verified directly against the implementation in `src/comair/{constants,checksums,packet,boost,goertzel,synth,decoder,player,receiver,session}.js` and `public/comair-worklet.js`, and covered by 34 unit tests in `tests/`.

---

## 1. ComAir app → Furby command packets (TX)

ComAir (GeneralPlus / Hasbro) encodes data in **quaternary symbols (dibits `0..3`)** modulated as near-ultrasonic MFSK tones around **17.5 kHz**, plus a fifth **sync/reference tone `X` (symbol `4`)**. The symbol clock is **50 Hz (20 ms per slot)**.

A Furby Boom command is a **10-bit integer `0..1023`**, transmitted as **two consecutive 12-dibit packets** (`P1` then `P2`).

### 1.1 Command split (5 bits + 5 bits with discriminator)
```js
highValue = command >> 5;               // bits 9..5  -> 0..31  (first packet)
lowValue  = (command & 0x1f) | 0x20;    // bits 4..0  -> 32..63 (bit 5 = 1 marks second packet)
```
`combineHalves(high, low)` rejects packets out of order by checking `0 <= high <= 31` and `32 <= low <= 63`, then returns `((high & 0x1f) << 5) | (low & 0x1f)`.

### 1.2 12-dibit packet layout
Each 6-bit packet value `v` (`0..63`) is encoded by `encodePacket(v)` as:

```
Index:       0     1   2   3     4   5   6   7     8   9  10  11
           [ 3 ] [g0  g1  g2 ] [c0  c1  c2  c3 ] [ 1   0   3   2 ]
             ^     └───┬───┘   └───────┬──────┘  └──────┬──────┘
          prefix    6 data bits     8 checksum bits   fixed footer
         (b'11')   (3 dibits)       (4 dibits)         '1032'
```

- **Prefix:** always `3` (binary `11`, the upper two bits of the leading byte).
- **Data dibits (MSB first):** `g0 = (v >> 4) & 3`, `g1 = (v >> 2) & 3`, `g2 = v & 3`.
- **Checksum (4 dibits):** `CHECKSUMS[v]` — the empirical 64-entry table (`checksums.js`) extracted from the official app's native library by Igor Afanasyev (Hacksby). The original GeneralPlus ROM formula was never published; the lookup table is exact for all 64 values and is also reused by Boost groups. `decodeGroup` returns `-1` if any dibit is outside `0..3` or the 4 checksum dibits do not match `CHECKSUMS[v]`.
- **Suffix:** fixed 4-dibit footer `[1, 0, 3, 2]`.

### 1.3 Sync-tone interleaving (`interleaveSync`)
Every dibit is bracketed by the 17.5 kHz reference tone `X`, including a leading and trailing `X`:

```
interleaveSync([d0..d11]) = [X, d0, X, d1, X, d2, …, X, d11, X]   // length 2*12 + 1 = 25 slots
```
`deinterleaveSync(slots)` validates that every even index (and the final slot) holds `X` before extracting the 12 data dibits. `decoder.js` also tolerates slipping phase by testing both parity alignments of the `X` comb.

### 1.4 Worked example — command 427 (status request)
`427 = 0b01_1010_1011`
- `highValue = 427 >> 5 = 13` (`0x0d`): data `0 3 1`, `CHECKSUMS[13] = 1 2 2 2`
  → **`3 0 3 1 1 2 2 2 1 0 3 2`**
- `lowValue = (427 & 31) | 32 = 43` (`0x2b`): data `2 2 3`, `CHECKSUMS[43] = 2 0 3 1`
  → **`3 2 2 3 2 0 3 1 1 0 3 2`**

You can see these exact color-coded dibits and interleaved slots in **ComAir Lab → Ispettore pacchetto ComAir**.

### 1.5 Frequencies & synthesis profiles
Mapping `DF_MAPPING = [-2, -1, +2, +1, 0]` around 17 500 Hz — note that **symbol `2` sits above symbol `3`** in pitch:

| Symbol | Dibit | Hacksby profile (Hz) | GPLib / official app measured (Hz) |
|---:|---|---:|---:|
| `0` | `00` | 16 386 | 16 376 |
| `1` | `01` | 16 943 | 16 938 |
| `2` | `10` | 18 614 | 18 624 |
| `3` | `11` | 18 057 | 18 062 |
| `X` | sync | 17 500 | 17 500 |

| Parameter | **Hacksby** (default) | **GPLib** |
|---|---|---|
| Slot shape | 16 ms constant hold + 4 ms sine sweep toward `(f_i + f_{i+1}) / 2` | 20 ms per slot |
| Lead-in / lead-out per packet | 5 ms sweeps from/to Nyquist (`sampleRate / 2`) | 20 ms outer silence |
| Volume ramps | 220-sample linear fades (~5 ms @ 44.1 kHz) | envelope per slot |
| Inter-packet gap | 0.49 s | 0.50 s |
| Total command duration | ~1.52 s | ~1.54 s |

`synthesizeCommand(cmd, { profile, gain, sampleRate })` produces phase-smooth `Float32Array` PCM at **44 100 Hz** by default; `encodeWav` wraps it in a 16-bit mono RIFF/WAVE `ArrayBuffer`.

---

## 2. ComAir Boost — Furby → app status replies (RX)

A Furby Boom answers command **427** (and emits spontaneous updates) with **ComAir Boost**: **two simultaneous 18-bit packets** transmitted in parallel on two tightly spaced 5-tone carriers (`Δf = 100 Hz`), for **36 bits per frame**.

### 2.1 Dual-carrier tone tables (`BOOST_CHANNELS`)

| Symbol | Ch1 (17 kHz carrier) | Ch2 (18 kHz carrier) |
|---:|---:|---:|
| `0` (`-2Δf`) | 16 600 Hz | 17 600 Hz |
| `1` (`-1Δf`) | 16 900 Hz | 17 900 Hz |
| `2` (`+2Δf`) | 17 400 Hz | 18 400 Hz |
| `3` (`+1Δf`) | 17 300 Hz | 18 300 Hz |
| `X` (`0`) | 17 000 Hz | 18 000 Hz |

Each carrier sends a **26-dibit Boost packet** (`encodeBoostPacket(value18)`), made of three checksummed 6-bit groups sharing the same `CHECKSUMS` table:

```
[ 3 | group(bits 17..12) : 7 dibits | group(bits 11..6) : 7 dibits | group(bits 5..0) : 7 dibits | 1 0 3 2 ]
  1 + 21 + 4 = 26 dibits
```

### 2.2 36-bit field swizzle (`swizzleBoostFields`)
Concatenating Ch1 (18 bits) and Ch2 (18 bits) does not put the status fields in linear order. Hasbro permuted 6-bit blocks with this exact mask/shift transform (BigInt-safe in JS):

```js
((x & 0x03f000fc0n) | ((x & 0xfc003fn) << 12n) | ((x & 0xfc003f000n) >> 12n))
```
- Bits `6..11` and `24..29` stay in place (`0x03f000fc0`).
- Blocks `(0..5, 18..23)` and `(12..17, 30..35)` swap positions by `±12` bits.
- Because the masks partition all 36 bits and the shifts are exact inverses, **the transform is an involution**: `swizzle(swizzle(x)) === x` (verified across random and boundary 36-bit vectors in `tests/boost.test.js`).

### 2.3 Unswizzled 36-bit status layout (`parseBoostStatus`)

| Bits | Field | Notes |
|---|---|---|
| `0..1` | reserved / accessory | — |
| `2` | `sick` | `1` = sick |
| `3..10` | `nameId` | 8 bits (`1..130` named; `15` & `97` unselectable) |
| `11..16` | `patternId` | 6 bits (`1..24` fur patterns) |
| `17..23` | reserved | — |
| `24..27` | `fullness` | nibble `0..10` → `×10` % |
| `28..31` | `happiness` | nibble `0..10` → `×10` % |
| `32..34` | `personalityId` | `1` ToughGirl/Feisty, `2` Kooky/Hyper, `3` RockStar, `4` SweetBelle/Sweet, `5` Gobbler/Jolly |
| `35` | reserved | — |

Other Furby→app messages (personality reports `900..911`, cure reply `29`, translator phrases) arrive as ordinary **two-packet 12-dibit ComAir commands** on the standard 17.5 kHz tone set.

---

## 3. Real-time DSP receiver (Goertzel + AudioWorklet)

### Why Goertzel instead of FFT
Only **15 exact frequencies** matter (5 standard + 5 Boost Ch1 + 5 Boost Ch2). Evaluating 15 Goertzel resonators per analysis window is dramatically cheaper and lower-latency than a 2048/4096-bin FFT, with no bin-spacing mismatch at 44.1 kHz vs 48 kHz device sample rates.

```text
coeff = 2 * cos(2π * k / N),  k = round(N * f / fs)
s0 = x[n] + coeff * s1 - s2
power = s1² + s2² - coeff * s1 * s2
magnitude = sqrt(max(0, power)) * 2 / N
```

### `public/comair-worklet.js` (`comair-dsp` processor)
Runs off the main thread inside a ring buffer (`RING_SIZE` power-of-two):
- **Standard channel:** `stdN = round(fs * 512 / 44100)` (~**11.6 ms** window) every **4 ms** hop (250 Hz).
- **Boost channels:** `boostN = round(fs * 0.020)` (**20 ms** window) every **5 ms** hop (200 Hz).
- Posts `{ type: 'dsp', atMs, std, b1, b2 }` raw magnitude arrays on every hop to `receiver.js`, which feeds `decoder.js` (`micThreshold` magnitude floor + `minSnr = 1.35` peak-to-runner-up ratio slicer → standard two-packet FSM with `2000 ms` pair window & dual-carrier Boost FSM).
- Every 8th message (~32 ms) also attaches `meters` (15 normalized values) to drive the desktop **ComAir Monitor** bars at ~30 fps without flooding `postMessage`.
- `receiver.js` falls back to a main-thread `ScriptProcessorNode` if `AudioWorklet` is unavailable.

### Half-duplex echo suppression
Device speakers are much louder than a Furby across a desk. During TX, `session.js` suppresses RX decoding until playback finishes (+ short tail), unless `session.loopbackEnabled = true` (used only by the Lab's **Test loopback acustico** button).

---

## 4. Test coverage
- `tests/packet.test.js` (9 tests) — lossless round-trip of all `0..1023` commands, discriminator/order rejection, checksum corruption detection, suffix validation, `interleaveSync`/`deinterleaveSync` round-trip and sync-error rejection.
- `tests/boost.test.js` (8 tests) — 26-dibit Boost encode/decode, all-group checksum rejection, BigInt swizzle involution & fixed-point bits, known status report packing/parsing, clamping of nibbles.
- `tests/synth-dsp.test.js` (9 tests) — Goertzel peak accuracy vs brute-force DFT, pure-PCM decoding of synthesized Hacksby & GPLib streams at 44.1 kHz and noisy 48 kHz, WAV RIFF header/size integrity.
- `tests/data.test.js` (8 tests) — 130 names (15/97 unselectable), 352 phrases, food matrix offsets, all 5 illnesses curable by `checkCure` in either slot order (including double-dose cures), 20 egg unlocks.
