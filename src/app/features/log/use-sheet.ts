import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { longDay } from '../../core/days';
import { Logger } from '../../core/logger';
import { isCounted, usedText, whereOf } from '../../core/med-types';
import { DoseStatus, Log, MOMENT_LABEL, timeOf } from '../../core/models';
import { Store } from '../../core/store';
import { AmountField } from '../../shared/amount-field';
import { Called } from '../../shared/called';
import { MedIcon } from '../../shared/med-icon';
import { Sheet } from '../../shared/sheet';
import { TimeField } from '../../shared/time-field';
import { WhereField } from '../../shared/where-field';
import { tr } from '../../core/i18n';

/** Everything about one logged use, from any day, to look at and to change. */
@Component({
  selector: 'app-use-sheet',
  imports: [Sheet, MedIcon, WhereField, TimeField, AmountField, Called],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-sheet [label]="tr('Change this use')" (closed)="closed.emit()">
      @if (med(); as m) {
        <div class="sheet-head">
          <app-med-icon [look]="m.look" [size]="48" />
          <div>
            <h2>{{ m | called }}</h2>
            <p>{{ when() }}</p>
          </div>
        </div>
        @if (log().moment) {
          <div class="choices">
            <button
              type="button"
              class="chip"
              [attr.aria-pressed]="status() === 'taken'"
              (click)="status.set('taken')"
            >
              {{ usedText(m) }}
            </button>
            <button
              type="button"
              class="chip"
              [attr.aria-pressed]="status() === 'skipped'"
              (click)="status.set('skipped')"
            >
              {{ tr('Skipped it') }}
            </button>
          </div>
        }
        @if (status() === 'taken') {
          @if (whereOf(m)) {
            <app-where-field [med]="m" [(spots)]="spots" />
          }
          <app-time-field [label]="tr('When did you use it?')" [(time)]="time" />
          @if (isCounted(m)) {
            <app-amount-field class="amount" [med]="m" [(amount)]="amount" />
          }
        }
        <button type="button" class="btn wide" [disabled]="incomplete()" (click)="save()">
          {{ tr('Save') }}
        </button>
        <button type="button" class="link-btn danger" (click)="remove()">
          {{ tr('Remove this log') }}
        </button>
      }
    </app-sheet>
  `,
  styles: `
    .choices {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
      margin-bottom: 16px;
    }
    .amount {
      margin-top: 14px;
    }
    .btn {
      margin-top: 20px;
    }
    .link-btn {
      width: 100%;
      justify-content: center;
      margin-top: 6px;
    }
  `,
})
export class UseSheet {
  protected readonly tr = tr;
  private readonly store = inject(Store);
  private readonly logger = inject(Logger);
  readonly log = input.required<Log>();
  readonly closed = output<void>();

  protected readonly usedText = usedText;
  protected readonly whereOf = whereOf;
  protected readonly isCounted = isCounted;
  protected readonly med = computed(() => this.store.med(this.log().medId));
  protected readonly status = linkedSignal<DoseStatus>(() => this.log().status);
  protected readonly time = linkedSignal(() => timeOf(this.log()));
  protected readonly amount = linkedSignal(() => this.log().amount);
  protected readonly spots = linkedSignal(() => this.log().spots);
  protected readonly when = computed(() => {
    const { day, moment } = this.log();
    return `${longDay(day)}, ${moment ? tr(MOMENT_LABEL[moment]).toLowerCase() : tr('extra')}`;
  });
  protected readonly incomplete = computed(() => {
    const med = this.med();
    return this.status() === 'taken' && !!med && !!whereOf(med) && !this.spots().length;
  });

  protected async remove(): Promise<void> {
    if (await this.logger.remove(this.log())) this.closed.emit();
  }

  protected async save(): Promise<void> {
    const taken = this.status() === 'taken';
    const log: Log = {
      ...this.log(),
      status: this.status(),
      time: taken ? this.time() : null,
      amount: this.amount(),
      spots: taken ? this.spots() : [],
    };
    if (await this.store.putLog(log)) this.closed.emit();
  }
}
