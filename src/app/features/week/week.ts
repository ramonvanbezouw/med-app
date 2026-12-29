import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Called } from '../../shared/called';
import { Dot, dayCells } from '../../core/day-cells';
import { Day, WEEKDAYS, addDays, daysBetween, longDay, weekOf, weekRange } from '../../core/days';
import { doneText, onBody } from '../../core/med-types';
import { MOMENTS, MOMENT_LABEL, Med, Moment, callName } from '../../core/models';
import { Slot, describeUse, isPartial } from '../../core/schedule';
import { Store } from '../../core/store';
import { DayCells } from '../../shared/day-cells';
import { DotMark } from '../../shared/dot';
import { Icon } from '../../shared/icon';
import { BodyFigure } from '../../shared/body-figure';
import { MedIcon } from '../../shared/med-icon';
import { Mid } from '../../shared/mid';
import { Swipe } from '../../shared/swipe';
import { DaySheet } from '../log/day-sheet';
import { count, tr } from '../../core/i18n';

@Component({
  selector: 'app-week',
  imports: [
    Swipe,
    Mid,
    RouterLink,
    NgTemplateOutlet,
    BodyFigure,
    Icon,
    MedIcon,
    DaySheet,
    DayCells,
    DotMark,
    Called,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './week.html',
  styleUrl: './week.css',
})
export class WeekPage {
  protected readonly tr = tr;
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
    if (n === 0) return tr('This week');
    if (n === -1) return tr('Last week');
    if (n === 1) return tr('Next week');
    return n < 0 ? tr('{0} weeks ago', -n) : tr('In {0} weeks', n);
  });
  protected readonly head = computed(() =>
    this.days().map((day) => ({
      day,
      letter: tr(WEEKDAYS[daysBetween(this.days()[0], day)])[0],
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
        label: tr(MOMENT_LABEL[moment]),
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
        label: `${callName(med)}, ${longDay(day)}, ${tr('whenever you like')}: ${count(uses[i], 'use', 'uses')}`,
      })),
    }));
  });
  protected readonly statuses = computed(
    () => new Set(this.grid().flatMap((r) => r.days.flatMap((d) => d.map((s) => s.status)))),
  );
  /** The word for taken that fits everything in this week. */
  private readonly doneWord = computed(() => doneText(this.rows().map((r) => r.med)));
  private readonly doneLabel = computed(() => {
    const word = this.doneWord();
    return word[0].toUpperCase() + word.slice(1);
  });
  /** Explains the marks that are used in this week. */
  protected readonly legend = computed(() => {
    const status = this.statuses();
    const uses = this.loose().flatMap((c) => c.items.map((i) => i.uses));
    return [
      { status: 'taken', label: this.doneLabel(), shown: status.has('taken') || uses.includes(1) },
      { status: 'taken', uses: 2, label: tr('Used twice'), shown: uses.some((n) => n > 1) },
      { status: 'missed', label: tr('Missed'), shown: status.has('missed') },
      { status: 'skipped', label: tr('Skipped'), shown: status.has('skipped') },
      { status: 'optional', label: tr('Optional'), shown: status.has('optional') },
    ].filter((l) => l.shown);
  });

  protected readonly rows = computed(() =>
    this.store
      .meds()
      .map((med) => ({
        med,
        cells: dayCells(this.store, med, this.days()),
        note: describeUse(med, this.store.today()),
      }))
      .filter(
        (r) => r.cells.some((c) => c.dot && c.dot !== 'none') || (r.med.extra && !r.med.stopped),
      ),
  );

  /** Explains the circles that are used in this week. */
  protected readonly dots = computed(() => {
    const cells = this.rows().flatMap((r) => r.cells);
    const has = (dot: Dot) => cells.some((c) => c.dot === dot && !c.used);
    const all: { dot: Dot; label: string; shown: boolean; text?: string; plus?: boolean }[] = [
      { dot: 'all', label: this.doneLabel(), shown: has('all') },
      { dot: 'part', label: tr('Partly {0}', this.doneWord()), shown: has('part') },
      { dot: 'open', label: tr('Not logged yet'), shown: has('open') },
      { dot: 'missed', label: tr('Missed'), shown: has('missed') },
      { dot: 'skipped', label: tr('Skipped'), shown: has('skipped'), text: '−' },
      { dot: 'optional', label: tr('Optional'), shown: has('optional') },
      { dot: 'all', label: tr('Used twice'), shown: cells.some((c) => c.used), text: '2' },
      { dot: 'none', label: tr('Extra use'), shown: cells.some((c) => c.plus), plus: true },
    ];
    return all.filter((l) => l.shown);
  });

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

  protected slotLabel(s: Slot): string {
    const done = doneText([s.med]);
    const open = s.day < this.store.today() ? tr('not logged') : tr('not {0} yet', done);
    const had = isPartial(s) ? tr('partly {0}', done) : done;
    const status = s.status === 'open' ? open : s.status === 'taken' ? had : tr(s.status);
    return `${callName(s.med)}, ${longDay(s.day)}, ${tr(MOMENT_LABEL[s.moment]).toLowerCase()}: ${status}`;
  }

  protected go(weeks: 1 | -1): void {
    this.offset.update((n) => n + weeks);
  }
}
