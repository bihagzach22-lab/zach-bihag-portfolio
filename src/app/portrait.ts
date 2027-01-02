import { Component, ElementRef, effect, input, signal, viewChild } from '@angular/core';
import { designs } from './designs';
import { paintExpression } from './expression';

@Component({
  selector: 'app-portrait',
  styleUrl: './portrait.scss',
  host: { '[class.moving]': 'moving()' },
  template: `
    <div
      class="pose"
      [class.avatar]="design().id !== 'forest'"
      [class.pixel]="design().id === 'ocean'"
    >
      @if (design().id !== 'forest') {
        <img class="jacket" [src]="design().portrait" alt="" loading="lazy" />
      }
      <div class="head">
        <img
          #photo
          class="portrait"
          [src]="design().portrait"
          alt="Zach Leander Bihag"
          loading="lazy"
        />
        @if (design().id !== 'forest') {
          <canvas #face width="418" height="418" aria-hidden="true"></canvas>
        }
      </div>
    </div>
  `,
})
export class Portrait {
  readonly design = input.required<(typeof designs)[number]>();
  protected readonly moving = signal(false);
  private readonly photo = viewChild.required<ElementRef<HTMLImageElement>>('photo');
  private readonly face = viewChild<ElementRef<HTMLCanvasElement>>('face');

  constructor() {
    effect((cleanup) => {
      const scene = this.design().id;
      if (scene === 'forest' || typeof IntersectionObserver === 'undefined') return;

      const photo = this.photo().nativeElement;
      const canvas = this.face()?.nativeElement;
      const context = canvas?.getContext('2d');
      if (!context || !canvas) return;
      let visible = false;
      let timer = 0;
      let frame = 0;
      let count = 0;

      // The browser handles the slow movements. Only paint during an expression.
      const schedule = () => {
        timer = window.setTimeout(blink, 3000 + Math.random() * 4000);
      };
      const blink = () => {
        const start = performance.now();
        const react = ++count % 2 === 1 && scene !== 'aurora';
        const animate = (time: number) => {
          const elapsed = Math.max(0, time - start);
          const eyelid = Math.max(0, Math.min(1, elapsed / 85, (255 - elapsed) / 130));
          const expression = react
            ? Math.max(0, Math.min(1, (elapsed - 85) / 220, (1550 - elapsed) / 460))
            : 0;
          context.clearRect(0, 0, canvas.width, canvas.height);
          if (elapsed >= (react ? 1550 : 255)) {
            schedule();
            return;
          }
          paintExpression(context, scene, eyelid, expression);
          frame = requestAnimationFrame(animate);
        };
        frame = requestAnimationFrame(animate);
      };

      const stop = () => {
        window.clearTimeout(timer);
        cancelAnimationFrame(frame);
        context.clearRect(0, 0, canvas.width, canvas.height);
        this.moving.set(false);
      };
      const update = () => {
        stop();
        if (visible && !document.hidden && photo.complete && photo.naturalWidth) {
          this.moving.set(true);
          schedule();
        }
      };
      const observer = new IntersectionObserver((entries) => {
        visible = entries[entries.length - 1].isIntersecting;
        update();
      });
      observer.observe(photo);
      photo.addEventListener('load', update);
      document.addEventListener('visibilitychange', update);
      cleanup(() => {
        observer.disconnect();
        photo.removeEventListener('load', update);
        document.removeEventListener('visibilitychange', update);
        stop();
      });
    });
  }
}
