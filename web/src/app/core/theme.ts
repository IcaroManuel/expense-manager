import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';

export type ThemeMode = 'system' | 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class Theme {
  private readonly document = inject(DOCUMENT);
  private readonly media = matchMedia('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(this.media.matches);
  private readonly mode = signal<ThemeMode>(this.readMode());
  readonly preference = this.mode.asReadonly();
  readonly dark = computed(() => this.mode() === 'system' ? this.systemDark() : this.mode() === 'dark');

  constructor() {
    const systemChanged = (event: MediaQueryListEvent) => this.systemDark.set(event.matches);
    this.media.addEventListener('change', systemChanged);
    inject(DestroyRef).onDestroy(() => this.media.removeEventListener('change', systemChanged));
    effect(() => {
      this.document.documentElement.classList.toggle('dark', this.dark());
      const background = getComputedStyle(this.document.documentElement).getPropertyValue('--background').trim();
      if (background) this.document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background);
    });
  }

  select(mode: ThemeMode) {
    this.mode.set(mode);
    localStorage.setItem('theme', mode);
  }

  private readMode(): ThemeMode {
    const saved = localStorage.getItem('theme');
    return saved === 'light' || saved === 'dark' ? saved : 'system';
  }
}
