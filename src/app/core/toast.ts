import { Injectable, signal } from '@angular/core';

export interface Toast {
  text: string;
  undo?: () => void;
}

/** One short message at the bottom of the screen, usually with an undo. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly current = signal<Toast | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;

  show(text: string, undo?: () => void): void {
    clearTimeout(this.timer);
    this.current.set({ text, undo });
    this.timer = setTimeout(() => this.current.set(null), 7000);
  }

  undo(): void {
    this.current()?.undo?.();
    this.clear();
  }

  clear(): void {
    clearTimeout(this.timer);
    this.current.set(null);
  }
}
