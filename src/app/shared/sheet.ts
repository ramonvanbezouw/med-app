import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  input,
  output,
  viewChild,
} from '@angular/core';

/**
 * A panel from the bottom of the screen. Render it inside an `@if`; it opens by itself.
 * The native <dialog> keeps focus inside and closes on Esc and Android's back gesture.
 */
@Component({
  selector: 'app-sheet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dlg
      class="sheet"
      [attr.aria-label]="label()"
      (close)="closed.emit()"
      (click)="$event.target === dlg && dlg.close()"
    >
      <div class="body"><ng-content /></div>
    </dialog>
  `,
  styles: `
    dialog {
      width: 100%;
      max-width: 34rem;
      max-height: 94dvh;
      margin: auto auto 0;
      padding: 0;
      border: 0;
      border-radius: 28px 28px 0 0;
      background: var(--card);
      color: var(--ink);
      overflow: auto;
      overscroll-behavior: contain;
    }
    dialog::backdrop {
      background: var(--scrim);
    }
    .body {
      padding: 22px 20px calc(20px + env(safe-area-inset-bottom));
    }
    @media (prefers-reduced-motion: no-preference) {
      dialog[open] {
        animation: rise 0.2s ease-out;
      }
    }
    @keyframes rise {
      from {
        transform: translateY(40px);
        opacity: 0;
      }
    }
  `,
})
export class Sheet {
  readonly label = input.required<string>();
  readonly closed = output<void>();
  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  constructor() {
    afterNextRender(() => this.dlg().nativeElement.showModal());
  }
}
