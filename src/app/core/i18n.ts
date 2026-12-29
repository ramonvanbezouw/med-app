import { signal } from '@angular/core';
import { NL } from './nl';

export type Lang = 'en' | 'nl';
/** An English text that has a translation. */
export type Text = keyof typeof NL;

export const LANGUAGES: readonly { value: Lang; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'nl', label: 'Nederlands' },
];

const KEY = 'smeerbeer-language';

/** The chosen language, or that of the phone until one is chosen. */
function read(): Lang {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'en' || v === 'nl') return v;
  } catch {
    // Without storage the choice lasts until the app closes.
  }
  return navigator.language.toLowerCase().startsWith('nl') ? 'nl' : 'en';
}

const current = signal<Lang>(read());
/** A signal, so every text on the screen follows when it changes. */
export const lang = current.asReadonly();
document.documentElement.lang = current();

export function setLang(next: Lang): void {
  current.set(next);
  document.documentElement.lang = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // As above.
  }
}

/**
 * A text in the chosen language, with `values` in the place of {0}, {1} and so on. Texts are
 * translated when they are shown and never before they are stored.
 */
export function tr(text: Text, ...values: (string | number)[]): string {
  const found: string = current() === 'nl' ? NL[text] : text.split('|')[0];
  return found.replace(/\{(\d)\}/g, (_, i) => String(values[Number(i)]));
}

/** "1 week", "2 weeks" */
export function count(n: number, one: Text, more: Text): string {
  return `${n} ${tr(n === 1 ? one : more)}`;
}

/** For the middle of a sentence. In English, days and months keep their capital. */
export function inner(text: string): string {
  return current() === 'nl' ? text.toLowerCase() : text;
}
