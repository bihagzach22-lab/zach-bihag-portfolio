import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { designs } from './designs';
import { Portrait } from './portrait';

describe('About portrait motion', () => {
  it.each([designs[1], designs[2], designs[3]])(
    'animates $name even with reduced motion, but pauses offscreen or in a hidden tab',
    (design) => {
      const fill = vi.fn();
      const clear = vi.fn();
      const context = {
        clearRect: clear,
        fill,
        fillRect: fill,
        scale() {},
        quadraticCurveTo() {},
        save() {},
        restore() {},
        translate() {},
        rotate() {},
        createLinearGradient: () => ({ addColorStop() {} }),
        beginPath() {},
        moveTo() {},
        bezierCurveTo() {},
        createRadialGradient: () => ({ addColorStop() {} }),
      };
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
        context as unknown as CanvasRenderingContext2D,
      );
      vi.stubGlobal('matchMedia', () => ({ matches: true }));
      const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
      let intersect!: (visible: boolean) => void;
      const disconnect = vi.fn();
      vi.stubGlobal(
        'IntersectionObserver',
        class {
          constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
            intersect = (visible) => callback([{ isIntersecting: visible }]);
          }
          observe() {}
          disconnect = disconnect;
        },
      );
      vi.useFakeTimers();
      vi.spyOn(Math, 'random').mockReturnValue(0);
      const fixture = TestBed.createComponent(Portrait);
      try {
        fixture.componentRef.setInput('design', design);
        fixture.detectChanges();
        const photo = fixture.nativeElement.querySelector('img.portrait');
        Object.defineProperty(photo, 'complete', { value: true });
        Object.defineProperty(photo, 'naturalWidth', { value: 1254 });
        intersect(true);
        fixture.detectChanges();
        expect(fixture.nativeElement.classList.contains('moving')).toBe(true);
        expect(!!fixture.nativeElement.querySelector('.pixel')).toBe(design.id === 'ocean');
        vi.advanceTimersByTime(2900);
        expect(fill).not.toHaveBeenCalled();
        vi.advanceTimersByTime(220);
        expect(fill).toHaveBeenCalled();
        intersect(false);
        fill.mockClear();
        clear.mockClear();
        vi.advanceTimersByTime(8000);
        expect(clear).not.toHaveBeenCalled();
        intersect(true);
        vi.advanceTimersByTime(3100);
        expect(fill).toHaveBeenCalled();
        hidden.mockReturnValue(true);
        document.dispatchEvent(new Event('visibilitychange'));
        fill.mockClear();
        vi.advanceTimersByTime(8000);
        expect(fill).not.toHaveBeenCalled();
        fixture.componentRef.setInput('design', designs[0]);
        fixture.detectChanges();
        expect(disconnect).toHaveBeenCalled();
        expect(fixture.nativeElement.querySelector('canvas')).toBeNull();
        expect(fixture.nativeElement.classList.contains('moving')).toBe(false);
      } finally {
        fixture.destroy();
        vi.useRealTimers();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
      }
    },
  );
});
