import type { Artwork, SeriesCollection } from '../types/atelier';

function loadImg(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export async function generateContactSheetPng(
  title: string,
  subtitle: string,
  artworks: Artwork[],
  editionNote = 'The Morbid Atelier · Archival Contact Proof',
): Promise<string> {
  const cols = Math.min(3, Math.max(1, artworks.length));
  const rows = Math.max(1, Math.ceil(artworks.length / cols));
  const cellW = 420;
  const cellH = 540;
  const pad = 48;
  const gap = 28;
  const headerH = 156;
  const footerH = 72;

  const width = pad * 2 + cols * cellW + (cols - 1) * gap;
  const height = headerH + rows * cellH + (rows - 1) * gap + footerH + pad;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Noir silver-gelatin sheet ground
  ctx.fillStyle = '#07090d';
  ctx.fillRect(0, 0, width, height);

  // Hairline outer border
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.24)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(20, 20, width - 40, height - 40);

  // Header typography
  ctx.fillStyle = '#9ba5b5';
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillText('THE MORBID ATELIER · ARCHIVAL CONTACT SHEET', pad, 62);

  ctx.fillStyle = '#f3f5f8';
  ctx.font = '600 36px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(title, pad, 104);

  ctx.fillStyle = '#8b95a6';
  ctx.font = 'italic 18px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(subtitle || `${artworks.length} curated plates`, pad, 132);

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.14)';
  ctx.beginPath();
  ctx.moveTo(pad, headerH - 12);
  ctx.lineTo(width - pad, headerH - 12);
  ctx.stroke();

  const imgs = await Promise.all(artworks.map((a) => loadImg(a.imageUrl)));

  artworks.forEach((art, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = pad + col * (cellW + gap);
    const y = headerH + row * (cellH + gap);

    // Mat card frame
    ctx.fillStyle = '#0f1218';
    ctx.fillRect(x, y, cellW, cellH);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, cellW, cellH);

    // Image box
    const imgPad = 14;
    const imgW = cellW - imgPad * 2;
    const imgH = 396;
    ctx.fillStyle = '#040507';
    ctx.fillRect(x + imgPad, y + imgPad, imgW, imgH);

    const img = imgs[idx];
    if (img) {
      const ratio = Math.min(imgW / img.width, imgH / img.height);
      const dw = img.width * ratio;
      const dh = img.height * ratio;
      ctx.drawImage(
        img,
        x + imgPad + (imgW - dw) / 2,
        y + imgPad + (imgH - dh) / 2,
        dw,
        dh,
      );
    }

    // Metadata footer per plate
    const metaY = y + imgPad + imgH + 26;
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.fillText(
      `PLATE ${String(idx + 1).padStart(2, '0')} · SEED ${art.seed} · ${art.tier.toUpperCase()}`,
      x + imgPad,
      metaY,
    );

    ctx.fillStyle = '#f3f5f8';
    ctx.font = '600 18px "Cormorant Garamond", Georgia, serif';
    const clippedTitle = art.title.length > 36 ? `${art.title.slice(0, 35)}…` : art.title;
    ctx.fillText(clippedTitle, x + imgPad, metaY + 24);

    // Palette dots
    art.palette.slice(0, 6).forEach((sw, si) => {
      ctx.fillStyle = sw.hex;
      ctx.fillRect(x + imgPad + si * 22, metaY + 40, 16, 10);
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.strokeRect(x + imgPad + si * 22, metaY + 40, 16, 10);
    });

    ctx.fillStyle = '#737d8f';
    ctx.font = '400 11px "JetBrains Mono", monospace';
    ctx.fillText(`${art.aspectRatio} · ${art.provider}`, x + imgPad, metaY + 72);
  });

  // Bottom edition mark
  ctx.fillStyle = '#737d8f';
  ctx.font = '400 12px "JetBrains Mono", monospace';
  ctx.fillText(
    `${editionNote} · Exported ${new Date().toISOString().slice(0, 10)}`,
    pad,
    height - 34,
  );

  return canvas.toDataURL('image/png');
}

export function buildExhibitionZineHtml(
  series: SeriesCollection,
  artworks: Artwork[],
): string {
  const esc = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const platesHtml = artworks
    .map(
      (art, i) => `
      <article class="plate">
        <div class="plate-img-wrap">
          <img src="${art.imageUrl}" alt="${esc(art.title)}" />
        </div>
        <div class="plate-meta">
          <div class="plate-num">PLATE ${String(i + 1).padStart(2, '0')} · SEED ${art.seed} · ${esc(art.tier.toUpperCase())}</div>
          <h2>${esc(art.title)}</h2>
          <p class="prompt">${esc(art.prompt)}</p>
          ${art.notes ? `<p class="notes">${esc(art.notes)}</p>` : ''}
          <div class="swatches">
            ${art.palette
              .map(
                (p) =>
                  `<span class="swatch"><i style="background:${p.hex}"></i>${esc(p.name)} (${p.hex})</span>`,
              )
              .join('')}
          </div>
        </div>
      </article>`,
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${esc(series.title)} — The Morbid Atelier Exhibition Zine</title>
<style>
  @page { margin: 16mm; }
  body { background: #090b0f; color: #f3f5f8; font-family: Georgia, serif; margin: 0; padding: 40px; }
  header { border-bottom: 1px solid #232a36; padding-bottom: 24px; margin-bottom: 36px; }
  .eyebrow { font-family: monospace; font-size: 11px; letter-spacing: 0.16em; color: #9ba5b5; text-transform: uppercase; }
  h1 { font-size: 40px; font-weight: 500; margin: 8px 0 6px; letter-spacing: 0.03em; }
  .subtitle { font-style: italic; color: #9ba5b5; font-size: 18px; margin: 0 0 14px; }
  .statement { max-width: 72ch; line-height: 1.65; color: #cbd5e1; }
  .plate { display: grid; grid-template-columns: 340px 1fr; gap: 28px; margin-bottom: 40px; padding-bottom: 32px; border-bottom: 1px solid #1b202b; page-break-inside: avoid; }
  .plate-img-wrap { background: #040507; border: 1px solid #222834; padding: 12px; }
  .plate-img-wrap img { width: 100%; height: auto; display: block; }
  .plate-num { font-family: monospace; font-size: 11px; color: #cbd5e1; letter-spacing: 0.12em; }
  h2 { font-size: 26px; font-weight: 500; margin: 8px 0 12px; }
  .prompt { font-family: monospace; font-size: 12px; line-height: 1.6; color: #b4becd; background: #0f1218; padding: 12px; border: 1px solid #202633; }
  .notes { font-style: italic; color: #d6dde8; margin-top: 12px; }
  .swatches { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
  .swatch { font-family: monospace; font-size: 11px; display: inline-flex; align-items: center; gap: 6px; padding: 4px 8px; border: 1px solid #222834; }
  .swatch i { width: 10px; height: 10px; display: inline-block; border: 1px solid rgba(255,255,255,0.2); }
  footer { font-family: monospace; font-size: 11px; color: #737d8f; margin-top: 24px; }
  @media print { body { background: #ffffff; color: #0f1115; } .prompt { background: #f3f4f6; color: #1f242d; border-color: #d4d8df; } .plate-img-wrap { background: #f8f9fa; } }
</style>
</head>
<body>
  <header>
    <div class="eyebrow">The Morbid Atelier · Exhibition Folio · ${esc(series.status.toUpperCase())}</div>
    <h1>${esc(series.title)}</h1>
    <p class="subtitle">${esc(series.subtitle)}</p>
    <p class="statement">${esc(series.curatorialStatement)}</p>
  </header>
  ${platesHtml}
  <footer>${esc(series.editionNote)} · Generated ${new Date().toISOString().slice(0, 10)}</footer>
</body>
</html>`;
}
