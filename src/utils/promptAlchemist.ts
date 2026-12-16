import type {
  ProviderConfig,
  StyleBlendEntry,
  StudioDraft,
  VocabCategory,
  WeightedToken,
} from '../types/atelier';
import { STYLE_BLEND_LIBRARY } from '../data/seedData';
import { fetchServerProviderStatus } from '../services/providers';

export type AlchemicalSchoolId =
  | 'flemish-chiaroscuro'
  | 'vesalian-plate'
  | 'gothic-nocturne'
  | 'collodion-spectral'
  | 'velvet-mezzotint'
  | 'crimson-reliquary';

export type MacabreIntensity = 'subtle' | 'dramatic' | 'visceral';

export interface AlchemicalSchool {
  id: AlchemicalSchoolId;
  name: string;
  subtitle: string;
  medium: string;
  lighting: string;
  atmosphere: string;
  palette: string;
  texture: string;
  composition: string;
  negative: string;
  styleIds: [string, string];
  tags: string[];
}

export const ALCHEMICAL_SCHOOLS: AlchemicalSchool[] = [
  {
    id: 'flemish-chiaroscuro',
    name: 'Flemish Chiaroscuro',
    subtitle: 'Candlelit oil tenebrism & museum vanitas depth',
    medium: 'Old Master glazed oil on dark linen',
    lighting: 'piercing Caravaggio candlelit tenebrism',
    atmosphere: 'hushed cabinet-of-curiosities stillness',
    palette: 'lampblack, bone ivory, and oxidized silver patina',
    texture: 'fine aged oil craquelure under darkened museum varnish',
    composition: 'pyramidal Dutch still-life arrangement with deep obsidian negative space',
    negative: 'plastic gloss, flat daylight, neon glow, modern typography, CGI render, watermark',
    styleIds: ['style-tenebrism', 'style-vanitas'],
    tags: ['chiaroscuro', 'vanitas', 'oil'],
  },
  {
    id: 'vesalian-plate',
    name: 'Vesalian Anatomical Folio',
    subtitle: '17th-century intaglio engraving & mineral wash',
    medium: '17th-century copperplate intaglio engraving with delicate hand-tinted wash',
    lighting: 'even archival folio illumination with deep engraved tonal hatching',
    atmosphere: 'clinical antiquarian natural history taxonomy',
    palette: 'soot ink, dried oxblood crimson, and oxidized verdigris on foxed parchment',
    texture: 'heavy deckled cotton rag parchment with organic foxing and plate-mark impression',
    composition: 'centered scientific specimen plate with generous archival margins',
    negative: 'text labels, garbled lettering, 3D render, glossy highlights, neon colors, watermark',
    styleIds: ['style-copperplate', 'style-anatomical'],
    tags: ['copperplate', 'anatomical', 'folio'],
  },
  {
    id: 'gothic-nocturne',
    name: 'Gothic Ruin Nocturne',
    subtitle: 'Sublime moonlit masonry & drifting incense mist',
    medium: 'moody Early German Romantic oil painting on dark canvas',
    lighting: 'cold diagonal shaft of silver moonlight piercing drifting mist',
    atmosphere: 'damp nocturnal limestone chill and solemn memento mori melancholy',
    palette: 'obsidian slate, cold pewter, lunar mist, and solitary amber candlewick',
    texture: 'weathered limestone grain, wet slate sheen, and atmospheric brushwork',
    composition: 'deep architectural one-point perspective framed by pointed lancet arches',
    negative: 'daytime blue sky, modern clothing, cartoon outlines, flat studio lighting, watermark',
    styleIds: ['style-romantic', 'style-tenebrism'],
    tags: ['nocturne', 'gothic', 'moonlight'],
  },
  {
    id: 'collodion-spectral',
    name: 'Wet-Plate Spectral Ambrotype',
    subtitle: '1860s silver-nitrate glass negative & Petzval swirl',
    medium: '1864 wet-plate collodion ambrotype on blackened glass',
    lighting: 'austere north-facing skylight carving stark silver highlights',
    atmosphere: 'uncanny Victorian séance stillness with faint long-exposure ghosting',
    palette: 'tarnished silver-gelatin monochrome, charcoal black, and oxidized pewter',
    texture: 'chemical silver-nitrate pour artifacts, micro-scratches, and vignette corners',
    composition: 'shallow Petzval brass lens focal plane with swirling peripheral blur',
    negative: 'oversaturated color, crisp modern HDR, digital smartphone look, glossy skin, watermark',
    styleIds: ['style-collodion', 'style-daguerreotype'],
    tags: ['collodion', 'ambrotype', 'spectral'],
  },
  {
    id: 'velvet-mezzotint',
    name: 'Velvet Mezzotint (Manière Noire)',
    subtitle: 'Burnished bone-white highlights emerging from pitch soot',
    medium: 'richly burnished 18th-century mezzotint print',
    lighting: 'dramatic raking rim light scraping pure form out of absolute darkness',
    atmosphere: 'austere nocturnal introspection suspended in velvety black void',
    palette: 'carbon lampblack, smoky graphite, and luminous chalk ivory',
    texture: 'dense velvety mezzotint rocker grain pressed onto heavy laid paper',
    composition: 'tightly cropped sculptural focal silhouette against impenetrable void',
    negative: 'flat gray midtones, pastel colors, vector lines, modern glossy finish, watermark',
    styleIds: ['style-mezzotint', 'style-copperplate'],
    tags: ['mezzotint', 'noir', 'printmaking'],
  },
  {
    id: 'crimson-reliquary',
    name: 'Crimson Reliquary Gothic',
    subtitle: 'Visceral arterial crimson, tarnished metalwork & bone',
    medium: 'dark gothic ceremonial still-life painting with tactile metallic leaf',
    lighting: 'low candlelit raking crimson-tinted rim light against pitch shadow',
    atmosphere: 'solemn baroque ossuary reverence steeped in myrrh and wax',
    palette: 'deep carbon black, dried arterial crimson, bone white, and cold tarnished pewter',
    texture: 'hammered oxidized metal, crushed obsidian velvet, and cracked wax drips',
    composition: 'symmetrical altar-like reliquary framing with dramatic chiaroscuro depth',
    negative: 'bright cartoon blood, neon pink, plastic CGI, flat daylight, text watermark',
    styleIds: ['style-reliquary', 'style-tenebrism'],
    tags: ['crimson', 'reliquary', 'gothic'],
  },
];

export interface PromptDiagnostic {
  id: string;
  severity: 'conflict' | 'warning' | 'missing';
  title: string;
  detail: string;
  fixLabel?: string;
  applyFix?: (draft: StudioDraft) => StudioDraft;
}

export interface PromptHealthReport {
  score: number;
  pillars: Array<{
    key: VocabCategory;
    label: string;
    covered: boolean;
  }>;
  diagnostics: PromptDiagnostic[];
}

export function analyzePromptHealth(draft: StudioDraft): PromptHealthReport {
  const fullText = [
    draft.freeformPrompt,
    ...draft.tokens.map((t) => t.text),
    ...draft.styleBlend.map((s) => s.directive),
  ]
    .join(' ')
    .toLowerCase();

  const hasCat = (cat: VocabCategory, regex: RegExp) =>
    draft.tokens.some((t) => t.category === cat) || regex.test(fullText);

  const pillars: PromptHealthReport['pillars'] = [
    {
      key: 'subject',
      label: 'Subject',
      covered: hasCat(
        'subject',
        /moth|skull|cranium|heart|cloister|abbey|astrolabe|reliquary|flower|rose|hellebore|raven|portrait|figure|vessel|cathedral|crypt|apothecary/,
      ),
    },
    {
      key: 'medium',
      label: 'Medium',
      covered: hasCat(
        'medium',
        /oil|engraving|copperplate|watercolor|collodion|ambrotype|mezzotint|woodcut|etching|painting|lithograph|daguerreotype|charcoal/,
      ),
    },
    {
      key: 'lighting',
      label: 'Lighting',
      covered: hasCat(
        'lighting',
        /tenebrism|chiaroscuro|candle|moonlight|shadow|window light|rim light|glow|skylight|tallow|lantern|eclipse/,
      ),
    },
    {
      key: 'atmosphere',
      label: 'Atmosphere',
      covered: hasCat(
        'atmosphere',
        /stillness|smoke|incense|mist|fog|melancholy|damp|chill|quiet|nocturnal|hush|gothic|solemn/,
      ),
    },
    {
      key: 'palette',
      label: 'Palette',
      covered: hasCat(
        'palette',
        /lampblack|ivory|oxblood|crimson|verdigris|pewter|obsidian|sepia|monochrome|bistre|slate|silver|bone/,
      ),
    },
    {
      key: 'texture',
      label: 'Texture',
      covered: hasCat(
        'texture',
        /craquelure|parchment|vellum|velvet|patina|grain|hatching|foxed|varnish|stone|wax|linen|paper/,
      ),
    },
  ];

  const diagnostics: PromptDiagnostic[] = [];

  // 1. Conflicting lighting check
  if (
    /tenebrism|candlelit|moonlight|pitch shadow|nocturne/.test(fullText) &&
    /midday|bright sun|sunny|studio white background|high-key|daylight/.test(fullText)
  ) {
    diagnostics.push({
      id: 'conf-light',
      severity: 'conflict',
      title: 'Conflicting Illumination Directives',
      detail:
        'Prompt mixes nocturnal/tenebrist darkness with bright daylight or high-key studio lighting, which flattens shadow contrast.',
      fixLabel: 'Exclude flat daylight',
      applyFix: (d) => ({
        ...d,
        negativePrompt: d.negativePrompt.includes('flat daylight')
          ? d.negativePrompt
          : `${d.negativePrompt ? `${d.negativePrompt}, ` : ''}flat daylight, bright high-key studio lighting`,
      }),
    });
  }

  // 2. Conflicting medium check
  if (
    /copperplate|engraving|woodcut|etching|mezzotint/.test(fullText) &&
    /3d render|octane|unreal engine|dslr|photograph|photorealistic/.test(fullText)
  ) {
    diagnostics.push({
      id: 'conf-medium',
      severity: 'conflict',
      title: 'Printmaking vs. Modern 3D/Photo Clash',
      detail:
        'Combining intaglio printmaking terms with 3D/photorealistic keywords causes muddy hybrid textures.',
      fixLabel: 'Add 3D/CGI to Negatives',
      applyFix: (d) => ({
        ...d,
        negativePrompt: `${d.negativePrompt ? `${d.negativePrompt}, ` : ''}3D render, CGI gloss, photorealistic DSLR`,
      }),
    });
  }

  // 3. Over-weighted token warning
  const overWeighted = draft.tokens.filter((t) => t.weight > 1.55);
  if (overWeighted.length >= 2) {
    diagnostics.push({
      id: 'warn-weights',
      severity: 'warning',
      title: `${overWeighted.length} Tokens Exceed 1.55× Weight`,
      detail:
        'Multiple extreme weights (>1.55×) can over-saturate contrast and introduce visual artifacts in diffusion models.',
      fixLabel: 'Normalize Weights',
      applyFix: (d) => ({
        ...d,
        tokens: d.tokens.map((t) =>
          t.weight > 1.45 ? { ...t, weight: 1.35 } : t,
        ),
      }),
    });
  }

  // 4. Duplicate token check
  const seen = new Set<string>();
  const hasDup = draft.tokens.some((t) => {
    const key = t.text.trim().toLowerCase();
    if (seen.has(key)) return true;
    seen.add(key);
    return false;
  });
  if (hasDup) {
    diagnostics.push({
      id: 'warn-dups',
      severity: 'warning',
      title: 'Duplicate Motif Tokens Detected',
      detail: 'Repeated tokens waste prompt budget and skew relative weighting.',
      fixLabel: 'Deduplicate Tokens',
      applyFix: (d) => {
        const s = new Set<string>();
        return {
          ...d,
          tokens: d.tokens.filter((t) => {
            const k = t.text.trim().toLowerCase();
            if (s.has(k)) return false;
            s.add(k);
            return true;
          }),
        };
      },
    });
  }

  // 5. Missing negative exclusions
  if (draft.negativePrompt.trim().length < 15) {
    diagnostics.push({
      id: 'miss-neg',
      severity: 'missing',
      title: 'Thin Negative Exclusion Guard',
      detail:
        'Without explicit negative exclusions, image models often inject glossy CGI sheen, watermarks, or garbled text labels.',
      fixLabel: 'Inject Archival Negatives',
      applyFix: (d) => ({
        ...d,
        negativePrompt:
          'neon glow, plastic CGI gloss, flat daylight, text labels, watermarks, modern typography, oversaturated pastels',
      }),
    });
  }

  // 6. Missing pillar auto-fix suggestions
  const missingSuggestions: Record<VocabCategory, { text: string; weight: number }> = {
    subject: { text: "death's-head hawkmoth on tarnished glass reliquary", weight: 1.25 },
    medium: { text: 'Old Master glazed oil on dark linen', weight: 1.25 },
    lighting: { text: 'piercing Caravaggio candlelit tenebrism', weight: 1.3 },
    atmosphere: { text: 'hushed cabinet-of-curiosities stillness with drifting incense smoke', weight: 1.15 },
    palette: { text: 'lampblack, bone ivory, and dried oxblood crimson palette', weight: 1.2 },
    texture: { text: 'fine aged oil craquelure and darkened museum varnish', weight: 1.15 },
    composition: { text: 'centered archival specimen framing with deep vignette', weight: 1.15 },
    era: { text: '17th-century Flemish baroque', weight: 1.1 },
    negative: { text: 'watermark, text labels', weight: 1.2 },
  };

  for (const p of pillars) {
    if (!p.covered) {
      const sug = missingSuggestions[p.key];
      diagnostics.push({
        id: `miss-${p.key}`,
        severity: 'missing',
        title: `Missing ${p.label} Anchor`,
        detail: `Adding an explicit ${p.label.toLowerCase()} directive sharpens stylistic consistency across seeds.`,
        fixLabel: `+ Add ${p.label}`,
        applyFix: (d) => ({
          ...d,
          tokens: [
            ...d.tokens,
            {
              id: `fix-${p.key}-${Date.now()}`,
              text: sug.text,
              weight: sug.weight,
              category: p.key,
              locked: false,
            },
          ],
        }),
      });
    }
  }

  const coveredCount = pillars.filter((p) => p.covered).length;
  const conflictPenalty = diagnostics.filter((d) => d.severity === 'conflict').length * 14;
  const warningPenalty = diagnostics.filter((d) => d.severity === 'warning').length * 7;
  const negBonus = draft.negativePrompt.trim().length >= 15 ? 10 : 0;
  const score = Math.max(
    10,
    Math.min(100, Math.round((coveredCount / pillars.length) * 90 + negBonus - conflictPenalty - warningPenalty)),
  );

  return { score, pillars, diagnostics };
}

export function transmuteIdeaOffline(
  rawIdea: string,
  schoolId: AlchemicalSchoolId,
  intensity: MacabreIntensity,
  currentDraft: StudioDraft,
): StudioDraft {
  const school =
    ALCHEMICAL_SCHOOLS.find((s) => s.id === schoolId) ?? ALCHEMICAL_SCHOOLS[0];
  const cleanIdea = rawIdea.trim() || 'antique silver reliquary on a dark oak altar';
  const weightBoost = intensity === 'visceral' ? 0.1 : intensity === 'subtle' ? -0.05 : 0;

  const intensityTone =
    intensity === 'visceral'
      ? 'stark bone-chilling gothic intensity, deep arterial shadows, visceral weathered decay'
      : intensity === 'subtle'
        ? 'restrained poetic melancholy, refined museum elegance, whisper-quiet chiaroscuro'
        : 'dramatic dark-romantic chiaroscuro, museum archival gravitas';

  const tokens: WeightedToken[] = [
    {
      id: `alc-sub-${Date.now()}`,
      text: cleanIdea,
      weight: Number((1.25 + weightBoost).toFixed(2)),
      category: 'subject',
      locked: true,
    },
    {
      id: `alc-med-${Date.now() + 1}`,
      text: school.medium,
      weight: Number((1.25 + weightBoost * 0.5).toFixed(2)),
      category: 'medium',
    },
    {
      id: `alc-lgt-${Date.now() + 2}`,
      text: school.lighting,
      weight: Number((1.3 + weightBoost).toFixed(2)),
      category: 'lighting',
    },
    {
      id: `alc-atm-${Date.now() + 3}`,
      text: school.atmosphere,
      weight: 1.15,
      category: 'atmosphere',
    },
    {
      id: `alc-pal-${Date.now() + 4}`,
      text: school.palette,
      weight: 1.2,
      category: 'palette',
    },
    {
      id: `alc-tex-${Date.now() + 5}`,
      text: school.texture,
      weight: 1.15,
      category: 'texture',
    },
  ];

  const styleBlend: StyleBlendEntry[] = school.styleIds
    .map((sid, idx) => {
      const lib = STYLE_BLEND_LIBRARY.find((x) => x.id === sid);
      if (!lib) return null;
      return { ...lib, weight: idx === 0 ? 75 : 45 };
    })
    .filter((x): x is StyleBlendEntry => Boolean(x));

  const titleWords = cleanIdea
    .replace(/[^a-zA-Z0-9\s'-]/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return {
    ...currentDraft,
    title: `Alchemical Study — ${titleWords || school.name}`,
    freeformPrompt: `${school.composition}, ${intensityTone}`,
    tokens,
    negativePrompt: school.negative,
    styleBlend,
    tags: Array.from(new Set(['alchemist', ...school.tags])),
    seed: currentDraft.seedLocked
      ? currentDraft.seed
      : Math.floor(100000 + Math.random() * 899999),
  };
}

export async function transmuteIdeaWithGemini(
  rawIdea: string,
  schoolId: AlchemicalSchoolId,
  intensity: MacabreIntensity,
  currentDraft: StudioDraft,
  googleConfig: ProviderConfig,
): Promise<{ ok: boolean; draft?: StudioDraft; error?: string }> {
  const school =
    ALCHEMICAL_SCHOOLS.find((s) => s.id === schoolId) ?? ALCHEMICAL_SCHOOLS[0];
  const serverStatus = await fetchServerProviderStatus();
  const trimmedKey = googleConfig.apiKey.trim();
  const useProxy = serverStatus.google && !trimmedKey;

  if (!trimmedKey && !useProxy) {
    return {
      ok: false,
      error: 'No Google API key configured. Use Offline Transmute or add your key in Ledger & Guardrails.',
    };
  }

  const base = useProxy
    ? '/api/google/v1beta'
    : googleConfig.endpointUrl.replace(/\/$/, '') ||
      'https://generativelanguage.googleapis.com/v1beta';

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (trimmedKey) headers['x-goog-api-key'] = trimmedKey;

  const instruction = `You are the Prompt Alchemist for "The Morbid Atelier", an archival fine-art dark-romantic image studio.
Transform this user concept into a museum-grade dark-art prompt JSON object (NO markdown fences, raw JSON only):
Concept: "${rawIdea.trim()}"
Artistic School: ${school.name} (${school.subtitle})
Macabre Intensity: ${intensity}

Return EXACTLY this JSON shape:
{
  "title": "short evocative archival plate title",
  "freeformPrompt": "1-2 sentence vivid fine-art composition & narrative description",
  "negativePrompt": "comma-separated list of visual artifacts to exclude",
  "tokens": [
    { "text": "concise visual phrase", "weight": 1.25, "category": "subject|medium|lighting|atmosphere|palette|composition|texture" }
  ],
  "tags": ["3-5 lowercase tags"]
}
Provide 5 to 6 rich tokens with weights between 1.05 and 1.40.`;

  try {
    const res = await fetch(`${base}/models/gemini-2.5-flash:generateContent`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: instruction }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.85,
        },
      }),
    });

    if (!res.ok) {
      const txt = await res.text();
      return { ok: false, error: `Gemini text alchemy failed (${res.status}): ${txt.slice(0, 150)}` };
    }

    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    const parsed = JSON.parse(rawText.replace(/^```json\s*|\s*```$/g, '').trim()) as {
      title?: string;
      freeformPrompt?: string;
      negativePrompt?: string;
      tokens?: Array<{ text: string; weight?: number; category?: VocabCategory }>;
      tags?: string[];
    };

    const fallback = transmuteIdeaOffline(rawIdea, schoolId, intensity, currentDraft);
    const validCats = new Set<VocabCategory>([
      'subject',
      'medium',
      'lighting',
      'atmosphere',
      'palette',
      'composition',
      'era',
      'texture',
      'negative',
    ]);

    const tokens: WeightedToken[] =
      Array.isArray(parsed.tokens) && parsed.tokens.length > 0
        ? parsed.tokens.slice(0, 7).map((t, i) => ({
            id: `gem-alc-${Date.now()}-${i}`,
            text: String(t.text ?? '').trim(),
            weight: Math.max(0.5, Math.min(1.5, Number(t.weight ?? 1.2))),
            category: t.category && validCats.has(t.category) ? t.category : 'subject',
            locked: i === 0,
          }))
        : fallback.tokens;

    return {
      ok: true,
      draft: {
        ...fallback,
        title: parsed.title?.trim() || fallback.title,
        freeformPrompt: parsed.freeformPrompt?.trim() || fallback.freeformPrompt,
        negativePrompt: parsed.negativePrompt?.trim() || fallback.negativePrompt,
        tokens,
        tags:
          Array.isArray(parsed.tags) && parsed.tags.length > 0
            ? parsed.tags.map((x) => String(x).toLowerCase().replace(/\s+/g, '-'))
            : fallback.tags,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to parse Gemini alchemy output.',
    };
  }
}
