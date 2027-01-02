import {
  afterNextRender,
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  isDevMode,
  signal,
  viewChild,
} from '@angular/core';
import { designs } from './designs';
import { Portrait } from './portrait';
import { Waves } from './waves';

@Component({
  selector: 'app-root',
  imports: [Waves, Portrait],
  host: {
    '(window:scroll)': 'updateDirection()',
    '(window:resize)': 'updateDirection()',
    '(window:wheel)': 'cancelScroll()',
    '(window:touchstart)': 'cancelScroll()',
    '(window:keydown)': 'cancelScroll()',
    '(window:popstate)': 'cancelScroll()',
    '(click)': 'navigate($event)',
  },
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  private readonly changes = inject(ChangeDetectorRef);
  // The optional local shortcut selects a scene. Motion is the same for every entry point.
  private readonly previewScene = isDevMode()
    ? new URLSearchParams(location.search).get('playPortrait')
    : null;
  private readonly page = signal(
    Math.max(
      0,
      designs.findIndex((scene) => scene.id === this.previewScene),
    ),
  );
  protected readonly design = computed(() => designs[this.page()]);
  private readonly nextPage = computed(() => (this.page() + 1) % designs.length);
  protected readonly designAction = computed(
    () => 'Turn the page to ' + designs[this.nextPage()].name,
  );
  private readonly hintElement = viewChild<ElementRef<HTMLElement>>('sceneHint');
  protected readonly hintState = signal<'intro' | 'countdown' | 'hidden'>('intro');
  protected readonly hintInView = signal(false);
  private turning = false;
  protected readonly nameLines = ['Zach Leander', 'Bihag.'];
  protected readonly introLetters = this.nameLines.join('').length;
  protected readonly progress = signal(0);
  protected readonly atBottom = computed(() => this.progress() === 1);
  protected readonly scrolled = signal(false);
  private scrollFrame?: number;
  protected readonly socialLinks = [
    {
      name: 'LinkedIn',
      icon: 'linkedin',
      url: 'https://www.linkedin.com/in/zach-bihag-2a0166366/',
    },
    { name: 'GitHub', icon: 'github', url: 'https://github.com/bihagzach22-lab' },
  ];
  protected readonly skills = [
    { name: 'Angular', icon: 'angular' },
    { name: 'TypeScript', icon: 'typescript' },
    { name: 'ASP.NET', icon: 'dotnetcore' },
    { name: 'C#', icon: 'csharp' },
    { name: 'SQL Server', icon: 'microsoftsqlserver' },
    { name: 'Git', icon: 'git' },
  ];

  constructor() {
    inject(DestroyRef).onDestroy(() => this.cancelScroll());
    const preview = this.page() > 0;
    if (preview) document.documentElement.dataset['theme'] = this.design().id;
    afterNextRender(() => {
      if (preview) document.getElementById('about')?.scrollIntoView();
      this.updateDirection();
    });

    // Count only time the visitor can read the hint, including on short screens.
    effect((onCleanup) => {
      const hint = this.hintElement()?.nativeElement;
      if (!hint) return;
      let visible = true;
      const update = () => this.hintInView.set(visible && !document.hidden);
      let observer: IntersectionObserver | undefined;
      if (typeof IntersectionObserver !== 'undefined') {
        visible = false;
        const threshold = 0.9;
        observer = new IntersectionObserver(
          (entries) => {
            visible = entries[entries.length - 1].intersectionRatio >= threshold;
            update();
          },
          { threshold },
        );
        observer.observe(hint);
      }
      document.addEventListener('visibilitychange', update);
      update();
      onCleanup(() => {
        observer?.disconnect();
        document.removeEventListener('visibilitychange', update);
      });
    });
  }

  protected onHintAnimationEnd(event: AnimationEvent) {
    if (event.target !== event.currentTarget) return;
    if (event.animationName === 'hint-reveal') this.hintState.set('countdown');
    if (event.animationName === 'hint-dismiss') this.hintState.set('hidden');
  }

  protected async turnPage() {
    if (this.turning) return;
    this.cancelScroll();
    const root = document.documentElement;
    const next = this.nextPage();
    const apply = () => {
      root.dataset['theme'] = designs[next].id;
      this.page.set(next);
      this.hintState.set('hidden');
      this.changes.detectChanges();
    };

    if (!document.startViewTransition) {
      apply();
      return;
    }

    this.turning = true;
    root.setAttribute('data-turn', '');
    try {
      await document.startViewTransition(apply).finished;
    } finally {
      root.removeAttribute('data-turn');
      this.turning = false;
    }
  }

  protected updateDirection() {
    this.scrolled.set(window.scrollY > 24);
    const distance = document.documentElement.scrollHeight - window.innerHeight;
    if (distance <= 0) return;
    this.progress.set(distance - window.scrollY <= 2 ? 1 : Math.max(0, window.scrollY / distance));
  }

  protected navigate(event: MouseEvent) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey ||
      !(event.target instanceof Element)
    ) {
      return;
    }
    const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link) return;
    const section = document.getElementById(link.hash.slice(1));
    if (!section) return;

    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    this.glideTo(section);
  }

  protected scrollPage() {
    this.glideTo(this.atBottom() ? 'top' : 'bottom');
  }

  protected cancelScroll() {
    if (this.scrollFrame === undefined) return;
    cancelAnimationFrame(this.scrollFrame);
    this.scrollFrame = undefined;
  }

  private glideTo(target: HTMLElement | 'top' | 'bottom') {
    this.cancelScroll();
    const start = window.scrollY;
    const section = typeof target === 'string' ? undefined : target;
    const margin = section ? parseFloat(getComputedStyle(section).scrollMarginTop) || 0 : 0;
    // Mobile browser bars can change the viewport height mid-scroll.
    const distance = () => {
      if (target === 'top') return -start;
      const limit = document.documentElement.scrollHeight - window.innerHeight;
      const top = section ? section.offsetTop - margin : limit;
      return Math.max(0, Math.min(top, limit)) - start;
    };
    const duration = Math.min(950, 350 + Math.abs(distance()) * 0.25);
    const started = performance.now();

    const advance = (time: number) => {
      const progress = Math.max(0, Math.min(1, (time - started) / duration));
      // Smoothstep eases both ends without a bounce at the section boundary.
      const eased = progress * progress * (3 - 2 * progress);
      window.scrollTo({ top: start + distance() * eased, behavior: 'instant' });
      if (progress < 1) {
        this.scrollFrame = requestAnimationFrame(advance);
      } else {
        this.scrollFrame = undefined;
        if (section) {
          section.focus({ preventScroll: true });
        } else {
          // Only update a completed jump. A touch or wheel event can interrupt it.
          const hash = target === 'top' ? '#home' : '#contact';
          if (location.hash !== hash) history.replaceState(history.state, '', hash);
        }
      }
    };
    this.scrollFrame = requestAnimationFrame(advance);
  }

  protected readonly projects = [
    {
      name: 'Mercy’s Boarding House',
      category: 'Rental website',
      preview: 'mercy.webp',
      url: 'https://mb-house.vercel.app/',
    },
    {
      name: 'NoteFlow',
      category: 'Note-taking app',
      preview: 'notely.webp',
      url: 'https://note-flow-tau-one.vercel.app/',
    },
  ];
}
