import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Eye,
  Film,
  RotateCcw,
  Save,
  Sliders,
  Upload,
} from 'lucide-react';
import type { Artwork } from '../types/atelier';
import { extractPaletteFromImageUrl } from '../utils/paletteExtractor';

interface HorrorDarkroomLabProps {
  artworks: Artwork[];
  onSaveProcessedArtwork: (payload: {
    sourceArtwork: Artwork | null;
    title: string;
    imageUrl: string;
    width: number;
    height: number;
    presetName: string;
    palette: Artwork['palette'];
  }) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

interface DarkroomGrade {
  name: string;
  shadowCrush: number; // 0..100
  contrast: number; // -30..80
  desaturate: number; // 0..100
  bloodTone: number; // 0..100
  sicklyTint: number; // 0..100 (cold green-cyan night-cam / sodium)
  grain: number; // 0..100
  rgbSplit: number; // 0..24 px
  scanlines: number; // 0..100
  glitchTears: number; // 0..100
  vignette: number; // 0..100
  scratches: number; // 0..100
  timestampOverlay: boolean;
}

const HORROR_GRADES: Array<{ id: string; desc: string; grade: DarkroomGrade }> = [
  {
    id: 'cursed-vhs',
    desc: 'RGB chromatic split, horizontal tape tears, scanlines & 3:14 AM timestamp',
    grade: {
      name: '1994 Cursed VHS',
      shadowCrush: 34,
      contrast: 36,
      desaturate: 48,
      bloodTone: 18,
      sicklyTint: 42,
      grain: 56,
      rgbSplit: 8,
      scanlines: 65,
      glitchTears: 55,
      vignette: 72,
      scratches: 25,
      timestampOverlay: true,
    },
  },
  {
    id: 'blood-bath',
    desc: 'Crushed void blacks, bone highlights & arterial crimson split-toning',
    grade: {
      name: 'Arterial Blood-Bath',
      shadowCrush: 48,
      contrast: 52,
      desaturate: 88,
      bloodTone: 82,
      sicklyTint: 0,
      grain: 42,
      rgbSplit: 3,
      scanlines: 0,
      glitchTears: 0,
      vignette: 84,
      scratches: 35,
      timestampOverlay: false,
    },
  },
  {
    id: 'ward-flash',
    desc: 'Harsh cold forensic camera flash falling into suffocating pitch black',
    grade: {
      name: 'Ward IV Forensic Flash',
      shadowCrush: 54,
      contrast: 58,
      desaturate: 60,
      bloodTone: 12,
      sicklyTint: 52,
      grain: 62,
      rgbSplit: 2,
      scanlines: 0,
      glitchTears: 0,
      vignette: 92,
      scratches: 18,
      timestampOverlay: false,
    },
  },
  {
    id: 'haunted-ambrotype',
    desc: '1890s scratched silver-gelatin wet-plate monochrome & dark edge decay',
    grade: {
      name: '1890s Haunted Ambrotype',
      shadowCrush: 42,
      contrast: 46,
      desaturate: 100,
      bloodTone: 16,
      sicklyTint: 8,
      grain: 54,
      rgbSplit: 0,
      scanlines: 0,
      glitchTears: 0,
      vignette: 88,
      scratches: 85,
      timestampOverlay: false,
    },
  },
  {
    id: 'night-vision',
    desc: 'Phosphor security night-vision cam with static and scanlines',
    grade: {
      name: '3 AM Night-Vision Cam',
      shadowCrush: 26,
      contrast: 44,
      desaturate: 95,
      bloodTone: 0,
      sicklyTint: 92,
      grain: 68,
      rgbSplit: 4,
      scanlines: 78,
      glitchTears: 35,
      vignette: 80,
      scratches: 15,
      timestampOverlay: true,
    },
  },
  {
    id: 'beksinski-ash',
    desc: 'Heavy cracked dark ash shadows, dried crimson glaze & oppressive vignette',
    grade: {
      name: 'Beksiński Ash & Rust',
      shadowCrush: 44,
      contrast: 48,
      desaturate: 52,
      bloodTone: 55,
      sicklyTint: 10,
      grain: 46,
      rgbSplit: 0,
      scanlines: 0,
      glitchTears: 0,
      vignette: 86,
      scratches: 58,
      timestampOverlay: false,
    },
  },
];

const CLEAN_GRADE: DarkroomGrade = {
  name: 'Clean Original',
  shadowCrush: 0,
  contrast: 0,
  desaturate: 0,
  bloodTone: 0,
  sicklyTint: 0,
  grain: 0,
  rgbSplit: 0,
  scanlines: 0,
  glitchTears: 0,
  vignette: 0,
  scratches: 0,
  timestampOverlay: false,
};

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : n;
}

export const HorrorDarkroomLab: React.FC<HorrorDarkroomLabProps> = ({
  artworks,
  onSaveProcessedArtwork,
  onNotify,
}) => {
  const [selectedArtworkId, setSelectedArtworkId] = useState<string>(artworks[0]?.id ?? '');
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [uploadedName, setUploadedName] = useState<string>('Uploaded Evidence');
  const [grade, setGrade] = useState<DarkroomGrade>(HORROR_GRADES[0].grade);
  const [activePresetId, setActivePresetId] = useState<string>(HORROR_GRADES[0].id);
  const [camLabel, setCamLabel] = useState('CAM-04 · WARD IV CORRIDOR');
  const [timecode, setTimecode] = useState('DEC 17 1994  03:14:09 AM');
  const [showOriginal, setShowOriginal] = useState(false);
  const [saving, setSaving] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);

  const sourceArtwork = artworks.find((a) => a.id === selectedArtworkId) ?? artworks[0] ?? null;
  const activeSourceUrl = uploadedUrl ?? sourceArtwork?.imageUrl ?? '';

  // Load & cache decoded image once per source URL (never re-fetch on slider/preset changes)
  useEffect(() => {
    if (!activeSourceUrl) {
      setLoadedImg(null);
      return;
    }
    let cancelled = false;
    const img = new Image();
    try {
      const resolved = new URL(activeSourceUrl, window.location.href);
      if (resolved.protocol.startsWith('http') && resolved.origin !== window.location.origin) {
        img.crossOrigin = 'anonymous';
      }
    } catch {
      // data: or relative URL, no crossOrigin needed
    }
    img.onload = () => {
      if (!cancelled) setLoadedImg(img);
    };
    img.onerror = () => {
      if (!cancelled) setLoadedImg(null);
    };
    img.src = activeSourceUrl;
    return () => {
      cancelled = true;
    };
  }, [activeSourceUrl]);

  // Render live Canvas horror pipeline instantaneously from cached image
  useEffect(() => {
    if (!loadedImg || !canvasRef.current) return;
    const img = loadedImg;
    const canvas = canvasRef.current;
    const maxDim = 920;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 800, img.naturalHeight || 800));
    const w = Math.max(120, Math.round((img.naturalWidth || 800) * scale));
    const h = Math.max(120, Math.round((img.naturalHeight || 800) * scale));
    canvas.width = w;
    canvas.height = h;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    ctx.drawImage(img, 0, 0, w, h);
    if (showOriginal) return;

    const imgData = ctx.getImageData(0, 0, w, h);
      const src = new Uint8ClampedArray(imgData.data);
      const data = imgData.data;

      const splitPx = Math.round(grade.rgbSplit);
      const contrastFactor = (259 * (grade.contrast + 255)) / (255 * (259 - grade.contrast));
      const crushFloor = (grade.shadowCrush / 100) * 68;
      const desat = grade.desaturate / 100;
      const blood = grade.bloodTone / 100;
      const sickly = grade.sicklyTint / 100;
      const grainAmp = (grade.grain / 100) * 52;

      // Deterministic pseudo-random per frame for crisp grain
      let seed = 133791;
      const fastRand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return (seed / 4294967296) - 0.5;
      };

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = (y * w + x) * 4;

          // RGB Chromatic aberration channel shift
          const rx = Math.min(w - 1, Math.max(0, x + splitPx));
          const bx = Math.min(w - 1, Math.max(0, x - splitPx));
          let r = src[(y * w + rx) * 4];
          let g = src[idx + 1];
          let b = src[(y * w + bx) * 4 + 2];

          // Shadow crush + contrast
          r = (r - crushFloor) * (255 / Math.max(100, 255 - crushFloor));
          g = (g - crushFloor) * (255 / Math.max(100, 255 - crushFloor));
          b = (b - crushFloor) * (255 / Math.max(100, 255 - crushFloor));

          r = contrastFactor * (r - 128) + 128;
          g = contrastFactor * (g - 128) + 128;
          b = contrastFactor * (b - 128) + 128;

          // Desaturate
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          r = r + (lum - r) * desat;
          g = g + (lum - g) * desat;
          b = b + (lum - b) * desat;

          // Arterial crimson blood split-tone (pushes midtones & warm shadows crimson)
          if (blood > 0) {
            const midMask = Math.max(0, Math.min(1, lum / 170));
            r = r + blood * (72 * midMask + 22);
            g = g * (1 - blood * 0.58);
            b = b * (1 - blood * 0.62);
          }

          // Sickly green / night-vision tint
          if (sickly > 0) {
            r = r * (1 - sickly * 0.42);
            g = g + sickly * 34;
            b = b * (1 - sickly * 0.18);
          }

          // Analog film grain
          if (grainAmp > 0) {
            const n = fastRand() * grainAmp;
            r += n;
            g += n;
            b += n;
          }

          data[idx] = clampByte(r);
          data[idx + 1] = clampByte(g);
          data[idx + 2] = clampByte(b);
        }
      }

      ctx.putImageData(imgData, 0, 0);

      // Horizontal VHS glitch tracking tears
      if (grade.glitchTears > 0) {
        const tearCount = Math.max(2, Math.round((grade.glitchTears / 100) * 14));
        for (let i = 0; i < tearCount; i++) {
          const ty = Math.floor(Math.abs(fastRand() * 2) * h);
          const th = 2 + Math.floor(Math.abs(fastRand() * 2) * 14);
          const shift = Math.round(fastRand() * (grade.glitchTears * 0.55));
          const strip = ctx.getImageData(0, ty, w, Math.min(th, h - ty));
          ctx.putImageData(strip, shift, ty);
        }
      }

      // CRT / VHS horizontal scanlines
      if (grade.scanlines > 0) {
        ctx.fillStyle = `rgba(0, 0, 0, ${(grade.scanlines / 100) * 0.36})`;
        for (let y = 0; y < h; y += 3) {
          ctx.fillRect(0, y, w, 1.4);
        }
      }

      // Vintage film scratches & dust hairs
      if (grade.scratches > 0) {
        ctx.save();
        const lines = Math.round((grade.scratches / 100) * 28);
        for (let i = 0; i < lines; i++) {
          const sx = Math.abs(fastRand() * 2) * w;
          ctx.strokeStyle =
            i % 3 === 0 ? 'rgba(235, 230, 220, 0.24)' : 'rgba(12, 8, 8, 0.45)';
          ctx.lineWidth = 0.7 + Math.abs(fastRand()) * 1.1;
          ctx.beginPath();
          ctx.moveTo(sx, 0);
          ctx.lineTo(sx + fastRand() * 8, h);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Heavy claustrophobic vignette
      if (grade.vignette > 0) {
        const vAlpha = Math.min(0.96, (grade.vignette / 100) * 0.94);
        const vig = ctx.createRadialGradient(
          w * 0.5,
          h * 0.5,
          Math.min(w, h) * (0.48 - (grade.vignette / 100) * 0.26),
          w * 0.5,
          h * 0.5,
          Math.max(w, h) * 0.72,
        );
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, `rgba(2,2,3,${vAlpha})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);
      }

      // Found-footage camcorder REC + timestamp burn-in
      if (grade.timestampOverlay) {
        ctx.save();
        const pad = Math.round(Math.min(w, h) * 0.045);
        const fontSize = Math.max(13, Math.round(w * 0.024));
        ctx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;

        // Red REC dot + label top-left
        ctx.fillStyle = '#e0283c';
        ctx.beginPath();
        ctx.arc(pad + 6, pad + 6, Math.max(5, fontSize * 0.34), 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowColor = 'rgba(0,0,0,0.92)';
        ctx.shadowBlur = 4;
        ctx.fillStyle = 'rgba(242, 245, 248, 0.9)';
        ctx.fillText('REC  SP', pad + 20, pad + fontSize * 0.65);

        // Camera label & timecode bottom-left
        ctx.fillText(camLabel.toUpperCase(), pad, h - pad - fontSize * 1.35);
        ctx.fillText(timecode.toUpperCase(), pad, h - pad);

        // Viewfinder corner brackets
        const br = Math.round(Math.min(w, h) * 0.045);
        ctx.strokeStyle = 'rgba(242, 245, 248, 0.42)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pad, pad + br + 24); ctx.lineTo(pad, pad + 24); ctx.lineTo(pad + br, pad + 24);
        ctx.moveTo(w - pad - br, pad); ctx.lineTo(w - pad, pad); ctx.lineTo(w - pad, pad + br);
        ctx.moveTo(w - pad, h - pad - br); ctx.lineTo(w - pad, h - pad); ctx.lineTo(w - pad - br, h - pad);
        ctx.stroke();
        ctx.restore();
      }
  }, [loadedImg, grade, camLabel, timecode, showOriginal]);

  const handleUploadSource = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      setUploadedUrl(String(reader.result));
      setUploadedName(file.name.replace(/\.[^.]+$/, ''));
      onNotify(`Loaded "${file.name}" into Horror Darkroom Lab.`, 'info');
    };
    reader.readAsDataURL(file);
  };

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `morbid-darkroom-${grade.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    a.click();
    onNotify('Downloaded processed horror plate PNG.', 'success');
  };

  const handleSaveToGallery = async () => {
    if (!canvasRef.current) return;
    setSaving(true);
    try {
      const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.93);
      const palette = await extractPaletteFromImageUrl(dataUrl, 6);
      const baseTitle = uploadedUrl
        ? uploadedName
        : sourceArtwork?.title ?? 'Darkroom Study';
      onSaveProcessedArtwork({
        sourceArtwork: uploadedUrl ? null : sourceArtwork,
        title: `${baseTitle} · ${grade.name}`,
        imageUrl: dataUrl,
        width: canvasRef.current.width,
        height: canvasRef.current.height,
        presetName: grade.name,
        palette,
      });
    } finally {
      setSaving(false);
    }
  };

  const sliders: Array<{ key: keyof DarkroomGrade; label: string; max: number; min?: number }> = [
    { key: 'shadowCrush', label: 'Void Shadow Crush', max: 100 },
    { key: 'contrast', label: 'Harsh Contrast', min: -20, max: 80 },
    { key: 'desaturate', label: 'Drain Color / Corpse Pale', max: 100 },
    { key: 'bloodTone', label: 'Arterial Blood Split-Tone', max: 100 },
    { key: 'sicklyTint', label: 'Sickly Sodium / Night-Cam', max: 100 },
    { key: 'grain', label: '35mm Film Grain / Static', max: 100 },
    { key: 'rgbSplit', label: 'VHS RGB Split (Chromatic)', max: 22 },
    { key: 'scanlines', label: 'CRT Scanlines', max: 100 },
    { key: 'glitchTears', label: 'Magnetic Tape Glitch Tears', max: 100 },
    { key: 'scratches', label: 'Plate Scratches & Fiber', max: 100 },
    { key: 'vignette', label: 'Claustrophobic Vignette', max: 100 },
  ];

  return (
    <div className="stack">
      {/* Top Source & Presets Strip */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <div className="panel-eyebrow" style={{ color: 'var(--accent-oxblood)' }}>
              Cursed Film &amp; Chemical Finisher
            </div>
            <h2 className="panel-title">
              <Film size={17} color="var(--accent-oxblood)" /> Horror Darkroom Post-Processing Lab
            </h2>
          </div>
          <div className="row wrap">
            <select
              className="select"
              style={{ width: 250 }}
              value={uploadedUrl ? '__uploaded__' : selectedArtworkId}
              onChange={(e) => {
                if (e.target.value === '__uploaded__') return;
                setUploadedUrl(null);
                setSelectedArtworkId(e.target.value);
              }}
            >
              {uploadedUrl && <option value="__uploaded__">Uploaded: {uploadedName}</option>}
              {artworks.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </select>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUploadSource(f);
                e.target.value = '';
              }}
            />
            <button className="btn btn-sm" onClick={() => fileRef.current?.click()}>
              <Upload size={13} /> Upload Own Photo
            </button>
          </div>
        </div>

        <div className="panel-body">
          <div className="grid-3" style={{ gap: 10 }}>
            {HORROR_GRADES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`archetype-btn ${activePresetId === item.id ? 'active' : ''}`}
                onClick={() => {
                  setActivePresetId(item.id);
                  setGrade({ ...item.grade });
                  setShowOriginal(false);
                }}
              >
                <strong style={{ fontSize: 13.5 }}>{item.grade.name}</strong>
                <div className="muted" style={{ fontSize: 11.5, marginTop: 3 }}>
                  {item.desc}
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="studio-layout">
        {/* Left: Live Canvas Stage */}
        <section className="panel">
          <div className="panel-header">
            <div className="row">
              <span className="badge badge-oxblood">LIVE DARKROOM PREVIEW</span>
              <span className="font-mono muted" style={{ fontSize: 11 }}>
                {showOriginal ? 'RAW ORIGINAL' : grade.name.toUpperCase()}
              </span>
            </div>
            <div className="row">
              <button
                className={`btn btn-xs ${showOriginal ? 'btn-primary' : ''}`}
                onClick={() => setShowOriginal((v) => !v)}
              >
                <Eye size={12} /> {showOriginal ? 'Showing Original' : 'Compare Original'}
              </button>
              <button className="btn btn-xs" onClick={handleDownload}>
                <Download size={12} /> PNG
              </button>
              <button
                id="darkroom-save-gallery-btn"
                className="btn btn-crimson btn-xs"
                disabled={saving}
                onClick={() => void handleSaveToGallery()}
              >
                <Save size={12} /> {saving ? 'Saving…' : 'Save to Gallery'}
              </button>
            </div>
          </div>
          <div
            className="panel-body"
            style={{
              background: 'var(--mat-bg)',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              minHeight: 480,
              padding: 20,
            }}
          >
            <canvas
              ref={canvasRef}
              style={{
                maxWidth: '100%',
                maxHeight: '68vh',
                border: '1px solid var(--border-strong)',
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.85)',
              }}
            />
          </div>
        </section>

        {/* Right: Chemical & Tape Controls */}
        <section className="panel">
          <div className="panel-header">
            <h3 className="panel-title">
              <Sliders size={15} /> Chemical &amp; Tape Controls
            </h3>
            <button
              className="btn btn-ghost btn-xs"
              onClick={() => {
                setActivePresetId('');
                setGrade({ ...CLEAN_GRADE });
              }}
            >
              <RotateCcw size={12} /> Reset
            </button>
          </div>

          <div className="panel-body stack-sm">
            {sliders.map((s) => {
              const val = Number(grade[s.key]);
              return (
                <div key={s.key}>
                  <div className="row-between font-mono muted" style={{ fontSize: 11 }}>
                    <span>{s.label}</span>
                    <span>{val}</span>
                  </div>
                  <input
                    type="range"
                    min={s.min ?? 0}
                    max={s.max}
                    value={val}
                    style={{ width: '100%' }}
                    onChange={(e) => {
                      setActivePresetId('');
                      setGrade((prev) => ({ ...prev, [s.key]: Number(e.target.value) }));
                    }}
                  />
                </div>
              );
            })}

            <div className="divider" />

            <div className="row-between">
              <span className="field-label">Found-Footage REC Overlay</span>
              <button
                className={`btn btn-xs ${grade.timestampOverlay ? 'btn-crimson' : ''}`}
                onClick={() =>
                  setGrade((prev) => ({
                    ...prev,
                    timestampOverlay: !prev.timestampOverlay,
                  }))
                }
              >
                {grade.timestampOverlay ? 'REC Burn-In ON' : 'OFF'}
              </button>
            </div>

            {grade.timestampOverlay && (
              <div className="stack-sm">
                <input
                  className="input font-mono"
                  style={{ fontSize: 12 }}
                  value={camLabel}
                  onChange={(e) => setCamLabel(e.target.value)}
                  placeholder="Camera label…"
                />
                <input
                  className="input font-mono"
                  style={{ fontSize: 12 }}
                  value={timecode}
                  onChange={(e) => setTimecode(e.target.value)}
                  placeholder="Timestamp…"
                />
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
