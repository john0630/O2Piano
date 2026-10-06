# O2Piano - 28-Key Browser Piano Rhythm Game

A browser-based piano rhythm game inspired by **O2Jam**, built with React, TypeScript, Tailwind CSS, and the Web Audio API. Upgraded to **28 piano keys spanning 4 full octaves (C2 to B5)** so you can play authentic, polyphonic piano music with real basslines, walking chords, and soaring melody runs.

---

## 🎹 28-Key Piano Architecture

The 28 lanes span 4 full octaves without unnatural note folding, matching real acoustic concert pianos:

| Octave | Range | Musical Role | Computer Keys | Color Accent |
| :--- | :--- | :--- | :--- | :--- |
| **Octave 2** | `C2` – `B2` | Deep Ground Bass | `1`, `2`, `3`, `4`, `5`, `6`, `7` | Blue |
| **Octave 3** | `C3` – `B3` | Tenor / Accompaniment Chords | `Q`, `W`, `E`, `R`, `T`, `Y`, `U` | Cyan |
| **Octave 4** | `C4` – `B4` | Alto / Middle C Home Register | `A`, `S`, `D`, `F`, `G`, `H`, `J` | Gold / Amber |
| **Octave 5** | `C5` – `B5` | Soprano / High Melody & Arpeggios | `Z`, `X`, `C`, `V`, `B`, `N`, `M` | Emerald |

- **Middle C (`C4`)**: Clearly marked at Lane 14 (Key `A` on home row) with amber guidance.
- **Accidentals & Sharps**: Raised black keys on the virtual piano bar allow playing and visualizing sharps (`#`).
- **Interactive Piano Keyboard**: Click or touch any of the 28 piano keys directly or use the 4 computer keyboard rows.

---

## 🎵 Preloaded Songs (Arranged for 28 Keys)

- **逃跑计划 (Escape Plan)**: *夜空中最亮的星 (The Brightest Star in the Night Sky)* — **Featured Flagship**: Complete 3-page piano score in Bb Major with deep Bb2 ground bass, flowing Eb3 chords, and soaring emotional melody across 28 keys (366 notes, 64 measures).
- **Johann Pachelbel's Canon in D**:
  - **Hard**: Full polyphonic master arrangement with ground bass (Octave 2), harmonic walking chords (Octave 3-4), and cascading 16th-note violin arpeggios (Octave 5).
  - **Normal**: Balanced arrangement with authentic ground bass and soaring melody.
  - **Easy**: Beginner-friendly single-melody introduction to the Canon theme.
- **Ludwig van Beethoven**: *Für Elise* (Bagatelle No. 25 in A minor)
- **Ludwig van Beethoven**: *Ode to Joy* (Symphony No. 9)
- **Frédéric Chopin**: *Nocturne in E-flat Major Op. 9 No. 2*
- **W. A. Mozart**: *Twinkle Twinkle Little Star* (12 Variations K. 265)

---

## 🎼 Piano Sheet Music Converter (OMR & Multi-format)

Click **Upload Sheet** in the top bar to convert sheet music into 28-key Song Studio notation:
- **Sheet Photos & Scans (`PNG`, `JPG`, `WEBP`, `PDF`)**: Powered by AI Optical Music Recognition (OMR) on the server, transcribing grand staves (treble and bass clefs) into 4-octave polyphonic chords and note sequences.
- **Digital Sheet Music (`MusicXML`, `.xml`)**: Direct client-side parsing of standard sheet music files exported from MuseScore, Sibelius, or Finale.
- **ABC Notation (`.abc`)**: Parses traditional ABC text tune files into 28-key rhythm game measures.
- **MIDI Recordings (`.mid`, `.midi`)**: Direct binary extraction of polyphonic tracks, delta timings, and velocity events.
- **Sample Sheet Presets**: Includes one-click sample sheets (*夜空中最亮的星*, *Canon in D*, *Für Elise*, *Bach Prelude BWV 846*, *Mozart Sonata K. 545*) for instant testing.
- **Output**: Export converted songs as `.json` or `.txt`, or load directly into the game to play immediately!

---

## 🎮 Play Modes

1. **Arcade Mode (Play)**: Test your rhythm skills. Press keys matching the falling notes as they hit the strike line to earn `MARVELOUS`, `PERFECT`, `GREAT`, `GOOD` scores and maintain your Groove Gauge.
2. **Concert Mode (Auto-Play)**: Sit back and watch the notes cascade down across all 28 keys with automatic acoustic piano playback.

---

## ⚙️ Configurable Settings

- **Note Fall Speed**: 1.0x (relaxed) to 5.0x (extreme).
- **Tempo Multiplier**: 75% (practice) to 150% (fast).
- **Sound Timbres**: *Concert Grand Piano*, *64-Key Digital Piano (Stage Keyboard)*, *Warm Upright*, *Electric Piano (Rhodes)*, *Music Box / Celesta*, *8-Bit Synth*.
- **Audio Calibration**: $\pm 150\text{ms}$ latency offset.
- **Key Rebinding**: Interactive visual remapper for all 28 keys.

---

## 🚀 Running the Project

```bash
# Install dependencies
npm install

# Start Vite development server
npm run dev

# Build for production
npm run build
```
Runs entirely in the browser with zero external network audio dependencies.
