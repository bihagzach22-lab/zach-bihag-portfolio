import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Waves } from './waves';

describe('Background animation', () => {
  it('moves with reduced motion enabled and pauses outside the viewport or in a hidden tab', () => {
    const canvas = document.createElement('canvas');
    const clear = vi.fn();
    const curve = vi.fn();
    const context = {
      createLinearGradient: () => ({ addColorStop() {} }),
      clearRect: clear,
      beginPath() {},
      moveTo() {},
      bezierCurveTo: curve,
      stroke() {},
    };
    vi.spyOn(canvas, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
    TestBed.configureTestingModule({
      providers: [{ provide: ElementRef, useValue: new ElementRef(canvas) }],
    });
    let intersect: (visible: boolean) => void;
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(
          callback: (
            entries: Pick<IntersectionObserverEntry, 'isIntersecting' | 'boundingClientRect'>[],
          ) => void,
        ) {
          intersect = (visible) =>
            callback([
              { isIntersecting: visible, boundingClientRect: canvas.getBoundingClientRect() },
            ]);
        }
        observe() {}
        disconnect() {}
      },
    );
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    vi.useFakeTimers();
    const waves = TestBed.runInInjectionContext(() => new Waves());
    try {
      waves.waves = 'ocean';
      waves.ngAfterViewInit();
      intersect!(true);
      const first = curve.mock.lastCall;
      vi.advanceTimersByTime(160);
      expect(curve.mock.lastCall).not.toEqual(first);

      intersect!(false);
      clear.mockClear();
      vi.advanceTimersByTime(160);
      expect(clear).not.toHaveBeenCalled();
      intersect!(true);
      expect(clear).toHaveBeenCalledTimes(1);

      hidden.mockReturnValue(true);
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(160);
      expect(clear).toHaveBeenCalledTimes(1);
      hidden.mockReturnValue(false);
      document.dispatchEvent(new Event('visibilitychange'));
      vi.advanceTimersByTime(160);
      expect(clear.mock.calls.length).toBeGreaterThan(2);
    } finally {
      waves.ngOnDestroy();
      vi.useRealTimers();
      hidden.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});
