import { Injectable, signal } from '@angular/core';

export type ThemeChoice = 'light' | 'dark' | 'auto';
/** Also read by public/theme.js before the app starts. */
// From when the app was called Doosje, kept so that the choice isn't lost.
const KEY = 'doosje-theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly choice = signal<ThemeChoice>(this.read());
  private readonly system = matchMedia('(prefers-color-scheme: dark)');

  constructor() {
    this.system.addEventListener('change', () => this.apply());
    this.apply();
  }

  set(choice: ThemeChoice): void {
    this.choice.set(choice);
    try {
      localStorage.setItem(KEY, choice);
    } catch {
      // Without storage the choice lasts until the app closes.
    }
    this.apply();
  }

  private read(): ThemeChoice {
    try {
      const v = localStorage.getItem(KEY);
      return v === 'light' || v === 'dark' ? v : 'auto';
    } catch {
      return 'auto';
    }
  }

  private apply(): void {
    const c = this.choice();
    const theme = c === 'auto' ? (this.system.matches ? 'dark' : 'light') : c;
    document.documentElement.dataset['theme'] = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#0F1320' : '#EEF2F9');
  }
}
