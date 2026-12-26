import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { Day, longDay } from '../../core/days';
import { Logger } from '../../core/logger';
import { Log, MOMENT_LABEL, Med, Moment, timeOf } from '../../core/models';
import { Slot, SlotStatus, amountText, doseText } from '../../core/schedule';
import { Store } from '../../core/store';
import { Icon } from '../../shared/icon';
import { MedIcon } from '../../shared/med-icon';
import { Sheet } from '../../shared/sheet';
import { AmountField } from '../../shared/amount-field';
import { TimeField } from '../../shared/time-field';
import { spotsText } from './spot-sheet';

/** Everything about one medicine on one day: correct planned doses, and add or remove extra uses. */
@Component({
  selector: 'app-day-sheet',
  imports: [Sheet, MedIcon, Icon, TimeField, AmountField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-sheet [label]="med().name" (closed)="closed.emit()">
      <div class="sheet-head">
        <app-med-icon [look]="med().look" [size]="56" />
        <div>
          <h2>{{ med().name }}</h2>
          <p>{{ longDay(day()) }}</p>
        </div>
        <button type="button" class="icon-btn" aria-label="Close" (click)="closed.emit()">
          <app-icon name="close" />
        </button>
      </div>
      @for (s of slots(); track s.moment) {
        <section>
          <h3>
            {{ moments[s.moment]
            }}<span class="soft">, {{ amount(s) }}{{ s.optional ? ', optional' : '' }}</span>
          </h3>
          @if (s.log?.spots?.length) {
            <p class="soft note">{{ spots(s.log!.spots) }}</p>
          }
          @if (s.status === 'missed') {
            <p class="soft note">Marked as missed because nothing was logged that day.</p>
          }
          <div class="choices">
            <button
              type="button"
              class="chip"
              [attr.aria-pressed]="s.status === 'taken'"
              (click)="mark(s, 'taken')"
            >
              {{ med().type === 'topical' ? 'Used it' : 'Took it' }}
            </button>
            <button
              type="button"
              class="chip"
              [attr.aria-pressed]="s.status === 'skipped'"
              (click)="mark(s, 'skipped')"
            >
              Skipped it
            </button>
            <button
              type="button"
              class="chip"
              [attr.aria-pressed]="!s.log"
              (click)="mark(s, 'missed')"
            >
              {{ !past() ? 'Not yet' : s.optional ? 'Not used' : 'Missed' }}
            </button>
          </div>
          @if (s.status === 'taken' && s.log; as l) {
            <app-time-field class="time" [time]="timeOf(l)" (timeChange)="setTime(l, $event)" />
            @if (med().type !== 'topical') {
              <app-amount-field
                class="time"
                [med]="med()"
                [amount]="l.amount"
                (amountChange)="setAmount(l, $event)"
              />
            }
          }
        </section>
      }
      @if (showExtra()) {
        <section>
          <h3>Extra uses</h3>
          @for (l of extras(); track l.id) {
            <div class="extra">
              <app-time-field
                class="grow"
                [label]="extraText(l)"
                [time]="timeOf(l)"
                (timeChange)="setTime(l, $event)"
              />
              <button type="button" class="link-btn danger" (click)="store.removeLog(l.id)">
                Remove
              </button>
            </div>
          }
          @if (med().extra) {
            <button type="button" class="link-btn" (click)="logger.extra(med(), day())">
              <app-icon name="plus" [size]="20" [weight]="2.2" />Add a use
            </button>
          }
        </section>
      }
    </app-sheet>
  `,
  styles: `
    section + section {
      margin-top: 18px;
      padding-top: 16px;
      border-top: 1px solid var(--line);
    }
    h3 {
      font-size: 17px;
      font-weight: 500;
    }
    .note {
      margin-top: 4px;
      font-size: 15px;
    }
    .choices {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      margin-top: 12px;
    }
    .time {
      margin-top: 12px;
    }
    .grow {
      flex: 1;
    }
    .chip {
      min-height: 52px;
      padding: 0 6px;
      border-radius: 26px;
    }
    .extra {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
  `,
})
export class DaySheet {
  protected readonly store = inject(Store);
  protected readonly logger = inject(Logger);
  readonly med = input.required<Med>();
  readonly day = input.required<Day>();
  /** Only this planned dose, or null for the whole day. */
  readonly moment = input<Moment | null>(null);
  readonly closed = output<void>();

  protected readonly longDay = longDay;
  protected readonly moments = MOMENT_LABEL;
  protected readonly spots = spotsText;
  protected readonly timeOf = timeOf;
  protected readonly past = computed(() => this.day() < this.store.today());
  protected readonly slots = computed(() => {
    const m = this.moment();
    return this.store.slots(this.med(), this.day()).filter((s) => !m || s.moment === m);
  });
  protected readonly extras = computed(() => this.store.extras(this.med().id, this.day()));
  protected readonly showExtra = computed(
    () => !this.moment() && (this.med().extra || this.extras().length > 0),
  );

  protected amount(s: Slot): string {
    return doseText(s).toLowerCase();
  }

  protected extraText(l: Log): string {
    return l.spots.length ? spotsText(l.spots) : amountText(this.med(), l.amount);
  }

  protected setTime(log: Log, time: string | null): void {
    void this.store.putLog({ ...log, time });
  }

  protected setAmount(log: Log, amount: number): void {
    void this.store.putLog({ ...log, amount });
  }

  protected mark(slot: Slot, status: SlotStatus): void {
    if (status === 'missed' && !slot.log) return;
    void this.logger.mark(slot, status);
  }
}
