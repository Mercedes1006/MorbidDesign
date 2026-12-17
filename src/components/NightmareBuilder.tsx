import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Dices,
  Eye,
  Flame,
  Lock,
  Skull,
  Unlock,
} from 'lucide-react';
import type { Artwork, StudioDraft } from '../types/atelier';
import {
  DREAD_LEVELS,
  HORROR_ARCHETYPES,
  HORROR_CAMERAS,
  HORROR_ENTITIES,
  HORROR_SETTINGS,
  HORROR_TWISTS,
  buildHorrorStudioDraft,
  type DreadLevel,
  type HorrorArchetype,
  type HorrorOption,
} from '../data/horrorBuilderData';

interface NightmareBuilderProps {
  draft: StudioDraft;
  latestArtwork: Artwork | null;
  isGenerating: boolean;
  onApplyDraft: (next: StudioDraft) => void;
  onManifestDraftNow: (next: StudioDraft) => Promise<void>;
  onGoToStudio: () => void;
  onInspectArtwork: (art: Artwork) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

type SlotKey = 'entity' | 'setting' | 'twist' | 'camera';

function pickRandom<T extends { id: string }>(list: T[], avoidId?: string): T {
  const candidates = list.filter((x) => x.id !== avoidId);
  const pool = candidates.length > 0 ? candidates : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

export const NightmareBuilder: React.FC<NightmareBuilderProps> = ({
  draft,
  latestArtwork,
  isGenerating,
  onApplyDraft,
  onManifestDraftNow,
  onGoToStudio,
  onInspectArtwork,
  onNotify,
}) => {
  const [activeArchetypeId, setActiveArchetypeId] = useState<string>(HORROR_ARCHETYPES[0].id);
  const [entityText, setEntityText] = useState<string>(HORROR_ENTITIES[0].promptText);
  const [settingText, setSettingText] = useState<string>(HORROR_SETTINGS[0].promptText);
  const [twistText, setTwistText] = useState<string>(HORROR_TWISTS[2].promptText);
  const [secondTwistText, setSecondTwistText] = useState<string>('');
  const [cameraText, setCameraText] = useState<string>(HORROR_CAMERAS[0].promptText);
  const [dreadLevel, setDreadLevel] = useState<DreadLevel>(4);
  const [rawHorrorMode, setRawHorrorMode] = useState<boolean>(true);
  const [locks, setLocks] = useState<Record<SlotKey, boolean>>({
    entity: false,
    setting: false,
    twist: false,
    camera: false,
  });
  const [copied, setCopied] = useState(false);

  const selectedEntity = HORROR_ENTITIES.find((o) => o.promptText === entityText);
  const selectedSetting = HORROR_SETTINGS.find((o) => o.promptText === settingText);
  const selectedTwist = HORROR_TWISTS.find((o) => o.promptText === twistText);
  const selectedCamera = HORROR_CAMERAS.find((o) => o.promptText === cameraText);

  const combinedTwistText = [twistText, secondTwistText].filter(Boolean).join(', ');

  const plainEnglishPrompt = useMemo(() => {
    const dread = DREAD_LEVELS[dreadLevel];
    const rawSuffix = rawHorrorMode
      ? 'raw unpolished found-artifact dread, zero Hollywood gloss, oppressive silence'
      : '';
    return [cameraText, entityText, settingText, combinedTwistText, dread.directive, rawSuffix]
      .map((s) => s.trim())
      .filter(Boolean)
      .join(', ');
  }, [entityText, settingText, combinedTwistText, cameraText, dreadLevel, rawHorrorMode]);

  const makeDraft = (): StudioDraft => {
    const arch = HORROR_ARCHETYPES.find((a) => a.id === activeArchetypeId);
    const title = selectedEntity
      ? `Nightmare — ${selectedEntity.label}`
      : arch
        ? `Nightmare — ${arch.name}`
        : 'Nightmare Study';
    const tags = [
      selectedEntity?.tag,
      selectedSetting?.tag,
      selectedTwist?.tag,
      selectedCamera?.tag,
      rawHorrorMode ? 'raw-dread' : undefined,
    ].filter((x): x is string => Boolean(x));

    const built = buildHorrorStudioDraft({
      entityText,
      settingText,
      twistText: combinedTwistText,
      cameraText,
      dreadLevel,
      title,
      tags,
      aspectRatio: arch?.aspectRatio,
      baseDraft: draft,
    });
    if (rawHorrorMode) {
      built.negativePrompt = `${built.negativePrompt}, cinematic movie poster, glamorous lighting, smooth AI skin, symmetrical beauty`;
    }
    return built;
  };

  const applyArchetype = (arch: HorrorArchetype) => {
    setActiveArchetypeId(arch.id);
    const ent = HORROR_ENTITIES.find((x) => x.id === arch.entityId) ?? HORROR_ENTITIES[0];
    const set = HORROR_SETTINGS.find((x) => x.id === arch.settingId) ?? HORROR_SETTINGS[0];
    const tw = HORROR_TWISTS.find((x) => x.id === arch.twistId) ?? HORROR_TWISTS[0];
    const cam = HORROR_CAMERAS.find((x) => x.id === arch.cameraId) ?? HORROR_CAMERAS[0];
    if (!locks.entity) setEntityText(ent.promptText);
    if (!locks.setting) setSettingText(set.promptText);
    if (!locks.twist) {
      setTwistText(tw.promptText);
      setSecondTwistText('');
    }
    if (!locks.camera) setCameraText(cam.promptText);
    setDreadLevel(arch.dreadLevel);
    onNotify(`Loaded horror preset: ${arch.name}`, 'info');
  };

  const rerollSlot = (slot: SlotKey) => {
    setActiveArchetypeId('');
    if (slot === 'entity') setEntityText(pickRandom(HORROR_ENTITIES, selectedEntity?.id).promptText);
    if (slot === 'setting') setSettingText(pickRandom(HORROR_SETTINGS, selectedSetting?.id).promptText);
    if (slot === 'twist') {
      const first = pickRandom(HORROR_TWISTS, selectedTwist?.id);
      setTwistText(first.promptText);
      if (secondTwistText) {
        setSecondTwistText(pickRandom(HORROR_TWISTS, first.id).promptText);
      }
    }
    if (slot === 'camera') setCameraText(pickRandom(HORROR_CAMERAS, selectedCamera?.id).promptText);
  };

  const rerollAllUnlocked = () => {
    setActiveArchetypeId('');
    if (!locks.entity) rerollSlot('entity');
    if (!locks.setting) rerollSlot('setting');
    if (!locks.twist) rerollSlot('twist');
    if (!locks.camera) rerollSlot('camera');
    onNotify('Rolled fresh horror ingredients for unlocked slots.', 'info');
  };

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(plainEnglishPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      onNotify('Clipboard access blocked.', 'error');
    }
  };

  const slots: Array<{
    key: SlotKey;
    step: string;
    title: string;
    subtitle: string;
    value: string;
    onChange: (v: string) => void;
    options: HorrorOption[];
  }> = [
    {
      key: 'entity',
      step: '01',
      title: 'Who / What Is There',
      subtitle: 'Pick a figure, relic, or entity — or type your own',
      value: entityText,
      onChange: setEntityText,
      options: HORROR_ENTITIES,
    },
    {
      key: 'setting',
      step: '02',
      title: 'The Haunted Place',
      subtitle: 'Where the dread lives',
      value: settingText,
      onChange: setSettingText,
      options: HORROR_SETTINGS,
    },
    {
      key: 'twist',
      step: '03',
      title: 'What Makes It Creepy',
      subtitle: 'The uncanny detail, wrong light, or unsettling twist',
      value: twistText,
      onChange: setTwistText,
      options: HORROR_TWISTS,
    },
    {
      key: 'camera',
      step: '04',
      title: 'Camera / Horror Medium',
      subtitle: 'Found footage, cursed VHS, Beksiński oil, or wet-plate',
      value: cameraText,
      onChange: setCameraText,
      options: HORROR_CAMERAS,
    },
  ];

  return (
    <div className="stack">
      {/* 1. One-Click Horror Archetypes */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <div className="panel-eyebrow">One-Click Horror Subgenres</div>
            <h2 className="panel-title">
              <Skull size={17} color="var(--accent-oxblood)" /> Pick a Nightmare Archetype
            </h2>
          </div>
          <button
            id="nb-roll-unlocked-btn"
            className="btn btn-sm btn-danger"
            onClick={rerollAllUnlocked}
          >
            <Dices size={14} /> Roll Unlocked Slots
          </button>
        </div>
        <div className="panel-body">
          <div className="grid-4" style={{ gap: 10 }}>
            {HORROR_ARCHETYPES.map((arch) => {
              const active = arch.id === activeArchetypeId;
              return (
                <button
                  key={arch.id}
                  type="button"
                  className={`archetype-btn ${active ? 'active' : ''}`}
                  onClick={() => applyArchetype(arch)}
                >
                  <div className="row-between">
                    <strong style={{ fontSize: 13.5, color: 'var(--ink-primary)' }}>
                      {arch.name}
                    </strong>
                    <span className="font-mono" style={{ fontSize: 10, color: 'var(--accent-oxblood)' }}>
                      DREAD {arch.dreadLevel}/4
                    </span>
                  </div>
                  <div className="muted" style={{ fontSize: 11.5, marginTop: 4, lineHeight: 1.4 }}>
                    {arch.vibe}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. Main Split: 5 Simple Slots (Left) + Live Manifest Card (Right) */}
      <div className="studio-layout">
        <div className="stack">
          {slots.map((slot) => {
            const isLocked = locks[slot.key];
            return (
              <section
                key={slot.key}
                className="panel"
                style={{
                  borderColor: isLocked ? 'rgba(224, 40, 60, 0.45)' : undefined,
                }}
              >
                <div className="panel-header" style={{ padding: '11px 16px' }}>
                  <div className="row">
                    <span className="badge badge-oxblood">{slot.step}</span>
                    <div>
                      <h3 className="panel-title" style={{ fontSize: 18 }}>
                        {slot.title}
                      </h3>
                      <div className="muted" style={{ fontSize: 11.5 }}>
                        {slot.subtitle}
                      </div>
                    </div>
                  </div>
                  <div className="row" style={{ gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-xs"
                      onClick={() => rerollSlot(slot.key)}
                      title={`Reroll only "${slot.title}"`}
                    >
                      <Dices size={12} /> Reroll
                    </button>
                    <button
                      type="button"
                      className={`btn btn-xs ${isLocked ? 'btn-danger' : 'btn-ghost'}`}
                      onClick={() =>
                        setLocks((prev) => ({ ...prev, [slot.key]: !prev[slot.key] }))
                      }
                      title={isLocked ? 'Unlock slot' : 'Lock slot when rolling'}
                    >
                      {isLocked ? <Lock size={12} /> : <Unlock size={12} />}
                      {isLocked ? 'Locked' : 'Lock'}
                    </button>
                  </div>
                </div>

                <div className="panel-body stack-sm" style={{ padding: '14px 16px' }}>
                  <div className="chip-grid">
                    {slot.options.map((opt) => {
                      const isTwistSlot = slot.key === 'twist';
                      const active = isTwistSlot
                        ? twistText === opt.promptText || secondTwistText === opt.promptText
                        : slot.value === opt.promptText;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          className={`horror-chip ${active ? 'active' : ''}`}
                          onClick={() => {
                            setActiveArchetypeId('');
                            if (!isTwistSlot) {
                              slot.onChange(opt.promptText);
                              return;
                            }
                            // Allow stacking up to 2 creepy twists simultaneously
                            if (twistText === opt.promptText) {
                              if (secondTwistText) {
                                setTwistText(secondTwistText);
                                setSecondTwistText('');
                              }
                            } else if (secondTwistText === opt.promptText) {
                              setSecondTwistText('');
                            } else if (!twistText) {
                              setTwistText(opt.promptText);
                            } else if (!secondTwistText) {
                              setSecondTwistText(opt.promptText);
                            } else {
                              setTwistText(secondTwistText);
                              setSecondTwistText(opt.promptText);
                            }
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {slot.key === 'twist' && (
                    <div className="font-mono muted" style={{ fontSize: 10.5 }}>
                      Tip: Click two chips above to stack dual dread twists (
                      {secondTwistText ? '2 stacked' : '1 active'}).
                    </div>
                  )}
                  <input
                    className="input"
                    value={slot.value}
                    onChange={(e) => {
                      setActiveArchetypeId('');
                      slot.onChange(e.target.value);
                    }}
                    placeholder={`Or type your own custom ${slot.title.toLowerCase()}…`}
                  />
                </div>
              </section>
            );
          })}

          {/* Slot 05: Dread Intensity Dial */}
          <section className="panel">
            <div className="panel-header" style={{ padding: '11px 16px' }}>
              <div className="row">
                <span className="badge badge-oxblood">05</span>
                <div>
                  <h3 className="panel-title" style={{ fontSize: 18 }}>
                    Dread Intensity
                  </h3>
                  <div className="muted" style={{ fontSize: 11.5 }}>
                    Dial how dark, suffocating, and grotesque the final image feels
                  </div>
                </div>
              </div>
              <span className="badge badge-oxblood">
                LEVEL {dreadLevel} · {DREAD_LEVELS[dreadLevel].name.toUpperCase()}
              </span>
            </div>
            <div className="panel-body stack-sm">
              <div className="grid-4" style={{ gap: 8 }}>
                {([1, 2, 3, 4] as DreadLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    className={`archetype-btn ${dreadLevel === lvl ? 'active' : ''}`}
                    onClick={() => setDreadLevel(lvl)}
                  >
                    <div className="font-mono" style={{ fontSize: 11, color: 'var(--accent-oxblood)' }}>
                      0{lvl}
                    </div>
                    <strong style={{ fontSize: 13.5, color: 'var(--ink-primary)' }}>
                      {DREAD_LEVELS[lvl].name}
                    </strong>
                    <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                      {DREAD_LEVELS[lvl].short}
                    </div>
                  </button>
                ))}
              </div>
              <div className="row-between" style={{ paddingTop: 4 }}>
                <div>
                  <strong style={{ fontSize: 12.5 }}>Raw Anti-Gloss Horror Filter</strong>
                  <div className="muted" style={{ fontSize: 11.5 }}>
                    Strips out polished movie-poster lighting &amp; smooth AI gloss for disturbing raw dread.
                  </div>
                </div>
                <button
                  type="button"
                  className={`btn btn-xs ${rawHorrorMode ? 'btn-crimson' : ''}`}
                  onClick={() => setRawHorrorMode((v) => !v)}
                >
                  {rawHorrorMode ? 'Raw Dread ON' : 'OFF'}
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Right Sticky Column: Readable Prompt + Direct Manifest + Latest Proof */}
        <div className="stack" style={{ position: 'sticky', top: 0 }}>
          <section className="panel" style={{ borderColor: 'rgba(224, 40, 60, 0.35)' }}>
            <div className="panel-header">
              <div>
                <div className="panel-eyebrow" style={{ color: 'var(--accent-oxblood)' }}>
                  Ready to Manifest
                </div>
                <h2 className="panel-title">Your Nightmare Prompt</h2>
              </div>
              <button className="btn btn-ghost btn-xs" onClick={copyPrompt}>
                {copied ? <Check size={12} /> : <Copy size={12} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div className="panel-body stack">
              <div className="compiled-box" style={{ fontSize: 12.5, color: 'var(--ink-primary)' }}>
                {plainEnglishPrompt}
              </div>

              <div className="stack-sm">
                <button
                  id="nb-manifest-now-btn"
                  className="btn btn-crimson"
                  style={{ width: '100%', padding: '12px 16px', fontSize: 14.5 }}
                  disabled={isGenerating}
                  onClick={() => void onManifestDraftNow(makeDraft())}
                >
                  <Flame size={16} />
                  {isGenerating ? 'Manifesting Nightmare…' : 'Manifest Image Now'}
                </button>

                <button
                  id="nb-send-studio-btn"
                  className="btn"
                  style={{ width: '100%' }}
                  onClick={() => {
                    onApplyDraft(makeDraft());
                    onNotify('Loaded Nightmare into Darkroom Studio for fine-tuning.', 'success');
                    onGoToStudio();
                  }}
                >
                  Fine-Tune in Darkroom Studio <ArrowRight size={14} />
                </button>
              </div>

              <p className="muted" style={{ margin: 0, fontSize: 11.5 }}>
                Click any chip on the left to swap an ingredient, or hit <strong>Reroll</strong> on
                a single slot without disturbing the rest. Uses your active Studio engine (
                <code>{draft.provider}</code>).
              </p>
            </div>
          </section>

          {latestArtwork && (
            <section className="panel">
              <div className="panel-header">
                <div>
                  <div className="panel-eyebrow">Latest Manifestation</div>
                  <h3 className="panel-title" style={{ fontSize: 17 }}>
                    {latestArtwork.title}
                  </h3>
                </div>
                <button
                  className="btn btn-xs"
                  onClick={() => onInspectArtwork(latestArtwork)}
                >
                  <Eye size={12} /> Inspect
                </button>
              </div>
              <div className="panel-body stack-sm">
                <div
                  className="plate-frame matted"
                  style={{ borderRadius: 4, border: '1px solid var(--border-hairline)' }}
                  onClick={() => onInspectArtwork(latestArtwork)}
                >
                  <img
                    src={latestArtwork.imageUrl}
                    alt={latestArtwork.title}
                    style={{ maxHeight: 300, objectFit: 'contain' }}
                  />
                </div>
                <div className="row-between font-mono muted" style={{ fontSize: 11 }}>
                  <span>SEED {latestArtwork.seed}</span>
                  <span>{latestArtwork.aspectRatio} · {latestArtwork.provider}</span>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
