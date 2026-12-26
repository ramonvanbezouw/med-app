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
import { DoseStatus, Log, MOMENT_LABEL, timeOf } from '../../core/models';
import { Store } from '../../core/store';
import { AmountField } from '../../shared/amount-field';
import { BodyFigure } from '../../shared/body-figure';
import { Called } from '../../shared/called';
import { MedIcon } from '../../shared/med-icon';
import { Sheet } from '../../shared/sheet';
import { TimeField } from '../../shared/time-field';
import { spotsText, toggled } from './spot-sheet';

/** Everything about one logged use, from any day, to look at and to change. */
@Component({
  selector: 'app-use-sheet',
  imports: [Sheet, MedIcon, BodyFigure, TimeField, AmountField, Called],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-sheet label="Change this use" (closed)="closed.emit()">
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
              {{ topical() ? 'Used it' : 'Took it' }}
            </button>
            <button
              type="button"
              class="chip"
              [attr.aria-pressed]="status() === 'skipped'"
              (click)="status.set('skipped')"
            >
              Skipped it
            </button>
          </div>
        }
        @if (status() === 'taken') {
          @if (topical()) {
            <app-body-figure
              [color]="m.look.b"
              [picked]="spots()"
              (toggled)="spots.set(flip(spots(), $event))"
            />
            <p class="picked" aria-live="polite">
              {{ spotsText(spots()) || 'Nothing picked yet' }}
            </p>
          }
          <app-time-field label="When did you use it?" [(time)]="time" />
          @if (!topical()) {
            <app-amount-field class="amount" [med]="m" [(amount)]="amount" />
          }
        }
        <button type="button" class="btn wide" [disabled]="incomplete()" (click)="save()">
          Save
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
    .picked {
      min-height: 42px;
      margin: 10px 0;
      display: grid;
      place-items: center;
      font-weight: 500;
      text-align: center;
    }
    .amount {
      margin-top: 14px;
    }
    .btn {
      margin-top: 20px;
    }
  `,
})
export class UseSheet {
  private readonly store = inject(Store);
  readonly log = input.required<Log>();
  readonly closed = output<void>();

  protected readonly spotsText = spotsText;
  protected readonly flip = toggled;
  protected readonly med = computed(() => this.store.med(this.log().medId));
  protected readonly topical = computed(() => this.med()?.type === 'topical');
  protected readonly status = linkedSignal<DoseStatus>(() => this.log().status);
  protected readonly time = linkedSignal(() => timeOf(this.log()));
  protected readonly amount = linkedSignal(() => this.log().amount);
  protected readonly spots = linkedSignal(() => this.log().spots);
  protected readonly when = computed(() => {
    const { day, moment } = this.log();
    return `${longDay(day)}, ${moment ? MOMENT_LABEL[moment].toLowerCase() : 'extra'}`;
  });
  protected readonly incomplete = computed(
    () => this.status() === 'taken' && this.topical() && !this.spots().length,
  );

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
