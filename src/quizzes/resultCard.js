/**
 * Generate a 1080×1080 downloadable result card on a canvas.
 * Keeps private answers / personalized analysis off the card.
 */

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`image-load-failed:${src}`));
    image.src = src;
  });
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) current = next;
    else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawCover(ctx, image, x, y, w, h) {
  const scale = Math.max(w / image.width, h / image.height);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (image.width - sw) / 2;
  const sy = (image.height - sh) / 2;
  ctx.drawImage(image, sx, sy, sw, sh, x, y, w, h);
}

export async function downloadResultCard({ quiz, personality, siteUrl = 'beit-lahamus.com' }) {
  const size = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas-unavailable');

  if (document.fonts?.ready) await document.fonts.ready;

  // Warm neutral background
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, '#f7f3ea');
  gradient.addColorStop(1, '#ebe6da');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  // Brand bar
  ctx.fillStyle = '#173d36';
  ctx.fillRect(0, 0, size, 88);
  ctx.fillStyle = '#e3bd8b';
  ctx.font = '700 28px Heebo, Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.direction = 'rtl';
  ctx.fillText('בית לחמוס', size - 48, 56);

  ctx.fillStyle = '#586b61';
  ctx.font = '500 22px Heebo, Arial, sans-serif';
  ctx.fillText(quiz.title, size - 48, 140);

  let personalityImage = null;
  try {
    personalityImage = await loadImage(personality.image);
  } catch {
    personalityImage = null;
  }

  const imageY = 170;
  const imageH = 360;
  const imageX = 48;
  const imageW = size - 96;
  ctx.fillStyle = '#d8dcd2';
  roundRect(ctx, imageX, imageY, imageW, imageH, 12);
  ctx.fill();
  if (personalityImage) {
    ctx.save();
    roundRect(ctx, imageX, imageY, imageW, imageH, 12);
    ctx.clip();
    drawCover(ctx, personalityImage, imageX, imageY, imageW, imageH);
    ctx.restore();
  }

  ctx.fillStyle = '#173d36';
  ctx.font = '700 48px Heebo, Arial, sans-serif';
  const titleLines = wrapText(ctx, personality.title, size - 96);
  let y = imageY + imageH + 70;
  for (const line of titleLines.slice(0, 2)) {
    ctx.fillText(line, size - 48, y);
    y += 58;
  }

  ctx.fillStyle = '#435e54';
  ctx.font = '400 28px Heebo, Arial, sans-serif';
  const summaryLines = wrapText(ctx, personality.summary, size - 96);
  y += 12;
  for (const line of summaryLines.slice(0, 3)) {
    ctx.fillText(line, size - 48, y);
    y += 40;
  }

  y += 24;
  const quoteText = personality.quote || personality.conclusion || '';
  if (quoteText) {
    ctx.fillStyle = '#93703e';
    ctx.font = '500 26px Heebo, Arial, sans-serif';
    const quoteLines = wrapText(ctx, quoteText, size - 96);
    for (const line of quoteLines.slice(0, 3)) {
      ctx.fillText(line, size - 48, y);
      y += 38;
    }
  }

  ctx.fillStyle = '#173d36';
  ctx.font = '600 24px Heebo, Arial, sans-serif';
  ctx.fillText(siteUrl, size - 48, size - 48);

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob((value) => (value ? resolve(value) : reject(new Error('blob-failed'))), 'image/png');
  });

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = `beit-lahamus-${quiz.slug}-${personality.slug}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
