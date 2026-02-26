// ── Drawing Engine ─────────────────────────────────────────────────────────────
// All canvas drawing operations for the smart board

export const drawStroke = (ctx, points, color, size, smooth = true) => {
  if (!points || points.length < 2) return;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = size;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalCompositeOperation = 'source-over';

  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  if (smooth && points.length > 2) {
    for (let i = 1; i < points.length - 1; i++) {
      const midX = (points[i].x + points[i + 1].x) / 2;
      const midY = (points[i].y + points[i + 1].y) / 2;
      ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
  } else {
    points.forEach((p) => ctx.lineTo(p.x, p.y));
  }

  ctx.stroke();
  ctx.restore();
};

export const erase = (ctx, x, y, size = 30) => {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,1)';
  ctx.fill();
  ctx.restore();
};

export const clearCanvas = (ctx, canvas) => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
};

export const drawCursor = (ctx, x, y, gesture, color) => {
  ctx.save();

  // Outer ring
  ctx.beginPath();
  ctx.arc(x, y, 16, 0, Math.PI * 2);
  ctx.strokeStyle = gesture === 'DRAW' ? color : 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Inner dot
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fillStyle = gesture === 'DRAW' ? color : 'rgba(255,255,255,0.9)';
  ctx.fill();

  ctx.restore();
};

// Draw a perfect shape (AI shape beautifier)
export const snapToShape = (points) => {
  if (points.length < 3) return null;

  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const width = maxX - minX;
  const height = maxY - minY;

  const start = points[0];
  const end = points[points.length - 1];
  const closeDist = Math.sqrt((end.x - start.x) ** 2 + (end.y - start.y) ** 2);
  const totalLength = points.reduce((acc, p, i) => {
    if (i === 0) return 0;
    return acc + Math.sqrt((p.x - points[i - 1].x) ** 2 + (p.y - points[i - 1].y) ** 2);
  }, 0);

  // Circle check: closed path, roughly equal dimensions
  if (closeDist < totalLength * 0.2 && Math.abs(width - height) < Math.max(width, height) * 0.3) {
    return {
      type: 'circle',
      cx: (minX + maxX) / 2,
      cy: (minY + maxY) / 2,
      r: (width + height) / 4,
    };
  }

  // Line check: short height or width
  if (height < 30 || width < 30) {
    return { type: 'line', x1: start.x, y1: start.y, x2: end.x, y2: end.y };
  }

  // Rectangle fallback
  return { type: 'rect', x: minX, y: minY, width, height };
};

export const drawSnappedShape = (ctx, shape, color, size) => {
  if (!shape) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = size;
  ctx.lineCap = 'round';
  ctx.beginPath();

  if (shape.type === 'circle') {
    ctx.arc(shape.cx, shape.cy, shape.r, 0, Math.PI * 2);
  } else if (shape.type === 'rect') {
    ctx.roundRect(shape.x, shape.y, shape.width, shape.height, 8);
  } else if (shape.type === 'line') {
    ctx.moveTo(shape.x1, shape.y1);
    ctx.lineTo(shape.x2, shape.y2);
  }

  ctx.stroke();
  ctx.restore();
};

// Export canvas as PNG data URL
export const exportCanvasAsPNG = (canvas) => canvas.toDataURL('image/png');

// Export as PDF using jsPDF
export const exportAsPDF = async (canvas, title = 'Smart Board Lecture') => {
  const { jsPDF } = await import('jspdf');
  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'px',
    format: [canvas.width, canvas.height],
  });
  pdf.text(title, 20, 30);
  pdf.addImage(imgData, 'PNG', 0, 40, canvas.width, canvas.height - 40);
  pdf.save(`${title.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`);
};

// Draw grid background on canvas
export const drawGrid = (ctx, canvas, gridSize = 30) => {
  ctx.save();
  ctx.strokeStyle = 'rgba(30,45,74,0.4)';
  ctx.lineWidth = 0.5;

  for (let x = 0; x <= canvas.width; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  for (let y = 0; y <= canvas.height; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  ctx.restore();
};
