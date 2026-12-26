import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Called } from '../../shared/called';
import { Day, WEEKDAYS, addDays, daysBetween, longDay, weekOf, weekRange } from '../../core/days';
import { isCounted, onBody } from '../../core/med-types';
import { MOMENTS, MOMENT_LABEL, Med, Moment, callName } from '../../core/models';
import { Slot, amountText, describeUse, isPartial, num } from '../../core/schedule';
import { Store } from '../../core/store';
import { mainColor, textOn } from '../../shared/colors';
import { Icon } from '../../shared/icon';
import { BodyFigure } from '../../shared/body-figure';
import { MedIcon } from '../../shared/med-icon';
import { DaySheet } from '../log/day-sheet';

type Dot = 'all' | 'part' | 'skipped' | 'missed' | 'open' | 'optional' | 'none';

const DOT_TEXT: Record<Dot, string> = {
  all: 'taken',
  part: 'partly taken',
  skipped: 'skipped',
  missed: 'missed',
  open: 'still to come',
  optional: 'optional',
  none: 'nothing planned',
};

export function dotOf(all: readonly Slot[]): Dot {
  if (!all.length) return 'none';
  // An optional dose only counts once it is logged.
  const slots = all.filter((s) => s.status !== 'optional');
  if (!slots.length) return 'optional';
  const n = (s: Slot['status']) => slots.filter((x) => x.status === s).length;
  if (n('taken') === slots.length && !slots.some(isPartial)) return 'all';
  if (n('taken')) return 'part';
  if (n('missed')) return 'missed';
  return n('open') ? 'open' : 'skipped';
}

@Component({
  selector: 'app-week',
  imports: [NgTemplateOutlet, BodyFigure, Icon, MedIcon, DaySheet, Called],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './week.html',
  styleUrl: './week.css',
})
export class WeekPage {
  protected readonly store = inject(Store);
  protected readonly view = signal<'meds' | 'box'>('meds');
  /** Weeks back (negative) or ahead of this one. */
  protected readonly offset = signal(0);
  protected readonly open = signal<{ medId: string; day: Day; moment: Moment | null } | null>(null);
  protected readonly openMed = computed(() => {
    const o = this.open();
    return o ? this.store.med(o.medId) : undefined;
  });

  protected readonly days = computed(() => weekOf(addDays(this.store.today(), this.offset() * 7)));
  protected readonly range = computed(() => weekRange(this.days()));
  protected readonly title = computed(() => {
    const n = this.offset();
    if (n === 0) return 'This week';
    if (n === -1) return 'Last week';
    if (n === 1) return 'Next week';
    return n < 0 ? `${-n} weeks ago` : `In ${n} weeks`;
  });
  protected readonly head = computed(() =>
    this.days().map((day) => ({
      day,
      letter: WEEKDAYS[daysBetween(this.days()[0], day)][0],
      date: Number(day.slice(8)),
      label: longDay(day),
    })),
  );
  /** The place of today in the week shown, from 1, or 0 when it's another week. */
  protected readonly todayColumn = computed(
    () => this.head().findIndex((d) => d.day === this.store.today()) + 1,
  );

  /** Per medicine: its planned doses for each of the seven days. */
  private readonly grid = computed(() =>
    this.store
      .meds()
      .map((med) => ({ med, days: this.days().map((d) => this.store.slots(med, d)) })),
  );

  /** The box: a row per moment, with every medicine at the same height on each day. */
  protected readonly box = computed(() =>
    MOMENTS.map((moment) => {
      const meds = this.grid().filter((r) =>
        r.days.some((d) => d.some((s) => s.moment === moment)),
      );
      return {
        moment,
        label: MOMENT_LABEL[moment],
        cells: this.days().map((day, i) => ({
          day,
          items: meds.map((r) => ({
            id: r.med.id,
            slot: r.days[i].find((s) => s.moment === moment) ?? null,
          })),
        })),
      };
    }).filter((r) => r.cells[0].items.length),
  );
  /** Uses outside the schedule: only medicines that have any this week, on the days they were used. */
  protected readonly loose = computed(() => {
    const meds = this.store
      .meds()
      .map((med) => ({ med, uses: this.days().map((d) => this.store.extras(med.id, d).length) }))
      .filter((r) => r.uses.some((n) => n));
    if (!meds.length) return [];
    return this.days().map((day, i) => ({
      day,
      items: meds.map(({ med, uses }) => ({
        med,
        uses: uses[i],
        label: `${callName(med)}, ${longDay(day)}, whenever you like: ${uses[i]} ${uses[i] === 1 ? 'use' : 'uses'}`,
      })),
    }));
  });
  protected readonly anySkipped = computed(() =>
    this.grid().some((r) => r.days.some((d) => d.some((s) => s.status === 'skipped'))),
  );

  protected readonly rows = computed(() =>
    this.grid()
      .map(({ med, days }) => {
        const planned = days.some((d) => d.length);
        const amounts = days.map((d) => Math.max(0, ...d.map((s) => s.amount)));
        const top = Math.max(...amounts);
        // Show the amount only when it changes during the week, as in a taper.
        const varies = isCounted(med) && amounts.some((a) => a > 0 && a !== top);
        const color = mainColor(med.look);
        const cells = this.days().map((day, i) => {
          const uses = this.store.extras(med.id, day).length;
          const dot = dotOf(days[i]);
          const future = day > this.store.today();
          return {
            day,
            dot,
            uses,
            size: varies && amounts[i] ? 20 + 10 * (amounts[i] / top) : 26,
            text: dot === 'skipped' ? '−' : varies && amounts[i] ? num(amounts[i]) : '',
            // An empty day has nothing to show, and days to come can't be logged.
            tappable: days[i].length > 0 || (!future && (uses > 0 || med.extra)),
            label: this.label(med, day, dot, uses, planned, varies ? amounts[i] : 0),
          };
        });
        return {
          med,
          planned,
          cells,
          color,
          on: textOn(color),
          note: describeUse(med, this.store.today()),
        };
      })
      .filter((r) => r.planned || r.cells.some((c) => c.uses) || (r.med.extra && !r.med.stopped)),
  );

  /** Where each medicine for on the body was used in this week. */
  protected readonly figures = computed(() => {
    const [first, last] = [this.days()[0], this.days()[6]];
    return this.store
      .meds()
      .filter(onBody)
      .map((med) => {
        const counts = new Map<string, number>();
        for (const l of this.store.logsOf(med.id))
          if (l.day >= first && l.day <= last)
            for (const s of l.spots) counts.set(s, (counts.get(s) ?? 0) + 1);
        return { med, counts };
      })
      .filter((f) => f.counts.size);
  });

  protected readonly anyOptional = computed(() =>
    this.grid().some((r) => r.days.some((d) => d.some((s) => s.status === 'optional'))),
  );

  private label(
    med: Med,
    day: Day,
    dot: Dot,
    uses: number,
    planned: boolean,
    amount: number,
  ): string {
    const past = day < this.store.today();
    const parts = planned ? [dot === 'open' && past ? 'not logged' : DOT_TEXT[dot]] : [];
    if (amount) parts.push(amountText(med, amount));
    if (uses || !planned) parts.push(`${uses} extra ${uses === 1 ? 'use' : 'uses'}`);
    return `${callName(med)}, ${longDay(day)}: ${parts.join(', ')}`;
  }

  protected slotLabel(s: Slot): string {
    const open = s.day < this.store.today() ? 'not logged' : 'not taken yet';
    const status = s.status === 'open' ? open : isPartial(s) ? 'partly taken' : s.status;
    return `${callName(s.med)}, ${longDay(s.day)}, ${MOMENT_LABEL[s.moment].toLowerCase()}: ${status}`;
  }
}
