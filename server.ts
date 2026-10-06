import express from 'express';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Body parser with 25MB limit for high-res piano sheet scans/photos
  app.use(express.json({ limit: '25mb' }));
  app.use(express.urlencoded({ extended: true, limit: '25mb' }));

  // Server-side Gemini initialization with required telemetry header
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', serverTime: new Date().toISOString() });
  });

  // Helper with exponential backoff for transient 503 / 429 errors
  async function generateContentWithRetry(params: any, retries = 2) {
    const modelsToTry = ['gemini-flash-latest', 'gemini-3.8-flash', 'gemini-3.1-flash-lite'];
    let lastError: any = null;

    for (const model of modelsToTry) {
      for (let attempt = 0; attempt <= retries; attempt++) {
        try {
          const response = await ai.models.generateContent({
            ...params,
            model,
          });
          if (response && response.text) {
            return { response, modelUsed: model };
          }
        } catch (err: any) {
          lastError = err;
          const status = err.status || err.statusCode || (err.message && err.message.includes('503') ? 503 : 0);
          console.warn(`Model ${model} attempt ${attempt + 1} failed (status ${status}):`, err.message);

          // If 503 high demand or 429 rate limit, wait with backoff before retry or switching model
          if (status === 503 || status === 429 || (err.message && (err.message.includes('high demand') || err.message.includes('quota')))) {
            const delay = 600 * Math.pow(1.5, attempt);
            await new Promise((r) => setTimeout(r, delay));
          } else {
            // Non-transient error on this model, move to next model
            break;
          }
        }
      }
    }
    throw lastError || new Error('All model attempts failed to transcribe sheet music.');
  }

  // High-Accuracy Sheet Music Image / PDF to 64-Key & 28-Key Piano Converter
  app.post('/api/convert-sheet', async (req, res) => {
    try {
      const { imageBase64, mimeType, fileName, targetKeyMode = '64Key' } = req.body;

      if (!imageBase64) {
        return res.status(400).json({ error: 'No image or sheet data provided' });
      }

      // Clean base64 data if it contains data URI header
      const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
      const detectedMime = mimeType || 'image/png';
      const is64Key = targetKeyMode === '64Key';

      const prompt = `You are a world-renowned Optical Music Recognition (OMR) system, concert pianist, and master music theorist.
Your mission is to perform an exacting, measure-by-measure transcription of this piano sheet music score for a ${
        is64Key
          ? '64-Key Chromatic Piano Rhythm Game (full chromatic scientific pitch range C2 to D#7, MIDI 36 to 99)'
          : 'Piano Rhythm Game (scientific pitch range C2 to B5)'
      }.

Follow this rigorous music theory protocol:

### STEP 1: KEY SIGNATURE & TIME SIGNATURE ANALYSIS
1. Identify Title and Composer if printed (otherwise provide an accurate classical title).
2. Read the Time Signature at the start of the piece (e.g. 4/4, 3/4, 2/4, 6/8).
   - In 4/4: 4 quarter beats per measure.
   - In 3/4: 3 quarter beats per measure.
   - In 6/8: 6 eighth-note pulses (or 2 dotted quarter beats).
3. Count the Sharps (#) or Flats (b) in the Key Signature on both staves:
   - 0 accidentals: C Major / A Minor (natural notes)
   - 1 Sharp: F# -> Key of G Major / E Minor. ALL F notes (F2, F3, F4, F5, F6) ARE F#!
   - 2 Sharps: F#, C# -> Key of D Major / B Minor. ALL F and C notes ARE F# and C#!
   - 3 Sharps: F#, C#, G# -> Key of A Major / F# Minor. ALL F, C, G notes ARE SHARP!
   - 4 Sharps: F#, C#, G#, D# -> Key of E Major / C# Minor. ALL F, C, G, D ARE SHARP!
   - 1 Flat: Bb -> Key of F Major / D Minor. ALL B notes ARE Bb!
   - 2 Flats: Bb, Eb -> Key of Bb Major / G Minor. ALL B and E ARE FLAT!
   - 3 Flats: Bb, Eb, Ab -> Key of Eb Major / C Minor. ALL B, E, A ARE FLAT!
   - 4 Flats: Bb, Eb, Ab, Db -> Key of Ab Major / F Minor.
   * ABSOLUTE RULE: Apply the key signature accidentals to EVERY corresponding pitch class unless an explicit natural sign (♮) cancels it in that measure!

### STEP 2: GRAND STAFF DECODING (TREBLE & BASS) ACROSS ${is64Key ? '64 CHROMATIC KEYS (C2 to D#7)' : '28 KEYS (C2 to B5)'}
1. Treble Clef (Upper Staff, Right Hand - RH):
   - Lines (bottom to top): E4, G4, B4, D5, F5
   - Spaces (bottom to top): F4, A4, C5, E5
   - Middle C is C4 on the ledger line directly below the treble staff.
   - Ledger lines above: A5, C6, E6, G6, C7, D#7 ${
     is64Key
       ? '(preserve full range up to D#7 across all 64 chromatic keys without compressing octaves)'
       : '(clamp notes above B5 down to octave 5)'
   }.
2. Bass Clef (Lower Staff, Left Hand - LH):
   - Lines (bottom to top): G2, B2, D3, F3, A3
   - Spaces (bottom to top): A2, C3, E3, G3
   - Middle C is C4 on the ledger line directly above the bass staff.
   - Ledger lines below: E2, C2 (down to C2, lowest key on keyboard).
3. Accurate Note Durations (in quarter beats):
   - Whole note: 4.0
   - Dotted half note: 3.0
   - Half note: 2.0
   - Dotted quarter note: 1.5
   - Quarter note: 1.0
   - Dotted eighth note: 0.75
   - Eighth note: 0.5
   - Sixteenth note: 0.25
   - Rest: R:<dur> (e.g. R:1.0, R:0.5)

### STEP 3: MEASURE-BY-MEASURE DUAL-STAFF OUTPUT
To ensure 100% polyphonic precision between Left Hand and Right Hand, transcribe measure by measure with separate "RH:" (Treble) and "LH:" (Bass) lines!
When notes are played together in the same hand as a chord, group them in brackets: [C4,E4,G4]:1.0.

OUTPUT TEMPLATE:

--- ANALYSIS ---
Title: <Identified Title>
Composer: <Identified Composer>
Key Signature: <Detected Key and sharps/flats, e.g. D Major with F# and C#>
Time Signature: <e.g. 4/4 or 3/4>
Estimated Tempo: <e.g. 112 BPM>
Measures Transcribed: <e.g. 8 measures>
Summary: <1-2 sentences on musical structure, key theme, and bassline movement for ${is64Key ? '64-Key Chromatic keyboard' : '28-key keyboard'}>

--- NOTATION ---
# Title: <Song Title>
# Artist: <Composer>
# BPM: <BPM number>
# TimeSignature: <e.g. 4/4>
# KeyMode: ${is64Key ? '64Key' : '28Key'}
# Difficulty: Normal

Measure 1:
RH: <Right Hand note tokens separated by spaces, e.g. E4:0.5 G4:0.5 C5:1.0>
LH: <Left Hand note tokens separated by spaces, e.g. C3:2.0>

Measure 2:
RH: ...
LH: ...`;

      const { response, modelUsed } = await generateContentWithRetry({
        contents: {
          parts: [
            {
              inlineData: {
                data: cleanBase64,
                mimeType: detectedMime,
              },
            },
            {
              text: prompt,
            },
          ],
        },
      });

      const fullText = (response.text || '').trim();

      // Extract analysis and notation sections
      let notation = fullText;
      let analysis = '';

      if (fullText.includes('--- NOTATION ---')) {
        const parts = fullText.split('--- NOTATION ---');
        analysis = parts[0].replace('--- ANALYSIS ---', '').trim();
        notation = parts[1].trim();
      }

      // Strip markdown code fences if model enclosed in ```
      notation = notation.replace(/```[a-z]*\n?/gi, '').trim();

      // Extract metadata values from analysis or notation
      const titleMatch = notation.match(/#\s*Title\s*:\s*(.+)/i) || analysis.match(/Title\s*:\s*(.+)/i);
      const artistMatch = notation.match(/#\s*Artist\s*:\s*(.+)/i) || analysis.match(/Composer\s*:\s*(.+)/i);
      const bpmMatch = notation.match(/#\s*BPM\s*:\s*(\d+)/i) || analysis.match(/Tempo\s*:\s*(\d+)/i);
      const timeSigMatch = notation.match(/#\s*TimeSignature\s*:\s*([0-9/]+)/i) || analysis.match(/Time Signature\s*:\s*([0-9/]+)/i);
      const keySigMatch = analysis.match(/Key Signature\s*:\s*(.+)/i);
      const measuresMatch = analysis.match(/Measures(?: Transcribed| Detected)?\s*:\s*(\d+)/i);

      return res.json({
        success: true,
        notation,
        analysis,
        title: titleMatch ? titleMatch[1].trim() : fileName || 'Uploaded Piano Sheet',
        artist: artistMatch ? artistMatch[1].trim() : 'Classical',
        bpm: bpmMatch ? parseInt(bpmMatch[1], 10) : 100,
        timeSignature: timeSigMatch ? timeSigMatch[1].trim() : '4/4',
        keySignature: keySigMatch ? keySigMatch[1].trim() : undefined,
        measuresCount: measuresMatch ? parseInt(measuresMatch[1], 10) : undefined,
        modelUsed,
      });
    } catch (err: any) {
      console.error('Error converting piano sheet:', err);
      return res.status(500).json({
        error: err.message || 'Failed to analyze piano sheet music.',
      });
    }
  });

  // Mount Vite middlewares in development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`O2Piano server running on port ${PORT}`);
  });
}

startServer();
