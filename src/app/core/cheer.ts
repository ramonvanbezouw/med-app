import { Injectable, signal } from '@angular/core';
import { Text } from './i18n';

export const CHEERS: readonly Text[] = [
  'Beary well done!',
  'Unbearably good!',
  'Bear hug for you!',
];

/** The bear that shows up for a moment when the last dose of the day is logged. */
@Injectable({ providedIn: 'root' })
export class Cheer {
  readonly line = signal<Text | null>(null);
  private last: Text | null = null;

  /** Shows a random line, never the same one twice in a row. */
  show(): void {
    const lines = CHEERS.filter((l) => l !== this.last);
    this.last = lines[Math.floor(Math.random() * lines.length)];
    this.line.set(this.last);
  }

  clear(): void {
    this.line.set(null);
  }
}
