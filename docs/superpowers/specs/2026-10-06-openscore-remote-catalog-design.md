# Phase 2: OpenScore Remote Catalog (Approach A)

## Goal
Browse a curated piano-friendly OpenScore subset inside Discover, fetch MusicXML/MXL on demand via a server proxy, convert with the existing MusicXML parser, and save into `converted-sheets/`.

## Decisions
- Source: OpenScore Lieder (CC0 MusicXML/MXL on GitHub raw)
- Scope: curated piano-friendly subset (not full corpus)
- Download: on-demand fetch → convert → save
- UI: Discover sub-toggle **Local / OpenScore**

## Architecture
1. `src/data/openScoreCatalog.ts` — offline-browsable curated index with `musicXmlUrl`
2. `POST /api/openscore/fetch` — allowlisted URL fetch; unpack `.mxl` (ZIP) to MusicXML text
3. Client converts via `convertMusicXml` → `saveConvertedSheet` / Sheet Player preview
4. Installed detection: case-insensitive title match against My Library (same as Phase 1)

## Allowlisted hosts
- `raw.githubusercontent.com` (OpenScore/Lieder paths)
- `cdn.jsdelivr.net` (optional fallback)

## UI
- Discover → Local (Phase 1) / OpenScore (Phase 2)
- Cards: Download + Preview; In Library + Play when installed
- Per-card loading/error states

## Out of scope
- Full Lieder browse, IMSLP PDFs, mirrored score cache, bulk download-all
