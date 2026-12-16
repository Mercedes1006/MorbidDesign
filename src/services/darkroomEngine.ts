import type { AspectRatio, PaletteSwatch, QualityTier } from '../types/atelier';
import { hexToRgb, nearestPigmentName, rgbToHex } from '../utils/paletteExtractor';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getDimensionsForAspect(
  aspectRatio: AspectRatio,
  tier: QualityTier,
): { width: number; height: number } {
  const scale = tier === 'economy' ? 0.72 : tier === 'balanced' ? 0.88 : 1.0;
  const base: Record<AspectRatio, [number, number]> = {
    '1:1': [896, 896],
    '3:4': [768, 1024],
    '4:3': [1024, 768],
    '2:3': [704, 1056],
    '16:9': [1152, 648],
    '9:16': [648, 1152],
  };
  const [w, h] = base[aspectRatio] ?? [768, 1024];
  return {
    width: Math.round((w * scale) / 8) * 8,
    height: Math.round((h * scale) / 8) * 8,
  };
}

type MotifKind = 'moth' | 'botanical' | 'astrolabe' | 'cloister';

function detectMotif(prompt: string, rand: () => number): MotifKind {
  const lower = prompt.toLowerCase();
  if (/moth|butterfly|wing|insect|entomolog|acherontia/.test(lower)) return 'moth';
  if (/cloister|abbey|cathedral|arch|nave|ruin|chapel|stone/.test(lower)) return 'cloister';
  if (/astrolabe|skull|cranium|hourglass|vanitas|moon|celestial|eclipse/.test(lower))
    return 'astrolabe';
  if (/heart|nightshade|hellebore|rose|botanical|root|vine|herbarium|flower/.test(lower))
    return 'botanical';
  const motifs: MotifKind[] = ['moth', 'botanical', 'astrolabe', 'cloister'];
  return motifs[Math.floor(rand() * motifs.length)];
}

export interface DarkroomRenderResult {
  imageUrl: string;
  width: number;
  height: number;
  palette: PaletteSwatch[];
}

export function renderDarkroomPlate(options: {
  prompt: string;
  seed: number;
  aspectRatio: AspectRatio;
  tier: QualityTier;
  referencePalette?: PaletteSwatch[];
}): DarkroomRenderResult {
  const { prompt, seed, aspectRatio, tier, referencePalette } = options;
  const { width, height } = getDimensionsForAspect(aspectRatio, tier);
  const combinedSeed = (seed ^ hashString(prompt)) >>> 0;
  const rand = mulberry32(combinedSeed);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { imageUrl: '', width, height, palette: [] };
  }

  const lower = prompt.toLowerCase();
  const isEngraving = /copperplate|engraving|parchment|herbarium|vellum|etching|woodcut/.test(
    lower,
  );
  const isMoonlit = /moon|silver|pewter|cloister|slate|mist/.test(lower);
  const isOxblood = /oxblood|crimson|blood|heart|rose|damask|madder/.test(lower);
  const isVerdigris = /verdigris|luna|moss|nightshade|bronze|patina/.test(lower);

  // Derive cohesive dark-art pigment set
  let bgDeep = isEngraving ? '#1d1813' : isMoonlit ? '#101418' : '#0f0c0a';
  let bgMid = isEngraving ? '#4c3e2d' : isMoonlit ? '#263038' : '#261e17';
  let accentPrimary = isOxblood ? '#8d2d2e' : isMoonlit ? '#9aa9b4' : '#c6a267';
  let accentSecondary = isVerdigris ? '#6d9179' : isOxblood ? '#c69e63' : '#7b5b37';
  let inkLight = isEngraving ? '#dfd1b6' : '#e6dcc8';

  if (referencePalette && referencePalette.length >= 3) {
    const sortedByLum = [...referencePalette].sort((a, b) => {
      const ca = hexToRgb(a.hex);
      const cb = hexToRgb(b.hex);
      return ca.r * 0.3 + ca.g * 0.59 + ca.b * 0.11 - (cb.r * 0.3 + cb.g * 0.59 + cb.b * 0.11);
    });
    bgDeep = sortedByLum[0].hex;
    bgMid = sortedByLum[Math.min(1, sortedByLum.length - 1)].hex;
    accentPrimary = sortedByLum[Math.floor(sortedByLum.length * 0.6)].hex;
    accentSecondary = sortedByLum[Math.floor(sortedByLum.length * 0.4)].hex;
    inkLight = sortedByLum[sortedByLum.length - 1].hex;
  }

  // 1. Chiaroscuro ground
  const cx = width * (0.42 + rand() * 0.16);
  const cy = height * (0.36 + rand() * 0.18);
  const grad = ctx.createRadialGradient(cx, cy, width * 0.04, width * 0.5, height * 0.5, Math.max(width, height) * 0.78);
  grad.addColorStop(0, bgMid);
  grad.addColorStop(0.58, bgDeep);
  grad.addColorStop(1, '#080706');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle parchment warm wash for engraving mode
  if (isEngraving) {
    const pGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      width * 0.1,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.62,
    );
    pGrad.addColorStop(0, 'rgba(138, 114, 82, 0.42)');
    pGrad.addColorStop(0.75, 'rgba(72, 56, 39, 0.25)');
    pGrad.addColorStop(1, 'rgba(12, 9, 7, 0.78)');
    ctx.fillStyle = pGrad;
    ctx.fillRect(0, 0, width, height);
  }

  // 2. Raking chiaroscuro shaft of light
  ctx.save();
  const beamGrad = ctx.createLinearGradient(width * 0.12, 0, width * 0.85, height * 0.9);
  const rgbLight = hexToRgb(inkLight);
  beamGrad.addColorStop(0, `rgba(${rgbLight.r},${rgbLight.g},${rgbLight.b},0.14)`);
  beamGrad.addColorStop(0.45, `rgba(${rgbLight.r},${rgbLight.g},${rgbLight.b},0.03)`);
  beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(width * (0.05 + rand() * 0.2), 0);
  ctx.lineTo(width * (0.45 + rand() * 0.2), 0);
  ctx.lineTo(width * 0.95, height);
  ctx.lineTo(width * 0.3, height);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 3. Fine burin cross-hatching or aged craquelure texture
  ctx.save();
  ctx.strokeStyle = isEngraving ? 'rgba(20, 15, 11, 0.22)' : 'rgba(225, 210, 185, 0.045)';
  ctx.lineWidth = 0.75;
  const hatchSpacing = tier === 'masterpiece' ? 7 : tier === 'balanced' ? 10 : 14;
  if (isEngraving) {
    for (let x = -height; x < width + height; x += hatchSpacing) {
      if (rand() > 0.65) continue;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + height * 0.35, height);
      ctx.stroke();
    }
  } else {
    // Organic oil craquelure filaments
    const cracks = tier === 'masterpiece' ? 46 : 26;
    for (let i = 0; i < cracks; i++) {
      let x = rand() * width;
      let y = rand() * height;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 7; s++) {
        x += (rand() - 0.5) * 90;
        y += (rand() - 0.5) * 90;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  ctx.restore();

  // 4. Focal procedural artwork composition
  const motif = detectMotif(prompt, rand);
  const centerX = width * 0.5;
  const centerY = height * 0.5;
  const unit = Math.min(width, height);

  ctx.save();
  if (motif === 'moth') {
    drawMothReliquary(ctx, centerX, centerY, unit, accentPrimary, accentSecondary, inkLight, rand);
  } else if (motif === 'botanical') {
    drawBotanicalSpecimen(ctx, centerX, centerY, unit, accentPrimary, accentSecondary, inkLight, rand);
  } else if (motif === 'cloister') {
    drawGothicCloister(ctx, width, height, accentPrimary, accentSecondary, inkLight, rand);
  } else {
    drawAstrolabeVanitas(ctx, centerX, centerY, unit, accentPrimary, accentSecondary, inkLight, rand);
  }
  ctx.restore();

  // 5. Floating archival dust / golden spores
  ctx.save();
  const rgbAccent = hexToRgb(accentPrimary);
  for (let i = 0; i < 65; i++) {
    const px = rand() * width;
    const py = rand() * height;
    const pr = 0.6 + rand() * 2.1;
    ctx.fillStyle = `rgba(${rgbAccent.r}, ${rgbAccent.g}, ${rgbAccent.b}, ${0.08 + rand() * 0.25})`;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 6. Museum folio hairline border & corner registration marks
  const margin = Math.round(unit * 0.055);
  ctx.save();
  ctx.strokeStyle = `rgba(${rgbLight.r}, ${rgbLight.g}, ${rgbLight.b}, 0.24)`;
  ctx.lineWidth = 1;
  ctx.strokeRect(margin, margin, width - margin * 2, height - margin * 2);
  ctx.strokeStyle = `rgba(${rgbAccent.r}, ${rgbAccent.g}, ${rgbAccent.b}, 0.18)`;
  ctx.strokeRect(margin + 6, margin + 6, width - (margin + 6) * 2, height - (margin + 6) * 2);

  // Subtle plate number & seed engraving in bottom margin
  ctx.fillStyle = `rgba(${rgbLight.r}, ${rgbLight.g}, ${rgbLight.b}, 0.35)`;
  ctx.font = `${Math.max(10, Math.round(unit * 0.015))}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(
    `ATELIER PLATE · SEED ${seed} · ${tier.toUpperCase()}`,
    width / 2,
    height - margin * 0.4,
  );
  ctx.restore();

  // 7. Deep vignette
  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    unit * 0.28,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.72,
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(4,3,2,0.72)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  // Build palette summary directly from chosen pigments
  const rawHexes = [bgDeep, bgMid, accentPrimary, accentSecondary, inkLight, '#1b1613'];
  const percentages = [36, 22, 16, 12, 9, 5];
  const palette: PaletteSwatch[] = rawHexes.map((hex, i) => {
    const c = hexToRgb(hex);
    return {
      hex: rgbToHex(c.r, c.g, c.b),
      name: nearestPigmentName(c.r, c.g, c.b),
      percentage: percentages[i],
    };
  });

  return {
    imageUrl: canvas.toDataURL('image/jpeg', 0.92),
    width,
    height,
    palette,
  };
}

function drawMothReliquary(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  accent: string,
  secondary: string,
  light: string,
  rand: () => number,
) {
  // Glass cloche dome
  const domeW = unit * 0.52;
  const domeH = unit * 0.68;
  const baseY = cy + domeH * 0.44;
  const topY = cy - domeH * 0.42;

  ctx.save();
  // Brass pedestal
  const baseGrad = ctx.createLinearGradient(cx - domeW * 0.58, baseY, cx + domeW * 0.58, baseY);
  baseGrad.addColorStop(0, '#2c2114');
  baseGrad.addColorStop(0.35, accent);
  baseGrad.addColorStop(0.65, '#4b3822');
  baseGrad.addColorStop(1, '#1c150d');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 12, domeW * 0.58, unit * 0.048, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glass bell outline & reflection
  ctx.strokeStyle = 'rgba(235, 225, 205, 0.34)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - domeW * 0.5, baseY);
  ctx.lineTo(cx - domeW * 0.5, topY + domeW * 0.5);
  ctx.arc(cx, topY + domeW * 0.5, domeW * 0.5, Math.PI, 0, false);
  ctx.lineTo(cx + domeW * 0.5, baseY);
  ctx.stroke();

  // Brass finial
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(cx, topY - unit * 0.035, unit * 0.03, 0, Math.PI * 2);
  ctx.fill();

  // Symmetrical Moth specimen
  const my = cy - unit * 0.05;
  const wingSpan = unit * (0.32 + rand() * 0.07);
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(cx, my);
    ctx.scale(dir, 1);

    // Upper forewing
    const wg = ctx.createLinearGradient(0, -wingSpan * 0.4, wingSpan, wingSpan * 0.2);
    wg.addColorStop(0, '#1b1410');
    wg.addColorStop(0.55, secondary);
    wg.addColorStop(0.88, accent);
    wg.addColorStop(1, '#120e0b');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(4, -unit * 0.02);
    ctx.bezierCurveTo(wingSpan * 0.4, -wingSpan * 0.58, wingSpan * 1.05, -wingSpan * 0.42, wingSpan * 0.94, wingSpan * 0.05);
    ctx.bezierCurveTo(wingSpan * 0.62, wingSpan * 0.16, wingSpan * 0.3, wingSpan * 0.12, 4, unit * 0.03);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = light;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Lower hindwing
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.moveTo(4, unit * 0.02);
    ctx.bezierCurveTo(wingSpan * 0.55, wingSpan * 0.08, wingSpan * 0.62, wingSpan * 0.44, wingSpan * 0.25, wingSpan * 0.42);
    ctx.bezierCurveTo(wingSpan * 0.1, wingSpan * 0.38, 4, wingSpan * 0.24, 4, unit * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Wing ocellus (eye-spot)
    ctx.fillStyle = '#120d0a';
    ctx.beginPath();
    ctx.ellipse(wingSpan * 0.52, -wingSpan * 0.12, unit * 0.032, unit * 0.022, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = light;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Antenna
    ctx.strokeStyle = light;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(4, -unit * 0.055);
    ctx.quadraticCurveTo(unit * 0.04, -unit * 0.14, unit * 0.09, -unit * 0.13);
    ctx.stroke();

    ctx.restore();
  }

  // Thorax & death's-head emblem
  ctx.fillStyle = '#18120e';
  ctx.beginPath();
  ctx.ellipse(cx, my + unit * 0.02, unit * 0.028, unit * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(cx, my - unit * 0.025, unit * 0.015, 0, Math.PI * 2);
  ctx.fill();

  // Dried botanical stems inside base
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = cx + (i - 2) * unit * 0.07;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 6);
    ctx.quadraticCurveTo(bx, cy + unit * 0.15, bx + (rand() - 0.5) * unit * 0.12, cy + unit * 0.08 + rand() * unit * 0.1);
    ctx.stroke();
  }

  ctx.restore();
}

function drawBotanicalSpecimen(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  accent: string,
  secondary: string,
  light: string,
  rand: () => number,
) {
  ctx.save();
  // Engraved double botanical medallion
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, unit * 0.34, unit * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Branching golden roots & vines
  const branches = 10;
  for (let i = 0; i < branches; i++) {
    const angle = (i / branches) * Math.PI * 2 + rand() * 0.3;
    const len = unit * (0.24 + rand() * 0.16);
    const x2 = cx + Math.cos(angle) * len;
    const y2 = cy + Math.sin(angle) * len;
    const ctrlX = cx + Math.cos(angle + 0.35) * len * 0.58;
    const ctrlY = cy + Math.sin(angle + 0.35) * len * 0.58;

    ctx.strokeStyle = i % 2 === 0 ? secondary : accent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(ctrlX, ctrlY, x2, y2);
    ctx.stroke();

    // Botanical leaves / hellebore petals along vine
    for (let k = 0; k < 3; k++) {
      const t = 0.38 + k * 0.25;
      const lx = (1 - t) * (1 - t) * cx + 2 * (1 - t) * t * ctrlX + t * t * x2;
      const ly = (1 - t) * (1 - t) * cy + 2 * (1 - t) * t * ctrlY + t * t * y2;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(angle + (k % 2 === 0 ? 0.6 : -0.6));
      ctx.fillStyle = k === 2 ? accent : secondary;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.ellipse(unit * 0.025, 0, unit * 0.042, unit * 0.017, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = light;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Central sculpted botanical/anatomical vessel
  const coreGrad = ctx.createRadialGradient(
    cx - unit * 0.04,
    cy - unit * 0.06,
    unit * 0.02,
    cx,
    cy,
    unit * 0.19,
  );
  coreGrad.addColorStop(0, light);
  coreGrad.addColorStop(0.28, accent);
  coreGrad.addColorStop(0.8, '#2b1312');
  coreGrad.addColorStop(1, '#120908');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.moveTo(cx, cy + unit * 0.2);
  ctx.bezierCurveTo(cx - unit * 0.22, cy + unit * 0.06, cx - unit * 0.19, cy - unit * 0.18, cx - unit * 0.04, cy - unit * 0.16);
  ctx.bezierCurveTo(cx + unit * 0.01, cy - unit * 0.22, cx + unit * 0.18, cy - unit * 0.16, cx + unit * 0.15, cy + unit * 0.04);
  ctx.bezierCurveTo(cx + unit * 0.12, cy + unit * 0.14, cx + unit * 0.04, cy + unit * 0.18, cx, cy + unit * 0.2);
  ctx.closePath();
  ctx.fill();

  // Fine copperplate hatching lines across core
  ctx.strokeStyle = 'rgba(232, 218, 194, 0.36)';
  ctx.lineWidth = 0.9;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(cx - unit * 0.08 + i * 5, cy - unit * 0.11);
    ctx.quadraticCurveTo(cx + i * 7, cy, cx - unit * 0.03 + i * 4, cy + unit * 0.14);
    ctx.stroke();
  }

  ctx.restore();
}

function drawAstrolabeVanitas(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  unit: number,
  accent: string,
  secondary: string,
  light: string,
  rand: () => number,
) {
  ctx.save();
  const radius = unit * 0.31;

  // Concentric engraved astrolabe rings
  const ringRadii = [radius, radius * 0.88, radius * 0.72, radius * 0.54, radius * 0.26];
  ringRadii.forEach((r, idx) => {
    ctx.strokeStyle = idx % 2 === 0 ? accent : light;
    ctx.globalAlpha = idx === 0 ? 0.85 : 0.42;
    ctx.lineWidth = idx === 0 ? 3.5 : 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Degree graduation ticks
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = accent;
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const isMajor = deg % 30 === 0;
    const r1 = radius * (isMajor ? 0.82 : 0.88);
    const r2 = radius;
    ctx.lineWidth = isMajor ? 1.8 : 0.75;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * r1, cy + Math.sin(rad) * r1);
    ctx.lineTo(cx + Math.cos(rad) * r2, cy + Math.sin(rad) * r2);
    ctx.stroke();
  }

  // Offset ecliptic ring
  ctx.globalAlpha = 0.65;
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx + unit * 0.04, cy - unit * 0.045, radius * 0.62, 0, Math.PI * 2);
  ctx.stroke();

  // Alidade pointer bar
  const pointerAngle = -0.65 + rand() * 1.3;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(pointerAngle);
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-radius * 1.06, 0);
  ctx.lineTo(-radius * 0.15, -unit * 0.018);
  ctx.lineTo(radius * 1.06, 0);
  ctx.lineTo(radius * 0.15, unit * 0.018);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Central lunar / porcelain medallion
  ctx.globalAlpha = 1;
  const moonGrad = ctx.createRadialGradient(
    cx - unit * 0.05,
    cy - unit * 0.05,
    unit * 0.01,
    cx,
    cy,
    radius * 0.34,
  );
  moonGrad.addColorStop(0, light);
  moonGrad.addColorStop(0.65, accent);
  moonGrad.addColorStop(1, '#1a1410');
  ctx.fillStyle = moonGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Eclipsing shadow crescent
  ctx.fillStyle = '#0e0b0a';
  ctx.beginPath();
  ctx.arc(cx + radius * 0.13, cy - radius * 0.03, radius * 0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawGothicCloister(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  accent: string,
  secondary: string,
  light: string,
  rand: () => number,
) {
  ctx.save();
  const cx = width * 0.5;
  const baseY = height * 0.88;

  // Receding vaulted lancet arches
  for (let depth = 0; depth < 6; depth++) {
    const scale = 1 - depth * 0.13;
    const archW = width * 0.62 * scale;
    const archH = height * 0.7 * scale;
    const ay = baseY - (height * 0.04 * depth);

    ctx.strokeStyle = depth < 2 ? light : secondary;
    ctx.globalAlpha = Math.max(0.14, 0.55 - depth * 0.08);
    ctx.lineWidth = Math.max(1.2, 5 - depth * 0.7);

    // Pointed gothic arch
    ctx.beginPath();
    ctx.moveTo(cx - archW * 0.5, ay);
    ctx.lineTo(cx - archW * 0.5, ay - archH * 0.55);
    ctx.quadraticCurveTo(cx - archW * 0.45, ay - archH * 0.96, cx, ay - archH);
    ctx.quadraticCurveTo(cx + archW * 0.45, ay - archH * 0.96, cx + archW * 0.5, ay - archH * 0.55);
    ctx.lineTo(cx + archW * 0.5, ay);
    ctx.stroke();

    // Rose tracery inside innermost bay
    if (depth === 2) {
      const roseY = ay - archH * 0.72;
      const roseR = archW * 0.18;
      ctx.beginPath();
      ctx.arc(cx, roseY, roseR, 0, Math.PI * 2);
      ctx.stroke();
      for (let p = 0; p < 8; p++) {
        const a = (p / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, roseY);
        ctx.lineTo(cx + Math.cos(a) * roseR, roseY + Math.sin(a) * roseR);
        ctx.stroke();
      }
    }
  }

  // Warm candle altar glow in foreground
  const candleX = cx + (rand() - 0.5) * width * 0.12;
  const candleY = height * 0.64;
  const glow = ctx.createRadialGradient(candleX, candleY, 2, candleX, candleY, width * 0.24);
  glow.addColorStop(0, 'rgba(235, 185, 102, 0.75)');
  glow.addColorStop(0.22, 'rgba(198, 134, 62, 0.24)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(candleX, candleY, width * 0.24, 0, Math.PI * 2);
  ctx.fill();

  // Iron candelabra silhouette
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(candleX, candleY + 12);
  ctx.lineTo(candleX, baseY);
  ctx.moveTo(candleX - 24, baseY);
  ctx.lineTo(candleX + 24, baseY);
  ctx.moveTo(candleX - 28, candleY + 26);
  ctx.quadraticCurveTo(candleX, candleY + 42, candleX + 28, candleY + 26);
  ctx.stroke();

  // Wet stone perspective lines
  ctx.strokeStyle = 'rgba(210, 200, 185, 0.14)';
  ctx.lineWidth = 1;
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * 18, height * 0.72);
    ctx.lineTo(cx + i * 95, height);
    ctx.stroke();
  }

  ctx.restore();
}
