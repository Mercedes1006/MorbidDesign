# The Morbid Atelier — Phase III · The Grand Atelier

An archival dark-art creative laboratory built with **React 19 + TypeScript + Vite**, backed by **IndexedDB** persistence and full backward compatibility with **Phase II (`schemaVersion: 2`)** JSON backups.

## Chambers & Capabilities

1. **Darkroom Studio & Batch Variation Matrix**
   - Weighted motif token composer (`(token:1.25)` syntax) with lock toggles and live compiled prompt preview
   - One-click negative exclusion packs (*Digital Artifacts*, *Modern Anachronisms*, *Flat Illumination*, *Structural Flaws*)
   - Systematic **Batch Variation Matrix** across Seeds, Quality Tiers (`economy`, `balanced`, `masterpiece`), Style Blends, or Aspect Ratios
   - Built-in deterministic **Atelier Darkroom Engine** (offline Canvas etching/chiaroscuro plate synthesizer at `$0.00`)

2. **Prompt & Vocabulary Laboratory · Prompt Alchemist & Morbid Oracle**
   - **The Prompt Alchemist**: transmute plain-English ideas into weighted archival prompts across 6 Alchemical Schools (instant offline or distilled via Gemini 2.5 Flash) with a real-time **Prompt Diagnostic & Conflict Detector** (6-pillar completeness score + one-click auto-fixes)
   - **The Morbid Oracle (24-Card Darkroom Arcana)**: draw 3-card Alchemical Triad Tarot spreads (*The Vessel*, *The Illumination*, *The Alchemy*) with custom engraved SVG sigils, Upright/Reversed flips, card locking, and one-click Studio conjuration
   - Curated + custom gothic, macabre, botanical, anatomical, and fine-art printmaking lexicon across 9 categories, Style Blending Matrix, and word-level visual prompt diffing

3. **Preset Forge**
   - Semantic versioned presets (`v1.0` → `v1.1` / `v2.0`) with changelogs, lock protection, cloning, and one-click revision rollback

4. **Curated Gallery, Museum Lightbox & A/B Comparator**
   - Grid, Masonry, and Catalog Table views with archival mat framing
   - Multi-facet filtering (series, tier, provider, rating, favorites, seed/prompt search) and bulk actions
   - Fullscreen Lightbox with zoom, editable notes/tags/ratings, pigment swatch copy, and variation spawning
   - Interactive **A/B Curtain Slider** & side-by-side comparator with synchronized prompt diff

5. **Exhibition Series, Contact Sheets & Zines**
   - Sequence plates into curated series with cover selection and curatorial statements
   - Export high-resolution **PNG Archival Contact Sheets** and print-ready **HTML Exhibition Zines**

6. **Reference & Moodboard Studio**
   - Drag-and-drop image upload with automatic client-side Canvas 6-pigment extraction
   - Per-reference Style / Composition / Pigment Color influence sliders, curatorial board notes, and real visual reference conditioning with **Gemini 2.5 Flash Image**

7. **Multi-Provider Backends, Spending Lock & Usage Ledger**
   - Supports **Atelier Darkroom (Offline `$0.00`)**, **Google Gemini 2.5 Flash Image / Imagen 4**, **OpenAI Images**, **Replicate (FLUX/SDXL)**, and **Local Stable Diffusion / ComfyUI (`$0.00`)** with live connection testing
   - Enforces `zeroPaidSpendingMode`, two-step `spendingLockEngaged`, `dailyRequestLimit`, `monthlyBudgetUsd`, and per-tier `estimatedCostPerImage`
   - Immutable audit ledger with status filtering and CSV export

8. **Telemetry Analytics, Schema-Safe Backup Vault & Live Deployment**
   - Custom SVG tier charts, lexicon motif fingerprint, and zero-spend savings telemetry
   - Import/export both **Phase II (`schemaVersion: 2`)** and **Phase III (`schemaVersion: 3`)** JSON backups with pre-import validation and Merge/Replace modes
   - Three workspace themes (*Noir Silver*, *Crimson Noir*, *Alabaster*), dripping-gore Nosifer masthead, `⌘K` Command Palette, and global keyboard shortcuts (`?`)
   - Automated **GitHub Pages** deployment via `.github/workflows/deploy.yml` on push to `main`

## Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```
