import express from 'express';
import fs from 'fs/promises';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { unzipSync, strFromU8 } from 'fflate';
import { hasAnyNoteToken, hasPlayableNotation } from './src/utils/sheetNotation.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CONVERTED_SHEETS_DIR = path.join(__dirname, 'converted-sheets');

function sheetFileBase(title: string): string {
  const cleaned = title
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  return cleaned || 'sheet';
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Body parser with 25MB limit for high-res piano sheet scans/photos
  app.use(express.json({ limit: '25mb' }));
  app.use(express.urlencoded({ extended: true, limit: '25mb' }));

  type SheetProvider = 'gemini' | 'codex';

  function resolveProvider(value: unknown): SheetProvider {
    return value === 'codex' ? 'codex' : 'gemini';
  }

  function resolveApiKey(provider: SheetProvider, requestKey: unknown): string {
    const fromRequest = typeof requestKey === 'string' ? requestKey.trim() : '';
    if (fromRequest) return fromRequest;
    if (provider === 'codex') {
      return (process.env.CODEX_API_KEY || process.env.OPENAI_API_KEY || '').trim();
    }
    return (process.env.GEMINI_API_KEY || '').trim();
  }

  function buildSheetPrompt(is64Key: boolean): string {
    return `You are a world-renowned Optical Music Recognition (OMR) system, concert pianist, and master music theorist.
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
RH: F4:0.5 F4:0.5 D4:0.5 F4:0.5
LH: Bb2:2.0 F3:2.0

Measure 2:
RH: Bb4:1.0 F4:1.0 D4:2.0
LH: [Bb2,F3]:4.0

OUTPUT RULES:
- Reply with only the ANALYSIS block and the NOTATION block. No introduction, apology, or closing note.
- Do not refuse, discuss scan quality, or ask for another file. Transcribe the notes you can see.
- If a notehead is unclear, choose the nearest staff position and continue to the next note.
- Every measure must have both an RH line and an LH line.
- Each token is Pitch:quarterBeats, such as Bb4:0.5, [Bb2,D3,F3]:1.0, or a rest R:1.0.
- A tie is the curved line joining two noteheads of the SAME pitch. It is one held key, not a second attack. Mark the first note with ~ and keep the next note, as in D4:1.0~ D4:1.0. A slur between different pitches stays as separate notes.
- A beam only groups short notes. It is not a tie. Write each beamed note on its own.
- Write every rest. An eighth rest is R:0.5. The tokens in a 4/4 measure must add up to 4 beats, including rests.
- An eighth-note triplet (a 3 over three notes) fills one beat. Write each of those notes as 0.33, not 0.5.
- Chord names like "Bb → Eb" are not playable. Never substitute a chord essay for note tokens.`;
  }

  function buildRepairPrompt(is64Key: boolean, rejectedText: string): string {
    const clipped = rejectedText.replace(/\s+/g, ' ').trim().slice(0, 1200);
    return `The previous answer was rejected because it has no playable RH/LH note lines.
Rejected answer, do not imitate it: ${clipped}

Read the attached piano sheet again. Output only this shape, with real pitches from the page:

--- ANALYSIS ---
Title: <title>
Composer: <composer>
Key Signature: <key>
Time Signature: <meter>
Estimated Tempo: <bpm> BPM
Measures Transcribed: <count>
Summary: <one sentence>

--- NOTATION ---
# Title: <title>
# Artist: <composer>
# BPM: <number>
# TimeSignature: <meter>
# KeyMode: ${is64Key ? '64Key' : '28Key'}
# Difficulty: Normal

Measure 1:
RH: F4:0.5 Bb4:1.0
LH: Bb2:2.0

Continue for every measure visible on the page. Tokens must be Pitch:quarterBeats. Include both hands. Do not explain.`;
  }

  function parseTranscription(fullText: string, fileName?: string) {
    let notation = fullText;
    let analysis = '';

    if (fullText.includes('--- NOTATION ---')) {
      const parts = fullText.split('--- NOTATION ---');
      analysis = parts[0].replace('--- ANALYSIS ---', '').trim();
      notation = parts[1].trim();
    }

    notation = notation.replace(/```[a-z]*\n?/gi, '').trim();

    const titleMatch = notation.match(/#\s*Title\s*:\s*(.+)/i) || analysis.match(/Title\s*:\s*(.+)/i);
    const artistMatch = notation.match(/#\s*Artist\s*:\s*(.+)/i) || analysis.match(/Composer\s*:\s*(.+)/i);
    const bpmMatch = notation.match(/#\s*BPM\s*:\s*(\d+)/i) || analysis.match(/Tempo\s*:\s*(\d+)/i);
    const timeSigMatch = notation.match(/#\s*TimeSignature\s*:\s*([0-9/]+)/i) || analysis.match(/Time Signature\s*:\s*([0-9/]+)/i);
    const keySigMatch = analysis.match(/Key Signature\s*:\s*(.+)/i);
    const measuresMatch = analysis.match(/Measures(?: Transcribed| Detected)?\s*:\s*(\d+)/i);

    return {
      notation,
      analysis,
      title: titleMatch ? titleMatch[1].trim() : fileName || 'Uploaded Piano Sheet',
      artist: artistMatch ? artistMatch[1].trim() : 'Classical',
      bpm: bpmMatch ? parseInt(bpmMatch[1], 10) : 100,
      timeSignature: timeSigMatch ? timeSigMatch[1].trim() : '4/4',
      keySignature: keySigMatch ? keySigMatch[1].trim() : undefined,
      measuresCount: measuresMatch ? parseInt(measuresMatch[1], 10) : undefined,
    };
  }

  async function generateWithGemini(apiKey: string, prompt: string, cleanBase64: string, mimeType: string) {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    const modelsToTry = ['gemini-flash-latest', 'gemini-3.8-flash', 'gemini-3.1-flash-lite'];
    let lastError: any = null;

    for (const model of modelsToTry) {
      for (let attempt = 0; attempt <= 2; attempt++) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents: {
              parts: [
                { inlineData: { data: cleanBase64, mimeType } },
                { text: prompt },
              ],
            },
          });
          if (response && response.text) {
            return { text: response.text, modelUsed: model };
          }
        } catch (err: any) {
          lastError = err;
          const status = err.status || err.statusCode || (err.message && err.message.includes('503') ? 503 : 0);
          console.warn(`Model ${model} attempt ${attempt + 1} failed (status ${status}):`, err.message);

          if (status === 503 || status === 429 || (err.message && (err.message.includes('high demand') || err.message.includes('quota')))) {
            const delay = 600 * Math.pow(1.5, attempt);
            await new Promise((r) => setTimeout(r, delay));
          } else {
            break;
          }
        }
      }
    }
    throw lastError || new Error('All Gemini model attempts failed to transcribe sheet music.');
  }

  function extractCodexText(data: any): string {
    if (typeof data?.output_text === 'string' && data.output_text.trim()) {
      return data.output_text;
    }
    const chunks: string[] = [];
    for (const item of data?.output || []) {
      for (const part of item?.content || []) {
        if (part?.type === 'output_text' && typeof part.text === 'string' && part.text.trim()) {
          chunks.push(part.text);
        }
      }
    }
    return chunks.join('\n').trim();
  }

  async function generateWithCodex(
    apiKey: string,
    prompt: string,
    cleanBase64: string,
    mimeType: string,
    fileName: string
  ) {
    const model = 'gpt-5.3-codex';
    const isPdf = mimeType === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf');
    const filePart = isPdf
      ? {
          type: 'input_file',
          filename: fileName || 'sheet.pdf',
          file_data: `data:application/pdf;base64,${cleanBase64}`,
          detail: 'high',
        }
      : {
          type: 'input_image',
          image_url: `data:${mimeType};base64,${cleanBase64}`,
          detail: 'high',
        };

    let lastError: Error | null = null;
    for (let attempt = 0; attempt <= 2; attempt++) {
      const response = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          max_output_tokens: 32000,
          reasoning: { effort: 'medium' },
          input: [
            {
              role: 'user',
              content: [filePart, { type: 'input_text', text: prompt }],
            },
          ],
        }),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        const message = body?.error?.message || response.statusText || 'Codex request failed';
        lastError = new Error(`Codex API error (${response.status}): ${message}`);
        if (response.status === 429 || response.status >= 500) {
          await new Promise((r) => setTimeout(r, 600 * Math.pow(1.5, attempt)));
          continue;
        }
        throw lastError;
      }

      const data = await response.json();
      const text = extractCodexText(data);
      if (text) return { text, modelUsed: model };
      lastError = new Error(
        data?.status === 'incomplete'
          ? 'Codex stopped before finishing the transcription. Try a clearer or shorter sheet.'
          : 'Codex returned an empty transcription.'
      );
    }
    throw lastError || new Error('Codex failed to transcribe sheet music.');
  }

  await fs.mkdir(CONVERTED_SHEETS_DIR, { recursive: true });

  app.get('/api/converted-sheets', async (_req, res) => {
    try {
      const names = await fs.readdir(CONVERTED_SHEETS_DIR);
      const sheets = [];
      for (const name of names.sort((a, b) => a.localeCompare(b))) {
        if (!name.toLowerCase().endsWith('.txt')) continue;
        const notation = await fs.readFile(path.join(CONVERTED_SHEETS_DIR, name), 'utf8');
        const fileBase = name.replace(/\.txt$/i, '');
        sheets.push({
          id: `converted:${fileBase}`,
          fileName: name,
          notation,
        });
      }
      return res.json({ sheets });
    } catch (err: any) {
      console.error('Error reading converted sheets:', err?.message || err);
      return res.status(500).json({ error: 'Could not read converted sheets.' });
    }
  });

  app.post('/api/converted-sheets', async (req, res) => {
    try {
      const notation = typeof req.body?.notation === 'string' ? req.body.notation.trim() : '';
      const requestedTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      if (!notation || !hasAnyNoteToken(notation)) {
        return res.status(400).json({ error: 'Add playable notes such as C4:1.0 or RH: Bb4:1.0 before saving.' });
      }

      const titleFromNotation = notation.match(/#\s*Title\s*:\s*(.+)/i)?.[1]?.trim() || '';
      const fileBase = sheetFileBase(requestedTitle || titleFromNotation);
      const fileName = `${fileBase}.txt`;
      const filePath = path.resolve(CONVERTED_SHEETS_DIR, fileName);
      if (!filePath.startsWith(path.resolve(CONVERTED_SHEETS_DIR) + path.sep)) {
        return res.status(400).json({ error: 'Invalid sheet name.' });
      }

      await fs.writeFile(filePath, `${notation}\n`, 'utf8');
      return res.json({
        id: `converted:${fileBase}`,
        fileName,
      });
    } catch (err: any) {
      console.error('Error saving converted sheet:', err?.message || err);
      return res.status(500).json({ error: 'Could not save the converted sheet.' });
    }
  });

  const OPENSCORE_HOST_ALLOWLIST = new Set([
    'raw.githubusercontent.com',
    'cdn.jsdelivr.net',
  ]);

  function extractMusicXmlFromBytes(bytes: Uint8Array, sourceUrl: string): string {
    const looksLikeZip = bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b;
    if (!looksLikeZip) {
      const text = Buffer.from(bytes).toString('utf8').trim();
      if (text.startsWith('<') || text.startsWith('<?xml')) return text;
      throw new Error('Fetched file is not MusicXML or MXL.');
    }

    const files = unzipSync(bytes);
    const names = Object.keys(files).filter((n) => !n.endsWith('/'));
    const preferred =
      names.find((n) => /(^|\/)score\.xml$/i.test(n)) ||
      names.find((n) => /\.(musicxml|xml)$/i.test(n) && !/META-INF/i.test(n)) ||
      names.find((n) => /\.(musicxml|xml)$/i.test(n));
    if (!preferred) {
      throw new Error(`MXL archive from ${sourceUrl} contained no MusicXML file.`);
    }
    return strFromU8(files[preferred]).trim();
  }

  function isAllowedOpenScoreUrl(rawUrl: string): URL | null {
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return null;
    }
    if (parsed.protocol !== 'https:') return null;
    if (!OPENSCORE_HOST_ALLOWLIST.has(parsed.hostname)) return null;
    // Only OpenScore Lieder corpus paths for GitHub raw.
    if (parsed.hostname === 'raw.githubusercontent.com') {
      const pathLower = parsed.pathname.toLowerCase();
      if (!pathLower.includes('/openscore/lieder/')) return null;
      if (!/\.(mxl|musicxml|xml)(\?|$)/i.test(parsed.pathname + parsed.search) && !parsed.pathname.match(/\.(mxl|musicxml|xml)$/i)) {
        return null;
      }
    }
    return parsed;
  }

  // Proxy-fetch OpenScore MusicXML / MXL (avoid browser CORS; unpack MXL ZIP).
  app.post('/api/openscore/fetch', async (req, res) => {
    try {
      const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
      if (!rawUrl) {
        return res.status(400).json({ error: 'Missing OpenScore URL.' });
      }
      const parsed = isAllowedOpenScoreUrl(rawUrl);
      if (!parsed) {
        return res.status(400).json({ error: 'URL host or path is not allowlisted for OpenScore fetch.' });
      }

      const upstream = await fetch(parsed.toString(), {
        headers: { Accept: 'application/octet-stream, application/xml, text/xml, */*' },
      });
      if (!upstream.ok) {
        return res.status(502).json({ error: `OpenScore upstream returned ${upstream.status}.` });
      }
      const buffer = new Uint8Array(await upstream.arrayBuffer());
      if (buffer.byteLength === 0) {
        return res.status(502).json({ error: 'OpenScore upstream returned an empty file.' });
      }
      if (buffer.byteLength > 8 * 1024 * 1024) {
        return res.status(413).json({ error: 'OpenScore file is too large (>8MB).' });
      }

      const musicXml = extractMusicXmlFromBytes(buffer, parsed.toString());
      if (!musicXml || musicXml.length < 32) {
        return res.status(502).json({ error: 'Could not extract MusicXML from OpenScore file.' });
      }
      return res.json({ musicXml, sourceUrl: parsed.toString() });
    } catch (err: any) {
      console.error('OpenScore fetch error:', err?.message || err);
      return res.status(500).json({ error: err?.message || 'Could not fetch OpenScore sheet.' });
    }
  });

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', serverTime: new Date().toISOString() });
  });

  // High-Accuracy Sheet Music Image / PDF to piano notation.
  // Provider is chosen by the user: Gemini or Codex.
  app.post('/api/convert-sheet', async (req, res) => {
    try {
      const { imageBase64, mimeType, fileName, targetKeyMode = '64Key', provider: requestedProvider, apiKey: requestedApiKey } = req.body;
      const provider = resolveProvider(requestedProvider);

      if (!imageBase64) {
        return res.status(400).json({ error: 'No image or sheet data provided' });
      }

      const apiKey = resolveApiKey(provider, requestedApiKey);
      if (!apiKey) {
        const hint = provider === 'codex'
          ? 'No Codex API key. Enter one in the converter, or set CODEX_API_KEY (or OPENAI_API_KEY) on the server.'
          : 'No Gemini API key. Enter one in the converter, or set GEMINI_API_KEY on the server.';
        return res.status(400).json({ error: hint });
      }

      const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
      const detectedMime = mimeType || 'image/png';
      const is64Key = targetKeyMode === '64Key';
      const prompt = buildSheetPrompt(is64Key);
      const transcribe = (promptText: string) =>
        provider === 'codex'
          ? generateWithCodex(apiKey, promptText, cleanBase64, detectedMime, fileName || 'sheet.png')
          : generateWithGemini(apiKey, promptText, cleanBase64, detectedMime);

      let { text, modelUsed } = await transcribe(prompt);
      if (!hasPlayableNotation(text || '')) {
        console.warn('Sheet model returned prose instead of RH/LH note lines; requesting a notation repair.');
        const repaired = await transcribe(buildRepairPrompt(is64Key, text || ''));
        text = repaired.text;
        modelUsed = repaired.modelUsed;
      }

      if (!hasPlayableNotation(text || '')) {
        return res.status(422).json({
          error:
            'The model described the sheet but did not return playable notes such as "RH: Bb4:1.0 F4:0.5" and "LH: Bb2:2.0". Try the other engine, or upload a straighter scan.',
        });
      }

      const parsed = parseTranscription((text || '').trim(), fileName);

      return res.json({
        success: true,
        provider,
        modelUsed,
        ...parsed,
      });
    } catch (err: any) {
      console.error('Error converting piano sheet:', err?.message || err);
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
