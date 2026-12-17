import React from 'react';
import {
  Archive,
  ArrowRight,
  Compass,
  Eye,
  Flame,
  FlaskConical,
  FolderKanban,
  KeyRound,
  Palette,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type {
  Artwork,
  ChamberId,
  SeriesCollection,
  UsageSettings,
} from '../types/atelier';

interface HomeChamberProps {
  artworks: Artwork[];
  series: SeriesCollection[];
  presetCount: number;
  todayCount: number;
  usageSettings: UsageSettings;
  onNavigate: (chamber: ChamberId, promptLabTab?: 'alchemist' | 'oracle' | 'lexicon') => void;
  onLoadExampleIntoStudio: (artwork: Artwork) => void;
  onInspectArtwork: (artwork: Artwork) => void;
  onOpenCommandPalette: () => void;
}

const EXAMPLE_RECIPES = [
  {
    artworkId: 'art-moth-reliquary',
    badge: 'Flemish Oil · 3:4',
    blurb: 'Candlelit glass cloche, death’s-head hawkmoth, dried hellebore & aged craquelure.',
  },
  {
    artworkId: 'art-anatomical-botanical',
    badge: 'Copperplate · 3:4',
    blurb: '17th-century intaglio hatching with dried oxblood and luna-moth verdigris wash.',
  },
  {
    artworkId: 'art-cathedral-nocturne',
    badge: 'Gothic Nocturne · 4:3',
    blurb: 'Cold diagonal moonlight across ruined limestone vaults and drifting incense smoke.',
  },
  {
    artworkId: 'art-vanitas-still-life',
    badge: 'Dutch Vanitas · 1:1',
    blurb: 'Cracked bisque skull, brass astrolabe, crimson damask roses & black-sand hourglass.',
  },
];

export const HomeChamber: React.FC<HomeChamberProps> = ({
  artworks,
  series,
  presetCount,
  todayCount,
  usageSettings,
  onNavigate,
  onLoadExampleIntoStudio,
  onInspectArtwork,
  onOpenCommandPalette,
}) => {
  const pathways: Array<{
    id: string;
    eyebrow: string;
    title: string;
    description: string;
    example: string;
    cta: string;
    icon: React.FC<{ size?: number }>;
    action: () => void;
  }> = [
    {
      id: 'path-alchemist',
      eyebrow: 'Start From Any Idea',
      title: 'Transmute a Rough Idea into a Prompt',
      description:
        'Type plain English and let the Prompt Alchemist weave weighted tokens, style blends, and negative exclusions — offline or with Gemini 2.5.',
      example: '“a plague doctor examining glowing pale fungi in a flooded abbey library”',
      cta: 'Open Prompt Alchemist',
      icon: FlaskConical,
      action: () => onNavigate('prompt-lab', 'alchemist'),
    },
    {
      id: 'path-oracle',
      eyebrow: 'Creative Spark',
      title: 'Draw a 3-Card Morbid Oracle Spread',
      description:
        'Pull The Vessel, The Illumination, and The Alchemy from our 24-card darkroom Tarot deck — upright or reversed — and conjure straight to Studio.',
      example: 'The Tarnished Cloche · Caravaggio’s Flame (Reversed) · Wet-Plate Silver',
      cta: 'Draw Oracle Spread',
      icon: Sparkles,
      action: () => onNavigate('prompt-lab', 'oracle'),
    },
    {
      id: 'path-studio',
      eyebrow: 'Direct Exposure',
      title: 'Compose & Expose in Darkroom Studio',
      description:
        'Fine-tune weighted motif sliders, pick a quality tier, or launch a Batch Variation Matrix across multiple seeds, styles, or aspect ratios.',
      example: 'Single Plate ($0.00 Offline or Live API) · Seed & Style Matrix Sweeps',
      cta: 'Enter Darkroom Studio',
      icon: Flame,
      action: () => onNavigate('studio'),
    },
    {
      id: 'path-moodboard',
      eyebrow: 'Visual Conditioning',
      title: 'Build a Moodboard & Extract Pigments',
      description:
        'Drop inspiration images to auto-extract 6 archival pigments, dial style/color weights, and pin them to guide Gemini 2.5 Flash Image visually.',
      example: 'Auto Canvas pigment extraction · Pin board directly to Studio',
      cta: 'Open Moodboards',
      icon: Palette,
      action: () => onNavigate('moodboards'),
    },
    {
      id: 'path-series',
      eyebrow: 'Curate & Print',
      title: 'Curate Exhibition Series & Contact Sheets',
      description:
        'Sequence plates into storyboards, compare iterations with the A/B Curtain Slider, and export high-res PNG Contact Sheets or printable HTML Zines.',
      example: `${series.length} active series · PNG proofs & print-ready exhibition catalogs`,
      cta: 'Curate Series & Zines',
      icon: FolderKanban,
      action: () => onNavigate('series'),
    },
    {
      id: 'path-keys',
      eyebrow: 'Providers & Backups',
      title: 'Connect Live AI Providers or Import Backup',
      description:
        'Configure Google Gemini 2.5 / Imagen 4, OpenAI, Replicate, or Local SD — protected by your Spending Lock — or import a Phase II/III JSON backup.',
      example: usageSettings.zeroPaidSpendingMode
        ? 'Zero-Paid Mode active ($0.00 lock) · Click to manage API keys'
        : 'Live API mode open · Monthly budget ceiling enforced',
      cta: 'Providers & Guardrails',
      icon: KeyRound,
      action: () => onNavigate('ledger'),
    },
  ];

  const examplePlates = EXAMPLE_RECIPES.map((rec) => ({
    ...rec,
    artwork: artworks.find((a) => a.id === rec.artworkId) ?? null,
  })).filter((x): x is typeof x & { artwork: Artwork } => Boolean(x.artwork));

  return (
    <div className="stack" style={{ gap: 22 }}>
      {/* Hero Orientation Banner */}
      <section className="panel home-hero">
        <div className="home-hero-inner">
          <div className="stack-sm" style={{ maxWidth: 680 }}>
            <div className="row wrap" style={{ gap: 8 }}>
              <span className="badge badge-oxblood">
                <Compass size={11} /> ATELIER ORIENTATION
              </span>
              <span className="badge">
                {artworks.length} archived plates · {presetCount} presets · {todayCount}/
                {usageSettings.dailyRequestLimit} quota today
              </span>
            </div>
            <h2 className="home-hero-title">What do you want to create today?</h2>
            <p className="secondary" style={{ margin: 0, fontSize: 14.5, lineHeight: 1.6 }}>
              Choose a starting path below or load one of the curated dark-art recipes into the
              Darkroom Studio. Everything saves automatically in your browser’s IndexedDB — and
              your Spending Lock protects you until you’re ready for live API exposures.
            </p>
          </div>

          <div className="row wrap" style={{ gap: 10 }}>
            <button
              id="home-start-studio-btn"
              className="btn btn-primary"
              onClick={() => onNavigate('studio')}
            >
              <Flame size={15} /> Open Darkroom Studio <ArrowRight size={14} />
            </button>
            <button
              className="btn"
              onClick={() => onNavigate('prompt-lab', 'oracle')}
            >
              <Sparkles size={15} /> Draw Oracle Cards
            </button>
            <button className="btn btn-ghost" onClick={onOpenCommandPalette}>
              Search Everything <span className="kbd">⌘K</span>
            </button>
          </div>
        </div>
      </section>

      {/* Guided Action Pathways */}
      <section className="stack-sm">
        <div className="row-between wrap">
          <div>
            <div className="panel-eyebrow">Guided Workflows</div>
            <h2 style={{ fontSize: 26 }}>Choose Your Starting Chamber</h2>
          </div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => onNavigate('vault')}
          >
            <Archive size={13} /> Import / Export Backup JSON
          </button>
        </div>

        <div className="grid-3">
          {pathways.map((p) => {
            const Icon = p.icon;
            return (
              <article
                key={p.id}
                id={p.id}
                className="panel guide-card"
                onClick={p.action}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    p.action();
                  }
                }}
              >
                <div className="row-between">
                  <span className="panel-eyebrow">{p.eyebrow}</span>
                  <span className="guide-icon-box">
                    <Icon size={16} />
                  </span>
                </div>
                <h3 className="guide-card-title">{p.title}</h3>
                <p className="secondary" style={{ margin: 0, fontSize: 13 }}>
                  {p.description}
                </p>
                <div className="guide-example-box">{p.example}</div>
                <div className="row-between" style={{ marginTop: 'auto', paddingTop: 6 }}>
                  <span className="font-mono" style={{ fontSize: 11.5, color: 'var(--ink-primary)' }}>
                    {p.cta}
                  </span>
                  <ArrowRight size={14} color="var(--accent-brass)" />
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Curated Example Recipes */}
      {examplePlates.length > 0 && (
        <section className="stack-sm">
          <div className="row-between wrap">
            <div>
              <div className="panel-eyebrow">Ready-to-Run Visual Recipes</div>
              <h2 style={{ fontSize: 26 }}>Try an Example in One Click</h2>
            </div>
            <button
              className="btn btn-sm"
              onClick={() => onNavigate('gallery')}
            >
              Browse Full Gallery ({artworks.length}) <ArrowRight size={13} />
            </button>
          </div>

          <div className="grid-4">
            {examplePlates.map(({ artwork, badge, blurb }) => (
              <article key={artwork.id} className="plate-card">
                <div
                  className="plate-frame matted aspect-uniform"
                  onClick={() => onInspectArtwork(artwork)}
                >
                  <img src={artwork.imageUrl} alt={artwork.title} loading="lazy" />
                  <span
                    className="badge"
                    style={{
                      position: 'absolute',
                      top: 10,
                      left: 10,
                      background: 'rgba(6, 7, 10, 0.86)',
                    }}
                  >
                    {badge}
                  </span>
                </div>
                <div className="plate-meta">
                  <div className="plate-title">{artwork.title}</div>
                  <p className="muted" style={{ margin: 0, fontSize: 12 }}>
                    {blurb}
                  </p>
                  {artwork.palette.length > 0 && (
                    <div className="swatch-strip">
                      {artwork.palette.slice(0, 6).map((sw, i) => (
                        <span
                          key={i}
                          className="swatch-chip"
                          style={{ background: sw.hex }}
                          title={`${sw.name} (${sw.hex})`}
                        />
                      ))}
                    </div>
                  )}
                  <div className="row" style={{ marginTop: 4 }}>
                    <button
                      className="btn btn-primary btn-xs"
                      style={{ flex: 1 }}
                      onClick={() => onLoadExampleIntoStudio(artwork)}
                    >
                      <Wand2 size={11} /> Load Recipe
                    </button>
                    <button
                      className="btn btn-xs"
                      onClick={() => onInspectArtwork(artwork)}
                      title="Inspect full prompt & pigments"
                    >
                      <Eye size={11} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Compact 3-Step Darkroom Flow */}
      <section className="panel">
        <div className="panel-body">
          <div className="grid-3">
            <div className="stack-sm">
              <span className="font-mono" style={{ fontSize: 11, color: 'var(--accent-oxblood)' }}>
                STEP 01 · CONJURE
              </span>
              <h3 style={{ fontSize: 20 }}>Shape Your Vision</h3>
              <p className="muted" style={{ margin: 0, fontSize: 12.5 }}>
                Start in the <strong>Prompt Alchemist</strong>, draw a 3-card{' '}
                <strong>Morbid Oracle</strong> spread, or pick motifs from the 9-category gothic
                lexicon.
              </p>
            </div>
            <div className="stack-sm">
              <span className="font-mono" style={{ fontSize: 11, color: 'var(--accent-oxblood)' }}>
                STEP 02 · EXPOSE
              </span>
              <h3 style={{ fontSize: 20 }}>Develop Safely</h3>
              <p className="muted" style={{ margin: 0, fontSize: 12.5 }}>
                Test compositions free in the <strong>Offline Darkroom</strong>, or switch to{' '}
                <strong>Google Gemini 2.5 / Imagen 4</strong> with pinned Moodboard references and
                budget guardrails.
              </p>
            </div>
            <div className="stack-sm">
              <span className="font-mono" style={{ fontSize: 11, color: 'var(--accent-oxblood)' }}>
                STEP 03 · CURATE
              </span>
              <h3 style={{ fontSize: 20 }}>Compare &amp; Print</h3>
              <p className="muted" style={{ margin: 0, fontSize: 12.5 }}>
                Inspect plates in the <strong>Museum Lightbox</strong>, run{' '}
                <strong>A/B Curtain</strong> comparisons, sequence <strong>Exhibition Series</strong>,
                and export PNG Contact Sheets or printable Zines.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
