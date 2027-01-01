type Paint = CanvasRenderingContext2D;

export function drawSunset(ctx: Paint, w: number, h: number, time: number, aspect: number) {
  ctx.save();
  const wide = w > h;
  // On phones the workspace photo leaves just the lower strip of the sky exposed.
  const lowerSky = !wide && window.innerWidth <= 760;
  const horizon = wide ? 0.225 : lowerSky ? 0.875 : 0.12;
  const radius = wide
    ? Math.min(0.105, aspect * 0.066)
    : lowerSky
      ? 0.05
      : Math.min(0.056, aspect * 0.08);
  const light = 0.5 + 0.5 * Math.sin(time * 1.6);
  ctx.save();
  ctx.translate(w * 0.18, h * horizon);
  // Compensate for CSS scaling so the disk stays circular at any viewport width.
  ctx.scale((w * radius) / aspect, h * radius);
  const glow = ctx.createRadialGradient(0, 0, 0.9, 0, 0, 4.6 + light);
  glow.addColorStop(0, '#ffbd51b0');
  glow.addColorStop(0.38, '#ff8b3660');
  glow.addColorStop(1, '#ff813000');
  ctx.fillStyle = glow;
  ctx.fillRect(-6, -6, 12, 12);
  const sun = ctx.createLinearGradient(0, -1, 0, 1);
  sun.addColorStop(0, '#fffad8');
  sun.addColorStop(1, '#ffad45');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();

  // Thin banks of sunlit cloud drift across the sky and wrap outside the frame.
  for (let i = 0; i < 7; i++) {
    const x = ((i * 0.619 + time * (0.019 + (i % 3) * 0.006)) % 1.6) - 0.3;
    const y = horizon + radius * ((i % 4) * 0.59 - 1.55 + 0.14 * Math.sin(time + i));
    ctx.save();
    ctx.translate(w * x, h * y);
    ctx.scale(w * (0.14 + (i % 3) * 0.055), h * radius * 0.23);
    const cloud = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    cloud.addColorStop(0, '#ffdfad80');
    cloud.addColorStop(1, '#ffb68a00');
    ctx.fillStyle = cloud;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  // Overlapping banks of color drift at different speeds above and below the photo.
  const colors = ['#ff9f52', '#fc673a', '#a43939', '#ff8047', '#cf4338', '#752537'];
  const bands = wide
    ? [0.42, 0.5, 0.6, 0.72, 0.85, 0.96]
    : lowerSky
      ? [0.904, 0.92, 0.94, 0.953, 0.972, 0.986]
      : [0.175, 0.2, 0.23, 0.81, 0.87, 0.94];
  bands.forEach((base, i) => {
    const t = time * (0.55 + i * 0.1) + i * 1.6;
    const depth = wide ? 0.12 : lowerSky ? 0.018 : 0.035;
    const level = (u: number) =>
      h * (base + depth * (Math.sin(5 * u + t) + 0.42 * Math.sin(9 * u - t * 0.8)));
    const gradient = ctx.createLinearGradient(0, h * (base - depth), 0, h * (base + depth * 3));
    gradient.addColorStop(0, colors[i]);
    gradient.addColorStop(1, i === 0 ? '#84213d' : '#84213d44');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(0, level(0));
    for (let step = 1; step <= 100; step++) {
      ctx.lineTo((w * step) / 100, level(step / 100));
    }
    ctx.strokeStyle = '#ffd39380';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fill();
  });
  ctx.restore();
}

// Each tier leans further with height while the base stays rooted.
function pine(ctx: Paint, x: number, y: number, size: number, wind: number) {
  for (let tier = 0; tier < 4; tier++) {
    const half = size * (0.06 + tier * 0.035);
    const height = 1 - tier * 0.19;
    const foot = x + wind * (height - 0.45) ** 2;
    const tip = y - size * height;
    ctx.moveTo(x + wind * height ** 2, tip);
    ctx.lineTo(foot - half, tip + size * 0.45);
    ctx.lineTo(foot + half, tip + size * 0.45);
  }
}

// Cache the ridges and distant trees, leaving only the tall pines to animate.
export function paintMountains(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  let seed = 217;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const wide = w > h;
  const levels = wide ? [0.33, 0.46, 0.67, 0.85] : [0.135, 0.2, 0.84, 0.94];
  const colors = ['#437565', '#245445', '#12382f', '#071d1a'];
  const pines: { x: number; y: number; size: number; color: string }[] = [];
  const sky = ctx.createRadialGradient(
    w * 0.19,
    h * levels[0],
    0,
    w * 0.19,
    h * levels[0],
    w * 0.5,
  );
  sky.addColorStop(0, '#ffedb6');
  sky.addColorStop(0.32, '#78c3a0');
  sky.addColorStop(1, '#204c4800');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  levels.forEach((level, layer) => {
    const ridge = (u: number) =>
      h *
      (level +
        (wide ? 0.1 : 0.042) *
          (Math.sin(u * 7 + layer * 3) + 0.43 * Math.sin(17 * u + layer) + 0.1 * Math.sin(48 * u)));
    const color = ctx.createLinearGradient(0, h * level, 0, h * (level + 0.28));
    color.addColorStop(0, colors[layer]);
    color.addColorStop(1, layer < 2 ? '#91c9ac' : '#081b17');
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 2) ctx.lineTo(x, ridge(x / w) - random() * 5);
    ctx.lineTo(w, h);
    ctx.fill();
    for (let x = 0; x < w; x += 3 + random() * 9) {
      const y = ridge(x / w) + 6;
      const size = (10 + random() ** 3 * (16 + layer * 23)) * (wide ? 0.9 : 1);
      if ((layer === 3 || (!wide && layer === 1)) && size > 32) {
        pines.push({ x, y, size, color: colors[layer] });
        continue;
      }
      ctx.beginPath();
      pine(ctx, x, y, size, 0);
      ctx.fill();
    }
  });
  // Reuse the soft glow instead of blurring dozens of particles every frame.
  const firefly = document.createElement('canvas');
  firefly.width = firefly.height = 48;
  const sprite = firefly.getContext('2d')!;
  const halo = sprite.createRadialGradient(24, 24, 0, 24, 24, 24);
  halo.addColorStop(0, '#ffffcf');
  halo.addColorStop(0.14, '#fbff9a');
  halo.addColorStop(0.2, '#cbff5170');
  halo.addColorStop(1, '#cbff5100');
  sprite.fillStyle = halo;
  sprite.fillRect(0, 0, 48, 48);
  return { canvas, pines, firefly };
}

export function drawForest(
  ctx: Paint,
  mountains: ReturnType<typeof paintMountains>,
  time: number,
  aspect: number,
) {
  const { width: w, height: h } = mountains.canvas;
  ctx.save();
  ctx.drawImage(mountains.canvas, 0, 0);
  for (const { x, y, size, color } of mountains.pines) {
    const wind = 0.084 * Math.sin(time * 1.65 - x * 0.009) + 0.027 * Math.sin(time * 3 + x * 0.02);
    ctx.beginPath();
    pine(ctx, x, y, size, wind * size);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.scale(w, h);
  for (const level of [0.18, 0.51, 0.89]) {
    const x = 0.5 + 0.41 * Math.sin(time * 0.75 + level * 6);
    ctx.save();
    ctx.translate(x, level + 0.02 * Math.cos(time + level * 9));
    ctx.scale(0.7, 0.074);
    const mist = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    mist.addColorStop(0, '#d2ffe868');
    mist.addColorStop(1, '#c2ffe000');
    ctx.fillStyle = mist;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  ctx.restore();
  ctx.save();
  for (let i = 1; i <= 56; i++) {
    const x =
      w * (((i * 0.618) % 1) + 0.04 * Math.cos(time + i) + 0.012 * Math.sin(time * 2.1 + i));
    const y = h * (((i * 0.413) % 1) + 0.032 * Math.sin(time * 1.4 + i));
    ctx.globalAlpha = 0.58 + 0.42 * Math.sin(time * 2 + i * 4);
    const ry = 13 + (i % 3) * 5;
    const rx = (ry * w) / (h * aspect);
    ctx.drawImage(mountains.firefly, x - rx, y - ry, rx * 2, ry * 2);
  }
  ctx.restore();
}
