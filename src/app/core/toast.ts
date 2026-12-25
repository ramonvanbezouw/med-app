import { Injectable, signal } from '@angular/core';

export interface Toast {
  text: string;
  undo?: () => void;
  /** One more thing to do with it, next to the undo. */
  more?: { label: string; run: () => void };
}

/** One short message at the bottom of the screen, usually with an undo. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly current = signal<Toast | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;

  show(text: string, undo?: () => void, more?: Toast['more']): void {
    clearTimeout(this.timer);
    this.current.set({ text, undo, more });
    this.timer = setTimeout(() => this.current.set(null), 7000);
  }

  undo(): void {
    this.current()?.undo?.();
    this.clear();
  }

  more(): void {
    this.current()?.more?.run();
    this.clear();
  }

  clear(): void {
    clearTimeout(this.timer);
    this.current.set(null);
  }
}
