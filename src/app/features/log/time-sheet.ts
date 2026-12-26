import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { Called } from '../../shared/called';
import { relativeDay } from '../../core/days';
import { Log, MOMENT_LABEL, timeOf } from '../../core/models';
import { Store } from '../../core/store';
import { MedIcon } from '../../shared/med-icon';
import { Sheet } from '../../shared/sheet';
import { AmountField } from '../../shared/amount-field';
import { TimeField } from '../../shared/time-field';

/** Changes when, and how much of, something was used. An empty time means it isn't known. */
@Component({
  selector: 'app-time-sheet',
  imports: [Sheet, MedIcon, TimeField, AmountField, Called],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-sheet label="Change this use" (closed)="closed.emit()">
      <div class="sheet-head">
        @let m = med();
        @if (m) {
          <app-med-icon [look]="m.look" [size]="48" />
        }
        <div>
          <h2>{{ m ? (m | called) : '' }}</h2>
          <p>{{ when() }}</p>
        </div>
      </div>
      <app-time-field label="When did you use it?" [(time)]="time" />
      @if (med(); as m) {
        @if (m.type !== 'topical') {
          <app-amount-field class="amount" [med]="m" [(amount)]="amount" />
        }
      }
      <button type="button" class="btn wide" (click)="save()">Save</button>
    </app-sheet>
  `,
  styles: `
    .amount {
      margin-top: 14px;
    }
    .btn {
      margin-top: 20px;
    }
  `,
})
export class TimeSheet {
  private readonly store = inject(Store);
  readonly log = input.required<Log>();
  readonly closed = output<void>();

  protected readonly med = computed(() => this.store.med(this.log().medId));
  protected readonly time = linkedSignal(() => timeOf(this.log()));
  protected readonly amount = linkedSignal(() => this.log().amount);
  protected readonly when = computed(() => {
    const { day, moment } = this.log();
    const part = moment ? MOMENT_LABEL[moment].toLowerCase() : 'extra';
    return `${relativeDay(day, this.store.today())}, ${part}`;
  });

  protected async save(): Promise<void> {
    const log = { ...this.log(), time: this.time(), amount: this.amount() };
    if (await this.store.putLog(log)) this.closed.emit();
  }
}
