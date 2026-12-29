import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { dayCells } from '../../core/day-cells';
import { Day, WEEKDAYS, addDays, daysBetween, shortDay, weekOf } from '../../core/days';
import { Med } from '../../core/models';
import { Store } from '../../core/store';
import { DayCells } from '../../shared/day-cells';
import { DaySheet } from '../log/day-sheet';
import { tr } from '../../core/i18n';

const WEEKS = 4;

/** The last weeks of one medicine below each other, the newest on top. */
@Component({
  selector: 'app-history',
  imports: [DayCells, DaySheet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card">
      <h2>{{ tr('History') }}</h2>
      <div class="week letters soft" aria-hidden="true">
        <span></span>
        @for (l of letters(); track $index) {
          <span>{{ l }}</span>
        }
      </div>
      @for (w of weeks(); track w.monday) {
        <div class="week" role="group" [attr.aria-label]="tr('Week of {0}', w.label)">
          <span class="from soft" aria-hidden="true">{{ w.label }}</span>
          <app-day-cells
            [cells]="w.cells"
            [look]="med().look"
            [markToday]="true"
            (opened)="open.set($event)"
          />
        </div>
      }
      @if (total() > shown()) {
        <button type="button" class="link-btn" (click)="shown.set(shown() + weeksAtOnce)">
          {{ tr('Show earlier weeks') }}
        </button>
      }
    </section>
    @if (open(); as day) {
      <app-day-sheet [med]="med()" [day]="day" (closed)="open.set(null)" />
    }
  `,
  styles: `
    .card {
      padding-bottom: 8px;
    }
    h2 {
      margin-bottom: 8px;
      font-size: 17px;
      font-weight: 600;
    }
    .week {
      display: grid;
      grid-template-columns: 44px repeat(7, minmax(0, 1fr));
      gap: 0 2px;
      align-items: center;
    }
    .letters {
      font-size: 13px;
      text-align: center;
    }
    .from {
      font-size: 13px;
      white-space: nowrap;
    }
  `,
})
export class History {
  protected readonly tr = tr;
  private readonly store = inject(Store);
  readonly med = input.required<Med>();

  protected readonly weeksAtOnce = WEEKS;
  protected readonly letters = computed(() => WEEKDAYS.map((d) => tr(d)[0]));
  protected readonly open = signal<Day | null>(null);
  private readonly id = computed(() => this.med().id);
  protected readonly shown = linkedSignal({ source: this.id, computation: () => WEEKS });

  private readonly monday = computed(() => weekOf(this.store.today())[0]);
  /** Weeks since the first plan or the first use, whichever came first. */
  protected readonly total = computed(() => {
    const first = [this.med().plans[0].from, ...this.store.logsOf(this.id()).map((l) => l.day)]
      .sort()
      .at(0)!;
    return Math.max(daysBetween(weekOf(first)[0], this.monday()) / 7 + 1, 1);
  });
  /** All days shown at once, so amounts are compared between weeks too. */
  protected readonly days = computed(() => {
    const n = Math.min(this.shown(), this.total());
    const mondays = Array.from({ length: n }, (_, i) => addDays(this.monday(), -7 * i));
    return dayCells(this.store, this.med(), mondays.flatMap(weekOf));
  });
  protected readonly weeks = computed(() => {
    const cells = this.days();
    return Array.from({ length: cells.length / 7 }, (_, i) => {
      const monday = cells[i * 7].day;
      return {
        monday,
        label: shortDay(monday, monday),
        cells: cells.slice(i * 7, i * 7 + 7),
      };
    });
  });
}
