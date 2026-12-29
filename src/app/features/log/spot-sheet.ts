import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { Called } from '../../shared/called';
import { sideOf, spotsText, whereOf } from '../../core/med-types';
import { SpotRequest } from '../../core/logger';
import { MedIcon } from '../../shared/med-icon';
import { Sheet } from '../../shared/sheet';
import { TimeField } from '../../shared/time-field';
import { WhereField } from '../../shared/where-field';
import { tr } from '../../core/i18n';

/** Asks where a medicine was used. Closing it without saving logs nothing. */
@Component({
  selector: 'app-spot-sheet',
  imports: [Sheet, MedIcon, WhereField, TimeField, Called],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-sheet [label]="title()" (closed)="request().done(null)">
      <div class="sheet-head">
        <app-med-icon [look]="request().med.look" [size]="48" />
        <div>
          <h2>{{ title() }}</h2>
          <p>{{ request().med | called }}{{ hint() }}</p>
        </div>
      </div>
      <app-where-field [med]="request().med" [(spots)]="picked" />
      <app-time-field class="time" [(time)]="time" />
      <div class="actions" [class.one]="!repeats()">
        @if (repeats()) {
          <button
            type="button"
            class="btn soft"
            [disabled]="!request().last.length"
            (click)="picked.set(request().last)"
          >
            {{ tr('Same as last time') }}
          </button>
        }
        <button type="button" class="btn" [disabled]="!picked().length" (click)="save()">
          {{ tr('Save') }}
        </button>
      </div>
    </app-sheet>
  `,
  styles: `
    .time {
      margin-bottom: 14px;
    }
    .actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .actions.one {
      grid-template-columns: 1fr;
    }
    .btn {
      padding: 0 8px;
    }
  `,
})
export class SpotSheet {
  protected readonly tr = tr;
  readonly request = input.required<SpotRequest>();
  protected readonly picked = linkedSignal<SpotRequest, string[]>({
    source: this.request,
    // The same side as before is likely; a spot on the body changes.
    computation: (r) => (sideOf(r.med) ? r.last : []),
  });
  protected readonly time = linkedSignal(() => this.request().time);
  protected readonly title = computed(() => {
    const { med } = this.request();
    const side = sideOf(med);
    if (side) return tr(side === 'eye' ? 'Which eye?' : 'Which ear?');
    return tr(med.type === 'topical' ? 'Where did you use it?|topical' : 'Where did you use it?');
  });
  /** One place at a time is meant to change, so it shows the last one instead of repeating it. */
  protected readonly repeats = computed(() => whereOf(this.request().med) === 'spots');
  protected readonly hint = computed(() => {
    const { med, last } = this.request();
    if (sideOf(med)) return '';
    if (this.repeats()) return `. ${tr('Tap every spot.')}`;
    return last.length
      ? `. ${tr('Last time: {0}.', spotsText(last).toLowerCase())}`
      : `. ${tr('Tap the spot.')}`;
  });

  protected save(): void {
    this.request().done({ spots: this.picked(), time: this.time() });
  }
}
