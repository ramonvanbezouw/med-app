import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { Backup, backupName, makeBackup, parseBackup } from '../../core/backup';
import { dateText } from '../../core/packs';
import { toDay } from '../../core/days';
import { Store } from '../../core/store';
import { ToastService } from '../../core/toast';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { count, tr } from '../../core/i18n';

const LAST_KEY = 'doosje-last-backup';

function readLast(): string | null {
  try {
    return localStorage.getItem(LAST_KEY);
  } catch {
    return null;
  }
}

/** Saves everything to a file the user keeps, and puts such a file back. */
@Component({
  selector: 'app-backup-card',
  imports: [ConfirmDialog],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card">
      <p>
        {{
          tr(
            'Everything stays on this phone. Clearing your browser data also clears Smeerbeer, so save a backup now and then and keep it somewhere else. Anyone who has the file can read it.'
          )
        }}
      </p>
      <p class="soft last">
        {{ last() ? tr('Last backup: {0}', dateText(last()!)) : tr('No backup saved yet') }}
      </p>
      <div class="actions">
        <button type="button" class="btn small" [disabled]="!store.meds().length" (click)="save()">
          {{ tr('Save backup') }}
        </button>
        <button type="button" class="btn small soft" (click)="file.click()">
          {{ tr('Restore backup') }}
        </button>
      </div>
      <input
        #file
        hidden
        type="file"
        [attr.aria-label]="tr('Backup file')"
        accept="application/json,.json"
        (change)="restore(file)"
      />
      @if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
      }
    </div>
    <app-confirm-dialog />
  `,
  styles: `
    .last {
      margin: 10px 0 14px;
      font-size: 15px;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }
    .error {
      margin-top: 12px;
    }
  `,
})
export class BackupCard {
  protected readonly tr = tr;
  protected readonly store = inject(Store);
  private readonly toast = inject(ToastService);
  private readonly confirm = viewChild.required(ConfirmDialog);
  protected readonly last = signal(readLast());
  protected readonly error = signal('');
  protected readonly dateText = dateText;

  protected save(): void {
    this.error.set('');
    const today = this.store.today();
    const content = JSON.stringify(makeBackup(this.store.snapshot(), new Date()));
    const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = backupName(today);
    a.click();
    // The browser needs the address for a moment to start the download.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    this.last.set(today);
    try {
      localStorage.setItem(LAST_KEY, today);
    } catch {
      // Only the reminder of the last date is lost.
    }
    this.toast.show(tr('Backup saved to your downloads'));
  }

  protected async restore(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    // Cleared, so picking the same file again counts as a change.
    const content = await file?.text().catch(() => '');
    input.value = '';
    if (content === undefined) return;
    this.error.set('');
    const backup = parseBackup(content);
    if (!backup) {
      this.error.set(tr("That isn't a complete Smeerbeer backup. Nothing was changed."));
      return;
    }
    if (this.store.meds().length) {
      const yes = await this.confirm().ask(this.question(backup), tr('Replace'));
      if (!yes) return;
    }
    const before = this.store.snapshot();
    if (await this.store.restore(backup))
      this.toast.show(tr('Backup restored'), () => void this.store.restore(before));
  }

  private question(b: Backup): string {
    const made = dateText(toDay(new Date(b.savedAt)));
    return tr(
      'Replace everything on this phone with the backup of {0}? It holds {1}.',
      made,
      count(b.meds.length, 'medicine', 'medicines'),
    );
  }
}
