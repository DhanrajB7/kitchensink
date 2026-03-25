// Draws a football pitch on a canvas context
// All coordinates are percentage-based (0-100), converted to pixel positions

export function drawPitch(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const w = width;
  const h = height;

  // Background
  ctx.fillStyle = '#1a6b37';
  ctx.fillRect(0, 0, w, h);

  // Grass stripes
  const stripeCount = 12;
  for (let i = 0; i < stripeCount; i++) {
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.03)';
      ctx.fillRect((i / stripeCount) * w, 0, w / stripeCount, h);
    }
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 2;

  // Outer boundary
  const margin = 0.04;
  const left = w * margin;
  const top = h * margin;
  const pw = w * (1 - 2 * margin);
  const ph = h * (1 - 2 * margin);

  ctx.strokeRect(left, top, pw, ph);

  // Center line
  ctx.beginPath();
  ctx.moveTo(w / 2, top);
  ctx.lineTo(w / 2, top + ph);
  ctx.stroke();

  // Center circle
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, Math.min(pw, ph) * 0.12, 0, Math.PI * 2);
  ctx.stroke();

  // Center dot
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 3, 0, Math.PI * 2);
  ctx.fill();

  // Penalty areas
  const paW = pw * 0.16;
  const paH = ph * 0.44;
  const paY = top + (ph - paH) / 2;

  // Left penalty area
  ctx.strokeRect(left, paY, paW, paH);
  // Right penalty area
  ctx.strokeRect(left + pw - paW, paY, paW, paH);

  // Goal areas (6-yard box)
  const gaW = pw * 0.055;
  const gaH = ph * 0.2;
  const gaY = top + (ph - gaH) / 2;

  ctx.strokeRect(left, gaY, gaW, gaH);
  ctx.strokeRect(left + pw - gaW, gaY, gaW, gaH);

  // Penalty spots
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  const penX = pw * 0.12;
  ctx.beginPath();
  ctx.arc(left + penX, h / 2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(left + pw - penX, h / 2, 3, 0, Math.PI * 2);
  ctx.fill();

  // Penalty arcs
  ctx.beginPath();
  ctx.arc(left + penX, h / 2, Math.min(pw, ph) * 0.12, -0.7, 0.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(left + pw - penX, h / 2, Math.min(pw, ph) * 0.12, Math.PI - 0.7, Math.PI + 0.7);
  ctx.stroke();

  // Corner arcs
  const cornerR = pw * 0.015;
  const corners = [
    [left, top],
    [left + pw, top],
    [left, top + ph],
    [left + pw, top + ph],
  ];
  const cornerAngles = [
    [0, Math.PI / 2],
    [Math.PI / 2, Math.PI],
    [1.5 * Math.PI, 2 * Math.PI],
    [Math.PI, 1.5 * Math.PI],
  ];
  corners.forEach(([cx, cy], i) => {
    ctx.beginPath();
    ctx.arc(cx, cy, cornerR, cornerAngles[i][0], cornerAngles[i][1]);
    ctx.stroke();
  });
}

// Convert percentage coordinates to canvas pixel coordinates
export function toPixel(pct: number, size: number): number {
  return (pct / 100) * size;
}

export function toPct(px: number, size: number): number {
  return (px / size) * 100;
}
