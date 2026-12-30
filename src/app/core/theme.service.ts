import { Injectable, signal } from '@angular/core';

export type ThemeChoice = 'light' | 'dark' | 'auto';
export type Palette =
  'raspbearry' | 'bluebearry' | 'sulfur' | 'pawple' | 'ambear' | 'umbear' | 'forest';
/* Both are also read by public/theme.js before the app starts. */
// From when the app was called Doosje, kept so that the choice isn't lost.
const KEY = 'doosje-theme';
const PALETTE_KEY = 'smeerbeer-palette';

/** The page color of each palette, for the phone's status bar. The rest is in styles.css. */
const PAGE: Record<Palette, { light: string; dark: string }> = {
  raspbearry: { light: '#F8EFF3', dark: '#1A0F15' },
  bluebearry: { light: '#EEF2F9', dark: '#0F1320' },
  sulfur: { light: '#F8F4DC', dark: '#14120A' },
  pawple: { light: '#F4F0FB', dark: '#140F1E' },
  ambear: { light: '#FDF1E3', dark: '#1A1108' },
  umbear: { light: '#F3EDE7', dark: '#15100D' },
  forest: { light: '#EDF5EC', dark: '#0C150F' },
};

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly choice = signal<ThemeChoice>(this.read());
  readonly palette = signal<Palette>(this.readPalette());
  private readonly system = matchMedia('(prefers-color-scheme: dark)');

  constructor() {
    this.system.addEventListener('change', () => this.apply());
    this.apply();
  }

  set(choice: ThemeChoice): void {
    this.choice.set(choice);
    this.store(KEY, choice);
    this.apply();
  }

  setPalette(palette: Palette): void {
    this.palette.set(palette);
    this.store(PALETTE_KEY, palette);
    this.apply();
  }

  private read(): ThemeChoice {
    const v = this.stored(KEY);
    return v === 'light' || v === 'dark' ? v : 'auto';
  }

  private readPalette(): Palette {
    const v = this.stored(PALETTE_KEY);
    return v && Object.hasOwn(PAGE, v) ? (v as Palette) : 'raspbearry';
  }

  private stored(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private store(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Without storage the choice lasts until the app closes.
    }
  }

  private apply(): void {
    const c = this.choice();
    const theme = c === 'auto' ? (this.system.matches ? 'dark' : 'light') : c;
    document.documentElement.dataset['theme'] = theme;
    document.documentElement.dataset['palette'] = this.palette();
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', PAGE[this.palette()][theme]);
  }
}
