// Arma una imagen vertical (1080x1350, formato de Instagram/WhatsApp) con el versículo del día
// y la comparte con el menú del teléfono. Si el navegador no puede compartir archivos, la descarga.

const W = 1080;
const H = 1350;

const loadImage = (src: string) => new Promise<HTMLImageElement | null>(resolve => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null);
  img.src = src;
});

// Parte el texto en renglones que quepan en el ancho dado
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// Rectangulo con esquinas redondeadas (roundRect no existe en Safari viejo)
function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Colores del rediseño: noche del desierto, dorado y brasa
const FONDO = '#0a0908';
const ORO = '#f2b33d';
const ORO_CLARO = '#ffd27a';
const BRASA = '#e5562b';
const TEXTO = '#f6f1e7';

async function drawVerse(verse: { t: string; r: string; m: string }): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  try {
    await Promise.all([
      document.fonts.load('80px Anton'),
      document.fonts.load('400 60px Oswald'),
      document.fonts.load('600 34px Inter'),
      document.fonts.load('900 30px Inter'),
    ]);
  } catch { /* se usan fuentes del sistema */ }

  // Fondo negro con resplandor dorado arriba y brasa abajo
  ctx.fillStyle = FONDO;
  ctx.fillRect(0, 0, W, H);
  const oro = ctx.createRadialGradient(W * 0.85, H * 0.08, 0, W * 0.85, H * 0.08, 900);
  oro.addColorStop(0, 'rgba(242,179,61,0.30)');
  oro.addColorStop(0.45, 'rgba(201,138,30,0.10)');
  oro.addColorStop(1, 'rgba(242,179,61,0)');
  ctx.fillStyle = oro;
  ctx.fillRect(0, 0, W, H);
  const brasa = ctx.createRadialGradient(0, H, 0, 0, H, 800);
  brasa.addColorStop(0, 'rgba(229,86,43,0.20)');
  brasa.addColorStop(1, 'rgba(229,86,43,0)');
  ctx.fillStyle = brasa;
  ctx.fillRect(0, 0, W, H);

  // Marco fino dorado y franja de abajo
  ctx.strokeStyle = 'rgba(242,179,61,0.28)';
  ctx.lineWidth = 2;
  rounded(ctx, 36, 36, W - 72, H - 72, 28);
  ctx.stroke();
  const franja = ctx.createLinearGradient(0, 0, W, 0);
  franja.addColorStop(0, '#c98a1e');
  franja.addColorStop(0.45, ORO);
  franja.addColorStop(1, BRASA);
  ctx.fillStyle = franja;
  ctx.fillRect(0, H - 12, W, 12);

  // Comillas grandes de fondo
  ctx.fillStyle = 'rgba(242,179,61,0.08)';
  ctx.font = '420px Anton, Georgia, serif';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('“', W - 300, 470);

  // Etiqueta "Versiculo del dia"
  const X = 110;
  ctx.font = '900 30px Inter, Arial, sans-serif';
  const kicker = 'VERSÍCULO DEL DÍA';
  try { (ctx as any).letterSpacing = '5px'; } catch { /* sin espaciado */ }
  const kW = ctx.measureText(kicker).width + 52;
  ctx.fillStyle = ORO;
  rounded(ctx, X, 140, kW, 60, 30);
  ctx.fill();
  ctx.fillStyle = FONDO;
  ctx.fillText(kicker, X + 28, 182);
  try { (ctx as any).letterSpacing = '0px'; } catch { /* sin espaciado */ }

  // Versiculo: se ajusta el tamaño para que siempre quepa
  const text = `“${verse.t}”`;
  let size = 78;
  let lines: string[] = [];
  do {
    ctx.font = `400 ${size}px Oswald, Arial, sans-serif`;
    lines = wrap(ctx, text, W - 2 * X - 20);
    size -= 3;
  } while (lines.length * size * 1.25 > 640 && size > 38);
  size += 3;
  const lineH = size * 1.25;
  // Se centra el bloque (versiculo + cita + motivacion) entre la etiqueta y el pie
  ctx.font = '600 32px Inter, Arial, sans-serif';
  const motivo = verse.m ? wrap(ctx, verse.m, W - 2 * X).slice(0, 3) : [];
  const alto = lines.length * lineH + 112 + (motivo.length ? 54 + motivo.length * 46 : 0);
  const arriba = 250, abajo = H - 250;
  ctx.font = `400 ${size}px Oswald, Arial, sans-serif`;
  ctx.fillStyle = TEXTO;
  let y = Math.max(arriba, arriba + (abajo - arriba - alto) / 2) + size;
  for (const l of lines) { ctx.fillText(l, X, y); y += lineH; }

  // Referencia en pastilla dorada con borde
  y += 40;
  ctx.font = '400 42px Anton, Oswald, Arial, sans-serif';
  const ref = verse.r.toUpperCase();
  try { (ctx as any).letterSpacing = '3px'; } catch { /* sin espaciado */ }
  const refW = ctx.measureText(ref).width + 64;
  ctx.strokeStyle = 'rgba(242,179,61,0.6)';
  ctx.lineWidth = 2;
  rounded(ctx, X, y - 50, refW, 72, 36);
  ctx.stroke();
  ctx.fillStyle = ORO_CLARO;
  ctx.fillText(ref, X + 32, y + 2);
  try { (ctx as any).letterSpacing = '0px'; } catch { /* sin espaciado */ }

  // Motivacion
  if (motivo.length) {
    y += 100;
    ctx.font = '600 32px Inter, Arial, sans-serif';
    ctx.fillStyle = 'rgba(232,224,210,0.72)';
    for (const l of motivo) { ctx.fillText(l, X, y); y += 46; }
  }

  // Pie con logo y sitio (el logo mide 1024x571)
  const logo = await loadImage('/logo-diosmasgym-md.webp') || await loadImage('/logo-diosmasgym.png');
  const footY = H - 210;
  ctx.fillStyle = 'rgba(242,179,61,0.25)';
  ctx.fillRect(X, footY - 20, W - 2 * X, 2);
  let tx = X;
  if (logo) {
    const lh = 96;
    const lw = Math.round(lh * (logo.naturalWidth || 1024) / (logo.naturalHeight || 571));
    ctx.drawImage(logo, X - 34, footY + 12, lw, lh);
    tx = X - 34 + lw + 4;
  }
  ctx.fillStyle = ORO;
  ctx.font = '400 56px Anton, Oswald, Arial, sans-serif';
  try { (ctx as any).letterSpacing = '3px'; } catch { /* sin espaciado */ }
  ctx.fillText('DIOSMASGYM', tx, footY + 72);
  try { (ctx as any).letterSpacing = '0px'; } catch { /* sin espaciado */ }
  ctx.fillStyle = 'rgba(232,224,210,0.65)';
  ctx.font = '600 28px Inter, Arial, sans-serif';
  ctx.fillText('diosmasgym.com · Fe + Gym + Música', tx, footY + 114);

  return new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('canvas')), 'image/png'));
}

export async function shareVerseImage(verse: { t: string; r: string; m: string }): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const blob = await drawVerse(verse);
  const fileName = `versiculo-${verse.r.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });
  const nav = navigator as any;
  if (nav.canShare && nav.canShare({ files: [file] })) {
    try {
      await nav.share({ files: [file], text: `${verse.r} ✝ Versículo del día en https://www.diosmasgym.com` });
      return 'shared';
    } catch (e: any) {
      if (e?.name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return 'downloaded';
}
