import type { Scene } from './designs';

type Variant = Exclude<Scene, 'forest'>;
type Eye = [left: number, top: number, right: number, end: number, light: string, shadow: string];

// Outer and inner corners in the 1254px artwork. Each lid follows the
// actual slope of its eye, with separate light and shadow on each side.
const eyes: Record<Exclude<Variant, 'ocean'>, Eye[]> = {
  aurora: [
    [477, 466, 570, 459, '#ffbc8c', '#d47a53'],
    [660, 449, 748, 427, '#f8a972', '#b96140'],
  ],
  sunset: [
    [480, 461, 570, 456, '#f09a75', '#ae543c'],
    [658, 446, 747, 427, '#d57c59', '#803c2a'],
  ],
};

// Pixel columns follow the two different eye contours. Leave the bottom of
// the original eyes visible for one frame on either side of the closed blink.
function pixelExpression(ctx: CanvasRenderingContext2D, blink: number, smile: number) {
  const ink = '#120c21';
  if (blink >= 0.25) {
    const closed = blink >= 0.7;
    const lid = (x: number, y: number, upper: number[], lower: number[]) => {
      upper.forEach((top, i) => {
        const lash = closed ? lower[i] : Math.floor((top + lower[i]) / 2);
        const left = x + i * 9;
        ctx.fillStyle = '#de865c';
        ctx.fillRect(left, y + top * 9, 9, 9);
        ctx.fillStyle = '#ffb37b';
        ctx.fillRect(left, y + (top + 1) * 9, 9, Math.max(0, lash - top - 1) * 9);
        ctx.fillStyle = ink;
        ctx.fillRect(left, y + lash * 9, 9, 9);
      });
    };
    lid(
      516,
      474,
      [3, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 3, 3, 3],
    );
    lid(732, 450, [3, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1], [3, 4, 4, 4, 4, 4, 4, 3, 3, 3, 2]);
  }
  if (smile > 0.25) {
    ctx.fillStyle = ink;
    ctx.fillRect(615, 665, 10, 12);
    ctx.fillRect(786, 642, 9, 12);
    if (smile > 0.7) {
      ctx.fillRect(606, 659, 9, 9);
      ctx.fillRect(795, 636, 9, 9);
    }
  }
}

export function paintExpression(
  ctx: CanvasRenderingContext2D,
  scene: Variant,
  blink: number,
  reaction: number,
) {
  ctx.save();
  ctx.translate(-418, -313.5);
  if (scene === 'ocean') {
    ctx.translate(1, 0.5); // Align the blocks with whole pixels on the face canvas.
    pixelExpression(ctx, blink, reaction);
    ctx.restore();
    return;
  }
  for (const [x, y, endX, endY, light, dark] of eyes[scene]) {
    ctx.save();
    const width = Math.hypot(endX - x, endY - y);
    const middle = width / 2;
    const slope = Math.atan2(endY - y, endX - x);
    ctx.translate(x, y);
    ctx.rotate(slope);
    const arch = scene === 'aurora' ? 32 : 29;

    if (blink > 0) {
      // The upper lid closes down onto the lower lid, then opens more slowly.
      const edge = -arch + (arch + 12) * blink;
      const lid = ctx.createRadialGradient(middle - 5, 1, 2, middle, -3, middle);
      lid.addColorStop(0, light);
      lid.addColorStop(0.94, dark);
      lid.addColorStop(1, dark + '00');
      ctx.beginPath();
      ctx.moveTo(-1, 0);
      ctx.bezierCurveTo(15, -arch - 8, width - 15, -arch - 8, width + 1, 0);
      ctx.bezierCurveTo(width - 17, edge, 17, edge, -1, 0);
      ctx.fillStyle = lid;
      ctx.fill();
      // Feather the upper fold into the existing shading below the brow.
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      const fold = ctx.createLinearGradient(0, -30, 0, -19);
      fold.addColorStop(0, '#000');
      fold.addColorStop(1, 'transparent');
      ctx.fillStyle = fold;
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      const lash = scene === 'aurora' ? 4 : 2.2;
      ctx.moveTo(-4, -1);
      ctx.bezierCurveTo(17, edge - lash, width - 17, edge - lash, width + 4, -1);
      ctx.bezierCurveTo(width - 17, edge + lash, 17, edge + lash, -4, -1);
      ctx.fillStyle = scene === 'aurora' ? '#26121c' : '#49231ee6';
      ctx.fill();
    }
    ctx.restore();
  }

  if (scene === 'sunset' && reaction > 0) {
    // A slight smile deepens the two creases at the corners of the mouth.
    ctx.globalAlpha = reaction;
    for (const [x, y, direction] of [
      [574, 625, -1],
      [698, 607, 1],
    ]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(direction, 1);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(10, 1, 19, -11 * reaction);
      ctx.quadraticCurveTo(11, 5, 0, 0);
      ctx.fillStyle = '#66281d';
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}
