import React from 'react';
import {
  Archive,
  ArrowRight,
  Eye,
  Film,
  Flame,
  FlaskConical,
  FolderKanban,
  KeyRound,
  Palette,
  Skull,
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

const HORROR_EXAMPLE_RECIPES = [
  {
    artworkId: 'art-horror-corridor',
    badge: 'Psychological Dread · 3:4',
    blurb: 'Abandoned sanatorium hallway, dying sodium bulb & motionless silhouette at the far doorway.',
  },
  {
    artworkId: 'art-horror-ossuary',
    badge: 'Beksiński Nightmare · 3:4',
    blurb: 'Monolithic fused-ribcage spire rising out of black ash beneath a bruised blood-eclipse sky.',
  },
  {
    artworkId: 'art-horror-folk',
    badge: '3 AM Folk Horror · 4:3',
    blurb: 'Harsh handheld flashlight beam revealing a blackened stag-antler & rotting doll forest altar.',
  },
  {
    artworkId: 'art-horror-doll',
    badge: 'Uncanny Valley · 1:1',
    blurb: 'Cracked mourning waxwork bust, milky blind glass eye, crimson hairline seams & wrong shadow.',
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
    featured?: boolean;
    icon: React.FC<{ size?: number }>;
    action: () => void;
  }> = [
    {
      id: 'path-nightmare',
      eyebrow: 'Fastest Way to Create',
      title: 'Build a Nightmare (Click-to-Mix)',
      description:
        'No confusing wildcards or syntax. Pick an Entity, Haunted Place, stack 2 Creepy Twists, pick a Camera, and dial Dread 1–4 — then manifest immediately.',
      example: '8 Horror Subgenres · Dual Dread Twists · Raw Anti-Gloss Mode',
      cta: 'Open Nightmare Builder',
      featured: true,
      icon: Skull,
      action: () => onNavigate('nightmare'),
    },
    {
      id: 'path-darkroom-lab',
      eyebrow: 'Cursed Film & Tape Finisher',
      title: 'Curse Any Image in Horror Darkroom',
      description:
        'Take any Gallery plate or upload your own photo and apply 1994 Cursed VHS glitches, RGB split, Arterial Blood-Bath, Night-Vision, and REC timestamps.',
      example: 'RGB Split · Magnetic Tape Tears · REC 03:14 AM Burn-In · Save to Gallery',
      cta: 'Open Horror Darkroom Lab',
      featured: true,
      icon: Film,
      action: () => onNavigate('darkroom-lab'),
    },
    {
      id: 'path-alchemist',
      eyebrow: 'Start From Any Idea',
      title: 'Transmute a Rough Idea with Alchemist',
      description:
        'Describe any disturbing scene in plain English and let the Alchemist (offline or Gemini 2.5) structure it, audit lighting clashes, and strengthen dread.',
      example: '“something tall waiting at the bottom of a flooded basement staircase”',
      cta: 'Open Prompt Alchemist',
      icon: FlaskConical,
      action: () => onNavigate('prompt-lab', 'alchemist'),
    },
    {
      id: 'path-studio',
      eyebrow: 'Full Control & Batch Sweeps',
      title: 'Expose in Darkroom Studio',
      description:
        'Fine-tune exact token weights, lock seeds, or sweep a Batch Variation Matrix across multiple seeds, styles, or aspect ratios at once.',
      example: 'Offline $0.00 Darkroom · Google Gemini 2.5 / Imagen 4 · Batch Matrix',
      cta: 'Enter Darkroom Studio',
      icon: Flame,
      action: () => onNavigate('studio'),
    },
    {
      id: 'path-moodboard',
      eyebrow: 'Visual Conditioning',
      title: 'Build a Dread Moodboard & Pigments',
      description:
        'Drop unsettling stills or textures to extract 6 dark pigments automatically and pin them to guide Gemini 2.5 Flash Image visually.',
      example: 'Auto Canvas pigment extraction · Pin directly to Studio',
      cta: 'Open Moodboards',
      icon: Palette,
      action: () => onNavigate('moodboards'),
    },
    {
      id: 'path-series',
      eyebrow: 'Curate & Print',
      title: 'Case Files, A/B Compare & Zines',
      description:
        'Sequence nightmares into case-study folios, inspect iterations with the A/B Curtain Slider, and export PNG Contact Sheets or printable Zines.',
      example: `${series.length} active case folios · PNG contact sheets & HTML zines`,
      cta: 'Open Series & Zines',
      icon: FolderKanban,
      action: () => onNavigate('series'),
    },
  ];

  const examplePlates = HORROR_EXAMPLE_RECIPES.map((rec) => ({
    ...rec,
    artwork: artworks.find((a) => a.id === rec.artworkId) ?? null,
  })).filter((x): x is typeof x & { artwork: Artwork } => Boolean(x.artwork));

  return (
    <div className="stack" style={{ gap: 22 }}>
      {/* Dread-Soaked Hero Banner */}
      <section className="panel home-hero">
        <div className="home-hero-inner">
          <div className="stack-sm" style={{ maxWidth: 680 }}>
            <div className="row wrap" style={{ gap: 8 }}>
              <span className="badge badge-oxblood">
                <span className="dread-dot" /> RESTRICTED DARKROOM · WARD IV LIVE
              </span>
              <span className="badge">
                {artworks.length} case plates · {presetCount} presets · {todayCount}/
                {usageSettings.dailyRequestLimit} quota today
              </span>
            </div>
            <h2 className="home-hero-title">What nightmare are we conjuring tonight?</h2>
            <p className="secondary" style={{ margin: 0, fontSize: 14.5, lineHeight: 1.6 }}>
              Mix terrifying scenes in the click-to-build <strong>Nightmare Builder</strong>, run
              any image through the <strong>Horror Darkroom Lab</strong> (cursed VHS, RGB tears,
              blood-bath split-tone), or load a Ward IV case study below in one click.
            </p>
          </div>

          <div className="row wrap" style={{ gap: 10 }}>
            <button
              id="home-start-nightmare-btn"
              className="btn btn-crimson"
              onClick={() => onNavigate('nightmare')}
            >
              <Skull size={15} /> Build a Nightmare <ArrowRight size={14} />
            </button>
            <button
              id="home-start-darkroom-btn"
              className="btn"
              onClick={() => onNavigate('darkroom-lab')}
            >
              <Film size={15} /> Cursed VHS / Darkroom Lab
            </button>
            <button
              id="home-start-studio-btn"
              className="btn btn-ghost"
              onClick={() => onNavigate('studio')}
            >
              <Flame size={15} /> Studio
            </button>
            <button
              className="btn btn-ghost"
              onClick={() => onNavigate('ledger')}
            >
              <KeyRound size={14} /> API Keys
            </button>
            <button className="btn btn-ghost" onClick={onOpenCommandPalette}>
              <Sparkles size={13} /> <span className="kbd">⌘K</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4 Chilling Visual Example Recipes (Right Up Front!) */}
      {examplePlates.length > 0 && (
        <section className="stack-sm">
          <div className="row-between wrap">
            <div>
              <div className="panel-eyebrow" style={{ color: 'var(--accent-oxblood)' }}>
                Ward IV · Restricted Evidence
              </div>
              <h2 style={{ fontSize: 26 }}>Load a Horror Recipe in One Click</h2>
            </div>
            <button
              className="btn btn-sm"
              onClick={() => onNavigate('gallery')}
            >
              Open Full Gallery ({artworks.length}) <ArrowRight size={13} />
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
                    className="badge badge-oxblood"
                    style={{
                      position: 'absolute',
                      top: 10,
                      left: 10,
                      background: 'rgba(6, 4, 5, 0.9)',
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
                      className="btn btn-crimson btn-xs"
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

      {/* Guided Action Pathways */}
      <section className="stack-sm">
        <div className="row-between wrap">
          <div>
            <div className="panel-eyebrow">Choose Your Chamber</div>
            <h2 style={{ fontSize: 26 }}>What Do You Want To Do?</h2>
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
                className={`panel guide-card ${p.featured ? 'featured' : ''}`}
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
                  <span
                    className="panel-eyebrow"
                    style={p.featured ? { color: 'var(--accent-oxblood)' } : undefined}
                  >
                    {p.eyebrow}
                  </span>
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
                  <ArrowRight size={14} color="var(--accent-oxblood)" />
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
