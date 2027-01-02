import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Zach Leander');
  });

  it('starts in Enchanted Forest and returns to it after Ocean', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const sky = page.querySelector<HTMLButtonElement>('.backdrop')!;
    const footer = page.querySelector<HTMLButtonElement>('.footer-sky')!;
    const portrait = page.querySelector<HTMLImageElement>('.portrait')!;
    const root = document.documentElement;
    expect(page.querySelector('.theme-toggle')).toBeNull();
    expect(portrait.getAttribute('src')).toBe('zach-forest.png');
    expect(sky.querySelector('.scene-hint')).not.toBeNull();
    try {
      for (const [id, name, file] of [
        ['aurora', 'Aurora', 'avatar-aurora.webp'],
        ['sunset', 'Sunset', 'avatar-sunset.webp'],
        ['ocean', 'Ocean', 'avatar-ocean.webp'],
        ['forest', 'Enchanted Forest', 'zach-forest.png'],
      ]) {
        expect(sky.getAttribute('aria-label')).toBe('Turn the page to ' + name);
        expect(footer.getAttribute('aria-label')).toBe(sky.getAttribute('aria-label'));
        (id === 'sunset' ? footer : sky).click();
        expect(sky.querySelector('.scene-hint')).toBeNull();
        expect(root.dataset['theme']).toBe(id);
        expect(portrait.getAttribute('src')).toBe(file);
        expect(!!page.querySelector('app-portrait canvas')).toBe(id !== 'forest');
      }
    } finally {
      delete root.dataset['theme'];
    }
  });

  it('starts the countdown after the reveal and removes only the hint after the fade', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const hint = page.querySelector('.scene-hint')!;
    const end = (element: Element, animationName: string) => {
      element.dispatchEvent(
        Object.assign(new Event('animationend', { bubbles: true }), { animationName }),
      );
      fixture.detectChanges();
    };
    expect(hint.classList.contains('countdown')).toBe(false);
    end(hint, 'hint-reveal');
    expect(hint.classList.contains('countdown')).toBe(true);
    end(hint.querySelector('svg')!, 'hint-tilt');
    expect(hint.isConnected).toBe(true);
    end(hint, 'hint-dismiss');
    expect(page.querySelector('.scene-hint')).toBeNull();
    expect(page.querySelector('.backdrop')?.getAttribute('aria-label')).toBe(
      'Turn the page to Aurora',
    );
  });

  it('dismisses the hero hint when the first scene change happens in the footer', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const hint = page.querySelector('.backdrop .scene-hint');
    expect(hint?.getAttribute('aria-hidden')).toBe('true');
    expect(hint?.textContent).toContain('Click to change scenery');
    expect(hint?.textContent).toContain('Tap to change scenery');
    try {
      page.querySelector<HTMLButtonElement>('.footer-sky')!.click();
      expect(page.querySelector('.scene-hint')).toBeNull();
      expect(page.querySelector('.backdrop')?.getAttribute('aria-label')).toBe(
        'Turn the page to Sunset',
      );
    } finally {
      delete document.documentElement.dataset['theme'];
    }
  });

  it('uses a single forward turn for each design and ignores clicks during it', async () => {
    const root = document.documentElement;
    const start = vi.fn((apply: () => void) => {
      apply();
      return { finished: Promise.resolve() };
    });
    Object.defineProperty(document, 'startViewTransition', { configurable: true, value: start });
    try {
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();
      const sky = fixture.nativeElement.querySelector('.backdrop') as HTMLButtonElement;
      for (const id of ['aurora', 'sunset', 'ocean', 'forest']) {
        sky.click();
        sky.click();
        expect(root.hasAttribute('data-turn')).toBe(true);
        expect(root.dataset['theme']).toBe(id);
        await Promise.resolve();
        expect(root.hasAttribute('data-turn')).toBe(false);
      }
      expect(start).toHaveBeenCalledTimes(4);
    } finally {
      Reflect.deleteProperty(document, 'startViewTransition');
      delete root.dataset['theme'];
    }
  });

  it('glides in both directions and updates the arrow, progress ring and URL', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('.scroll-control') as HTMLButtonElement;
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const height = vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(2400);
    const position = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(0);
    const bottom = 2400 - window.innerHeight;
    const originalUrl = location.href;
    vi.useFakeTimers();
    try {
      history.replaceState(null, '', '#work');
      button.click();
      vi.advanceTimersByTime(240);
      expect(location.hash).toBe('#work');
      const halfway = scroll.mock.lastCall?.[0] as ScrollToOptions;
      expect(halfway.top).toBeGreaterThan(0);
      expect(halfway.top).toBeLessThan(bottom);
      vi.advanceTimersByTime(1000);
      expect(scroll).toHaveBeenLastCalledWith({ top: bottom, behavior: 'instant' });
      expect(location.hash).toBe('#contact');
      const ring = button.querySelector('.progress')!;
      position.mockReturnValue((2400 - window.innerHeight) / 2);
      window.dispatchEvent(new Event('scroll'));
      fixture.detectChanges();
      expect(ring.getAttribute('stroke-dashoffset')).toBe('50');
      position.mockReturnValue(2400 - window.innerHeight);
      window.dispatchEvent(new Event('scroll'));
      fixture.detectChanges();
      expect(button.getAttribute('aria-label')).toBe('Scroll to top');
      expect(button.classList.contains('up')).toBe(true);
      expect(ring.getAttribute('stroke-dashoffset')).toBe('0');
      button.click();
      vi.advanceTimersByTime(240);
      const returning = scroll.mock.lastCall?.[0] as ScrollToOptions;
      expect(returning.top).toBeGreaterThan(0);
      expect(returning.top).toBeLessThan(bottom);
      vi.advanceTimersByTime(1000);
      expect(scroll).toHaveBeenLastCalledWith({ top: 0, behavior: 'instant' });
      expect(location.hash).toBe('#home');
      position.mockReturnValue(0);
      window.dispatchEvent(new Event('scroll'));
      fixture.detectChanges();
      expect(button.getAttribute('aria-label')).toBe('Scroll to bottom');
      expect(button.classList.contains('up')).toBe(false);
      expect(ring.getAttribute('stroke-dashoffset')).toBe('100');
    } finally {
      history.replaceState(null, '', originalUrl);
      vi.useRealTimers();
      position.mockRestore();
      height.mockRestore();
      scroll.mockRestore();
    }
  });

  it('tracks the new bottom after a viewport resize and lets touch interrupt the return', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('.scroll-control') as HTMLButtonElement;
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const height = vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(3000);
    const originalUrl = location.href;
    const position = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(0);
    vi.useFakeTimers();
    try {
      vi.stubGlobal('innerHeight', 844);
      button.click();
      vi.advanceTimersByTime(200);
      vi.stubGlobal('innerHeight', 780);
      window.dispatchEvent(new Event('resize'));
      vi.advanceTimersByTime(1000);
      expect(scroll).toHaveBeenLastCalledWith({ top: 2220, behavior: 'instant' });

      position.mockReturnValue(2220);
      window.dispatchEvent(new Event('scroll'));
      fixture.detectChanges();
      button.click();
      vi.advanceTimersByTime(200);
      window.dispatchEvent(new Event('touchstart'));
      scroll.mockClear();
      vi.advanceTimersByTime(1000);
      expect(scroll).not.toHaveBeenCalled();
      expect(location.hash).toBe('#contact');
    } finally {
      history.replaceState(null, '', originalUrl);
      vi.useRealTimers();
      vi.unstubAllGlobals();
      position.mockRestore();
      height.mockRestore();
      scroll.mockRestore();
    }
  });

  it('keeps both project cards linked to their live sites', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const projectLinks = () =>
      Array.from(page.querySelectorAll<HTMLAnchorElement>('.projects a'), (link) => ({
        name: link.querySelector('h3')?.textContent,
        url: link.href,
        target: link.target,
      }));
    const expected = [
      { name: 'Mercy’s Boarding House', url: 'https://mb-house.vercel.app/', target: '_blank' },
      { name: 'NoteFlow', url: 'https://note-flow-tau-one.vercel.app/', target: '_blank' },
    ];
    expect(projectLinks()).toEqual(expected);
  });
});
