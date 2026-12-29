import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { Called } from '../../shared/called';
import { Day, longDay } from '../../core/days';
import { Logger } from '../../core/logger';
import { isCounted, spotsText, usedText } from '../../core/med-types';
import { Log, MOMENT_LABEL, Med, Moment, timeOf } from '../../core/models';
import { Slot, doseText, logText } from '../../core/schedule';
import { Store } from '../../core/store';
import { Icon } from '../../shared/icon';
import { MedIcon } from '../../shared/med-icon';
import { Sheet } from '../../shared/sheet';
import { AmountField } from '../../shared/amount-field';
import { TimeField } from '../../shared/time-field';
import { tr } from '../../core/i18n';

/** Everything about one medicine on one day: correct planned doses, and add or remove extra uses. */
@Component({
  selector: 'app-day-sheet',
  imports: [Sheet, MedIcon, Icon, TimeField, AmountField, Called],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-sheet [label]="med() | called" (closed)="closed.emit()">
      <div class="sheet-head">
        <app-med-icon [look]="med().look" [size]="56" />
        <div>
          <h2>{{ med() | called }}</h2>
          <p>{{ longDay(day()) }}</p>
        </div>
        <button
          type="button"
          class="icon-btn"
          [attr.aria-label]="tr('Close')"
          (click)="closed.emit()"
        >
          <app-icon name="close" />
        </button>
      </div>
      @for (s of slots(); track s.moment) {
        <section>
          <div class="moment">
            <h3>
              {{ tr(moments[s.moment])
              }}<span class="soft"
                >, {{ amount(s) }}{{ s.optional ? ', ' + tr('optional') : '' }}</span
              >
            </h3>
            @if (s.log) {
              <button type="button" class="link-btn" (click)="logger.mark(s, 'open')">
                {{ tr('Clear') }}<span class="visually-hidden"> {{ tr(moments[s.moment]) }}</span>
              </button>
            }
          </div>
          @if (s.log?.spots?.length) {
            <div class="where">
              <span class="soft">{{ spots(s.log!.spots) }}</span>
              <button type="button" class="link-btn" (click)="logger.editRequest.set(s.log)">
                {{ tr('Change')
                }}<span class="visually-hidden">
                  {{ tr('where you used it, {0}', tr(moments[s.moment])) }}</span
                >
              </button>
            </div>
          }
          @if (s.status === 'missed') {
            <p class="soft note">
              {{ tr('Marked as missed because nothing was logged that day.') }}
            </p>
          }
          @if (!future()) {
            <div class="choices">
              <button
                type="button"
                class="chip"
                [attr.aria-pressed]="s.status === 'taken'"
                (click)="logger.mark(s, 'taken')"
              >
                {{ usedText(med()) }}
              </button>
              <button
                type="button"
                class="chip"
                [attr.aria-pressed]="s.status === 'skipped'"
                (click)="logger.mark(s, 'skipped')"
              >
                {{ tr('Skipped it') }}
              </button>
            </div>
          }
          @if (s.status === 'taken' && s.log; as l) {
            <app-time-field class="time" [time]="timeOf(l)" (timeChange)="setTime(l, $event)" />
            @if (isCounted(med())) {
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
      @if (future()) {
        <p class="soft note">{{ tr('Planned. You can log it on the day itself.') }}</p>
      }
      @if (showExtra()) {
        <section>
          <h3>{{ tr('Extra uses') }}</h3>
          @for (l of extras(); track l.id) {
            <div class="extra">
              <button type="button" class="use" (click)="logger.editRequest.set(l)">
                <span
                  ><span class="visually-hidden">{{ tr('Change') }} </span>{{ extraText(l) }}</span
                >
                <span class="when">{{ timeOf(l) ?? tr('Set time') }}</span>
              </button>
              <button type="button" class="link-btn danger" (click)="store.removeLog(l.id)">
                {{ tr('Remove') }}
              </button>
            </div>
          }
          @if (med().extra) {
            <button type="button" class="link-btn" (click)="logger.extra(med(), day())">
              <app-icon name="plus" [size]="20" [weight]="2.2" />{{ tr('Add a use') }}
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
    .moment {
      min-height: 48px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .note {
      margin-top: 4px;
      font-size: 15px;
    }
    .choices {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
      margin-top: 12px;
    }
    .time {
      margin-top: 12px;
    }
    .chip {
      min-height: 52px;
      padding: 0 6px;
      border-radius: 26px;
    }
    .where {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 15px;
    }
    .use {
      flex: 1;
      min-width: 0;
      min-height: 48px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 6px 0;
      border: 0;
      background: none;
      font-weight: 500;
      text-align: left;
    }
    .when {
      flex: none;
      color: var(--acc);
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
  protected readonly tr = tr;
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
  protected readonly usedText = usedText;
  protected readonly isCounted = isCounted;
  protected readonly timeOf = timeOf;
  protected readonly slots = computed(() => {
    const m = this.moment();
    return this.store.slots(this.med(), this.day()).filter((s) => !m || s.moment === m);
  });
  protected readonly extras = computed(() => this.store.extras(this.med().id, this.day()));
  /** Days to come are only for looking ahead. */
  protected readonly future = computed(() => this.day() > this.store.today());
  protected readonly showExtra = computed(
    () => !this.future() && !this.moment() && (this.med().extra || this.extras().length > 0),
  );

  protected amount(s: Slot): string {
    return doseText(s).toLowerCase();
  }

  protected extraText(l: Log): string {
    return logText(this.med(), l);
  }

  protected setTime(log: Log, time: string | null): void {
    void this.store.putLog({ ...log, time });
  }

  protected setAmount(log: Log, amount: number): void {
    void this.store.putLog({ ...log, amount });
  }
}
