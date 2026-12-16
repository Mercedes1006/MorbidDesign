import type { PaletteSwatch } from '../types/atelier';

interface NamedPigment {
  name: string;
  r: number;
  g: number;
  b: number;
}

const ARCHIVAL_PIGMENTS: NamedPigment[] = [
  { name: 'Lampblack', r: 16, g: 14, b: 13 },
  { name: 'Obsidian Velvet', r: 26, g: 22, b: 24 },
  { name: 'Nocturne Slate', r: 30, g: 38, b: 44 },
  { name: 'Raw Umber', r: 66, g: 48, b: 34 },
  { name: 'Walnut Ink', r: 88, g: 64, b: 44 },
  { name: 'Aged Vellum', r: 122, g: 102, b: 76 },
  { name: 'Tarnished Brass', r: 148, g: 118, b: 68 },
  { name: 'Burnished Gold', r: 198, g: 160, b: 96 },
  { name: 'Bone Ivory', r: 226, g: 214, b: 192 },
  { name: 'Chalk Parchment', r: 242, g: 236, b: 224 },
  { name: 'Dried Oxblood', r: 108, g: 34, b: 36 },
  { name: 'Madder Crimson', r: 152, g: 44, b: 48 },
  { name: 'Black Hellebore', r: 64, g: 40, b: 48 },
  { name: 'Nightshade Moss', r: 58, g: 72, b: 56 },
  { name: 'Oxidized Verdigris', r: 94, g: 138, b: 120 },
  { name: 'Luna Verdigris', r: 144, g: 172, b: 132 },
  { name: 'Cold Pewter', r: 104, g: 114, b: 122 },
  { name: 'Lunar Mist', r: 158, g: 170, b: 178 },
  { name: 'Candle Amber', r: 212, g: 154, b: 74 },
  { name: 'Venetian Rust', r: 142, g: 74, b: 46 },
];

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full.slice(0, 6), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function nearestPigmentName(r: number, g: number, b: number): string {
  let best = ARCHIVAL_PIGMENTS[0];
  let bestDist = Infinity;
  for (const p of ARCHIVAL_PIGMENTS) {
    const dr = r - p.r;
    const dg = g - p.g;
    const db = b - p.b;
    const dist = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
    if (dist < bestDist) {
      bestDist = dist;
      best = p;
    }
  }
  return best.name;
}

export async function extractPaletteFromImageUrl(
  imageUrl: string,
  count = 6,
): Promise<PaletteSwatch[]> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 72;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve([]);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        const buckets = new Map<string, { r: number; g: number; b: number; n: number }>();
        let total = 0;

        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 128) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          // Quantize into 24-step color cubes
          const qr = Math.floor(r / 24);
          const qg = Math.floor(g / 24);
          const qb = Math.floor(b / 24);
          const key = `${qr}-${qg}-${qb}`;
          const existing = buckets.get(key);
          if (existing) {
            existing.r += r;
            existing.g += g;
            existing.b += b;
            existing.n += 1;
          } else {
            buckets.set(key, { r, g, b, n: 1 });
          }
          total++;
        }

        const sorted = Array.from(buckets.values())
          .map((b) => ({
            r: b.r / b.n,
            g: b.g / b.n,
            b: b.b / b.n,
            n: b.n,
          }))
          .sort((a, b) => b.n - a.n);

        const chosen: typeof sorted = [];
        for (const candidate of sorted) {
          const tooClose = chosen.some((c) => {
            const dr = c.r - candidate.r;
            const dg = c.g - candidate.g;
            const db = c.b - candidate.b;
            return Math.sqrt(dr * dr + dg * dg + db * db) < 42;
          });
          if (!tooClose) {
            chosen.push(candidate);
          }
          if (chosen.length >= count) break;
        }

        // Fill remaining if image was very monochrome
        if (chosen.length < count) {
          for (const candidate of sorted) {
            if (!chosen.includes(candidate)) {
              chosen.push(candidate);
              if (chosen.length >= count) break;
            }
          }
        }

        const chosenTotal = chosen.reduce((acc, c) => acc + c.n, 0) || total || 1;
        const swatches: PaletteSwatch[] = chosen.map((c) => ({
          hex: rgbToHex(c.r, c.g, c.b),
          name: nearestPigmentName(c.r, c.g, c.b),
          percentage: Math.max(2, Math.round((c.n / chosenTotal) * 100)),
        }));

        resolve(swatches);
      } catch {
        resolve([]);
      }
    };
    img.onerror = () => resolve([]);
    img.src = imageUrl;
  });
}
