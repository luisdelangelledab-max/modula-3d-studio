/**
 * Immersive Architectural Block Seam Transitions
 * Inspired by Codrops SeamTransitions (shavings.js & contour.js):
 * - Seam 1: Wood-Shavings Peel Horizon (Hero dark graphite -> Manifesto warm marfil)
 * - Seam 4: Topographic Saw-Kerf Contours (Oferta warm marfil -> Cadena dark graphite)
 */

export function initShavingsSeam(canvas, { reduceMotion }) {
  if (!canvas || reduceMotion) return null;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let strips = [];
  let currentProgress = 0;

  function build() {
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || 120;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    strips = [];
    const count = Math.max(12, Math.min(28, Math.floor(width / 56)));
    for (let i = 0; i < count; i++) {
      const u = i / count;
      strips.push({
        x: u * width + (Math.sin(i * 19.3) * 0.5 + 0.5) * 32,
        len: 46 + ((i * 37) % 58),
        thick: 4.5 + ((i * 13) % 4),
        delay: (i % 7) * 0.07 + u * 0.25,
        curlR: 13 + ((i * 11) % 10),
        drift: Math.sin(i * 4.7) * 26,
        tone: i % 3 === 0 ? "#e3c9a6" : i % 3 === 1 ? "#c8a87c" : "#a98258",
        shade: i % 2 === 0 ? "#6b4a35" : "#49372a",
      });
    }
    draw(currentProgress);
  }

  function draw(progress) {
    currentProgress = Math.max(0, Math.min(1, progress));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const midY = height * 0.5;
    // Planed edge reveal mask (clean architectural horizon between dark hero & warm marfil)
    ctx.fillStyle = "#f4efe8";
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, midY);
    for (let x = 0; x <= width; x += 24) {
      const wave = Math.sin((x / width) * Math.PI * 3 + currentProgress * 4.2) * (1 - currentProgress) * 5;
      ctx.lineTo(x, midY + wave);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Fine chamfered wood curls peeling cleanly along the horizon
    for (const s of strips) {
      const local = Math.max(0, Math.min(1, (currentProgress * 1.45 - s.delay) / 0.55));
      if (local <= 0.01) continue;

      const peel = Math.min(1, local * 1.35);
      const drop = Math.max(0, (local - 0.55) / 0.45);
      const dropY = drop * drop * (height * 0.42);
      const driftX = drop * s.drift;

      ctx.save();
      ctx.translate(s.x + driftX, midY + dropY);
      ctx.rotate(drop * (s.drift > 0 ? 0.8 : -0.8));

      const steps = Math.max(4, Math.floor((s.len * peel) / 4));
      let px = 0;
      let py = 0;
      let angle = Math.PI;

      for (let k = 0; k < steps; k++) {
        const frac = k / steps;
        const radius = s.curlR * Math.max(0.36, 1 - frac * 0.62);
        const nx = px + Math.cos(angle) * 4;
        const ny = py + Math.sin(angle) * 4 * 0.58;
        const light = 0.5 + 0.5 * Math.cos(angle - Math.PI * 0.85);

        ctx.strokeStyle = light > 0.42 ? s.tone : s.shade;
        ctx.lineWidth = s.thick * (0.5 + 0.5 * Math.abs(Math.cos(angle)));
        ctx.lineCap = "butt";
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        angle -= 4 / radius;
        px = nx;
        py = ny;
      }
      ctx.restore();
    }
  }

  build();
  window.addEventListener("resize", build);
  return { update: draw };
}

export function initContourSeam(canvas, { reduceMotion }) {
  if (!canvas || reduceMotion) return null;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let currentProgress = 0;

  function build() {
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || 112;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    draw(currentProgress);
  }

  function draw(progress) {
    currentProgress = Math.max(0, Math.min(1, progress));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Rising dark graphite topographic waterline
    const horizon = height * (0.86 - currentProgress * 0.56);
    ctx.fillStyle = "#2b2d30";
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 18) {
      const nx = x / width;
      const ridge =
        Math.sin(nx * Math.PI * 4 + currentProgress * 3.5) * 14 +
        Math.cos(nx * Math.PI * 9 - currentProgress * 2.2) * 5;
      ctx.lineTo(x, horizon + ridge);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Precision architectural survey & saw-kerf contour lines
    const lines = 7;
    for (let l = 0; l < lines; l++) {
      const offset = (l - 2.5) * 13;
      const isIndex = l === 2;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 16) {
        const nx = x / width;
        const ridge =
          Math.sin(nx * Math.PI * 4 + currentProgress * 3.5 + l * 0.22) * (14 - l * 0.8) +
          Math.cos(nx * Math.PI * 9 - currentProgress * 2.2 + l * 0.35) * 4.5;
        const y = horizon + offset + ridge;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = isIndex ? "rgba(227, 201, 166, 0.78)" : "rgba(200, 168, 124, 0.34)";
      ctx.lineWidth = isIndex ? 1.5 : 0.9;
      ctx.stroke();
    }
  }

  build();
  window.addEventListener("resize", build);
  return { update: draw };
}
