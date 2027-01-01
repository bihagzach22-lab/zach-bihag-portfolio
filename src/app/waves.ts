import { AfterViewInit, Directive, ElementRef, inject, Input, OnDestroy } from '@angular/core';
import { designs, type Scene } from './designs';
import { drawForest, drawSunset, paintMountains } from './landscapes';

@Directive({ selector: 'canvas[waves]' })
export class Waves implements AfterViewInit, OnDestroy {
  private readonly canvas = inject<ElementRef<HTMLCanvasElement>>(ElementRef).nativeElement;
  private context?: CanvasRenderingContext2D;
  private observer?: IntersectionObserver;
  private resize?: ResizeObserver;
  private aspect = 1;
  private frame = 0;
  private lastDraw?: number;
  private phase = 0;
  private visible = false;
  private scene: Scene = designs[0].id;
  private mountains?: ReturnType<typeof paintMountains>;
  private readonly motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  private curtains?: HTMLCanvasElement[];

  @Input() set waves(scene: Scene) {
    this.scene = scene;
    if (this.context) this.restart();
  }

  ngAfterViewInit() {
    if (typeof IntersectionObserver === 'undefined') return;

    const context = this.canvas.getContext('2d');
    if (!context) return;
    this.context = context;
    const gradient = context.createLinearGradient(0, 0, this.canvas.width, 0);
    gradient.addColorStop(0, '#698cff');
    gradient.addColorStop(0.36, '#42ceff');
    gradient.addColorStop(0.7, '#6972ff');
    gradient.addColorStop(1, '#ca87ff');
    context.strokeStyle = gradient;
    context.lineWidth = 1.6;
    // Track displayed proportions without forcing a layout read on every frame.
    if (typeof ResizeObserver !== 'undefined') {
      this.resize = new ResizeObserver(([{ contentRect }]) => {
        if (contentRect.width && contentRect.height) {
          this.aspect = contentRect.width / contentRect.height;
        }
      });
      this.resize.observe(this.canvas);
    }
    this.observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      const { width, height } = entry.boundingClientRect;
      if (width && height) this.aspect = width / height;
      this.visible = entry.isIntersecting;
      this.restart();
    });
    this.observer.observe(this.canvas);
    document.addEventListener('visibilitychange', this.restart);
  }

  ngOnDestroy() {
    this.observer?.disconnect();
    this.resize?.disconnect();
    document.removeEventListener('visibilitychange', this.restart);
    cancelAnimationFrame(this.frame);
  }

  private readonly restart = () => {
    cancelAnimationFrame(this.frame);
    this.lastDraw = undefined;
    if (this.visible && !document.hidden) this.draw(performance.now());
  };

  private readonly draw = (time: number) => {
    const context = this.context;
    if (!context || !this.visible || document.hidden) return;
    this.frame = requestAnimationFrame(this.draw);
    // Limit painting to about 30 fps. Resume from the same point after a pause.
    if (this.lastDraw !== undefined) {
      const elapsed = time - this.lastDraw;
      if (elapsed < 32) return;
      this.phase += Math.min(elapsed, 100) / (this.motion?.matches ? 2500 : 1650);
    }
    this.lastDraw = time;
    const { width, height } = this.canvas;
    context.clearRect(0, 0, width, height);
    const phase = this.phase;
    context.globalAlpha = 1;
    switch (this.scene) {
      case 'aurora':
        return this.drawAurora(context, width, height, phase);
      case 'sunset':
        return drawSunset(context, width, height, phase, this.aspect);
      case 'forest':
        this.mountains ??= paintMountains(width, height);
        return drawForest(context, this.mountains, phase, this.aspect);
    }

    // Each ribbon fans out at the edges and folds back through a narrow waist.
    for (const edge of [0, 1]) {
      const direction = edge === 0 ? 1 : -1;
      const tide = phase + edge * 2.4;
      const waist = 0.075 * Math.sin(tide);
      const y = (offset: number) => height * (edge + direction * offset);
      for (let line = 0; line < 40; line++) {
        const fraction = line / 39;
        const sway = Math.sin(tide + fraction * 2) * 0.085;
        const bend = Math.cos(tide * 1.3 + fraction * 3) * 0.105;
        const shimmer = 0.64 + 0.17 * Math.sin(phase * 2.4 - fraction * 9 + edge);
        context.globalAlpha = 0.1 + shimmer * Math.sin(Math.PI * fraction);
        context.beginPath();
        context.moveTo(0, y(0.28 - fraction * 0.4 + bend * 0.35));
        context.bezierCurveTo(
          width * (0.32 + waist),
          y(-0.14 + fraction * 0.47 + sway),
          width * (0.65 + waist),
          y(0.17 - fraction * 0.33 + bend),
          width,
          y(0.28 + fraction * 0.22 + sway),
        );
        context.stroke();
      }
    }
  };

  // Paint the light falloff once. Each frame bends the cached fabric into ribbons.
  private curtain(color: string) {
    const strip = document.createElement('canvas');
    strip.width = 512;
    strip.height = 256;
    const ctx = strip.getContext('2d')!;
    const glow = ctx.createLinearGradient(0, 0, 0, strip.height);
    glow.addColorStop(0, color + '00');
    glow.addColorStop(0.38, color + '26');
    glow.addColorStop(0.68, color + 'b8');
    glow.addColorStop(0.72, color + 'f5');
    glow.addColorStop(0.77, color + '40');
    glow.addColorStop(1, color + '00');
    ctx.fillStyle = glow;
    for (let i = 0; i < strip.width; i++) {
      ctx.globalAlpha = 0.67 + 0.18 * Math.sin(i * 0.42) + 0.14 * Math.sin(i * 1.71);
      ctx.fillRect(i, 0, 1, strip.height);
    }
    return strip;
  }

  private drawAurora(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
    this.curtains ??= [this.curtain('#836bff'), this.curtain('#44ffce')];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#d9faff';
    for (let i = 1; i <= 90; i++) {
      const x = ((i * 0.618 + 0.009 * Math.sin(t + i)) % 1) * w;
      const y = ((i * i * 0.4691 + 0.008 * Math.cos(t + i)) % 1) * h;
      ctx.globalAlpha = 0.52 + 0.4 * Math.sin(t * (2 + (i % 4)) + i);
      ctx.beginPath();
      const radius = 0.8 + (i % 5) * 0.35;
      ctx.ellipse(x, y, (radius * w) / (h * this.aspect), radius, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const wide = w > h;
    const slices = wide ? 360 : 250;
    for (const [index, strip] of this.curtains.entries()) {
      const phase = (index ? 1.12 : -0.85) * t + index * 2;
      const length = h * (wide ? 0.94 : 0.36);
      for (let i = 0; i < slices; i++) {
        const u = i / slices;
        const bend = Math.sin(u * 5 + phase) * 0.19 + Math.sin(u * 12 - phase * 1.4) * 0.09;
        const base = wide ? 0.68 - index * 0.2 : 0.9 - index * 0.74;
        const x = Math.floor(u * w);
        const y = base * h + (bend - 0.72) * length;
        ctx.globalAlpha = 0.68 + 0.27 * Math.cos(u * 16 + phase * 2);
        ctx.drawImage(
          strip,
          u * 510,
          0,
          2,
          256,
          x,
          y,
          Math.floor(((i + 1) * w) / slices) - x,
          length,
        );
      }
    }
    ctx.restore();
  }
}
