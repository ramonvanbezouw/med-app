import { ChangeDetectionStrategy, Component, ElementRef, signal, viewChild } from '@angular/core';
import { tr } from '../core/i18n';

/** A small confirmation for steps that can't be undone. */
@Component({
  selector: 'app-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dlg (close)="answer(false)" aria-labelledby="confirm-text">
      <p id="confirm-text">{{ message() }}</p>
      <div class="actions">
        <button type="button" class="btn soft" (click)="answer(false)">{{ tr('Cancel') }}</button>
        <button type="button" class="btn danger-fill" (click)="answer(true)">{{ action() }}</button>
      </div>
    </dialog>
  `,
  styles: `
    dialog {
      width: min(24rem, calc(100vw - 32px));
      padding: 22px 20px 20px;
      border: 0;
      border-radius: 24px;
      background: var(--card);
      color: var(--ink);
    }
    dialog::backdrop {
      background: var(--scrim);
    }
    p {
      margin: 0 0 20px;
      font-size: 17px;
    }
    .actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
  `,
})
export class ConfirmDialog {
  protected readonly tr = tr;
  private readonly dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');
  protected readonly message = signal('');
  protected readonly action = signal('');
  private resolve: ((yes: boolean) => void) | null = null;

  ask(message: string, action: string): Promise<boolean> {
    this.message.set(message);
    this.action.set(action);
    this.dlg().nativeElement.showModal();
    return new Promise((r) => (this.resolve = r));
  }

  protected answer(yes: boolean): void {
    this.resolve?.(yes);
    this.resolve = null;
    this.dlg().nativeElement.close();
  }
}
