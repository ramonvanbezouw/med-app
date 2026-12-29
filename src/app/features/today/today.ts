import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { Called } from '../../shared/called';
import { RouterLink } from '@angular/router';
import { Day, WEEKDAYS, addDays, longDay, relativeDay, weekday } from '../../core/days';
import { Cheer } from '../../core/cheer';
import { Logger } from '../../core/logger';
import { doneText, onBody } from '../../core/med-types';
import { MOMENTS, MOMENT_LABEL, Log, Med, Moment, timeOf } from '../../core/models';
import { Slot, doseText, logText, taperStep } from '../../core/schedule';
import { Store } from '../../core/store';
import { UpdateService } from '../../core/update.service';
import { AppMark } from '../../shared/app-mark';
import { Icon } from '../../shared/icon';
import { MedIcon } from '../../shared/med-icon';
import { TogetherFigure } from '../../shared/together-figure';
import { Swipe } from '../../shared/swipe';
import { DaySheet } from '../log/day-sheet';
import { tr } from '../../core/i18n';

@Component({
  selector: 'app-today',
  imports: [RouterLink, Icon, MedIcon, AppMark, Called, Swipe, DaySheet, TogetherFigure],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './today.html',
  styleUrl: './today.css',
})
export class TodayPage {
  protected readonly tr = tr;
  protected readonly store = inject(Store);
  protected readonly logger = inject(Logger);
  private readonly cheer = inject(Cheer);
  protected readonly update = inject(UpdateService);

  protected readonly timeOf = timeOf;
  private readonly page = viewChild.required(Swipe);
  /** The day in the address, to open one from the week view. */
  readonly asked = input<string>(undefined, { alias: 'day' });
  /** An earlier day to look back at, or null for today, also when midnight passes. */
  private readonly picked = linkedSignal<Day | null>(() => {
    const day = this.asked();
    return day && /^\d{4}-\d\d-\d\d$/.test(day) && day < this.store.today() ? day : null;
  });
  protected readonly day = computed(() => this.picked() ?? this.store.today());
  protected readonly past = computed(() => this.day() < this.store.today());
  protected readonly title = computed(() => {
    const [day, today] = [this.day(), this.store.today()];
    return day < addDays(today, -1) ? tr(WEEKDAYS[weekday(day)]) : relativeDay(day, today);
  });
  protected readonly date = computed(() => longDay(this.day()));
  private readonly slots = computed(() =>
    this.store.meds().flatMap((m) => this.store.slots(m, this.day())),
  );
  protected readonly groups = computed(() =>
    MOMENTS.map((m) => ({
      moment: m,
      label: tr(MOMENT_LABEL[m]),
      slots: this.slots().filter((s) => s.moment === m),
    }))
      .filter((g) => g.slots.length)
      .map((g) => ({ ...g, done: this.outcome(g.slots) })),
  );
  /** Finished moments that are opened again. Another day starts with none. */
  private readonly unfolded = linkedSignal<Day, ReadonlySet<Moment>>({
    source: this.day,
    computation: () => new Set(),
  });
  /** Optional doses are on the list, but don't count. */
  private readonly counted = computed(() => this.slots().filter((s) => !s.optional));
  protected readonly total = computed(() => this.counted().length);
  protected readonly taken = computed(() => this.count('taken'));
  protected readonly doneText = doneText;
  protected readonly left = computed(() => this.count('open') + this.count('missed'));
  protected readonly leftText = computed(() => {
    if (!this.left()) return tr('Nothing left');
    return tr(this.past() ? '{0} not logged' : '{0} to go', this.left());
  });
  /** One block per dose: first what's taken, then skipped, then what's left. */
  protected readonly blocks = computed(() => [
    ...Array(this.taken()).fill('on'),
    ...Array(this.count('skipped')).fill('skipped'),
    ...Array(this.left()).fill(''),
  ]);
  /** Medicines that can be used at any time, at the end of the list. */
  protected readonly quick = computed(() =>
    this.store
      .meds()
      .filter((m) => m.extra && (!m.stopped || this.day() < m.stopped))
      .map((med) => ({ med, uses: this.store.extras(med.id, this.day()) })),
  );

  /** Everything used on the body that day, with all its parts. */
  protected readonly onBodies = computed(() =>
    this.store
      .meds()
      .filter(onBody)
      .map((med) => {
        const logs = this.store.logsOf(med.id).filter((l) => l.day === this.day());
        const counts = new Map<string, number>();
        for (const s of logs.flatMap((l) => l.spots)) counts.set(s, (counts.get(s) ?? 0) + 1);
        return { med, counts };
      })
      .filter((i) => i.counts.size),
  );

  /** The medicine whose uses of the day are listed. */
  protected readonly listed = signal<Med | null>(null);

  /** What happened in a moment once everything in it is logged, or null before that. */
  private outcome(slots: readonly Slot[]): { text: string; taken: number } | null {
    const skipped = slots.filter((s) => s.status === 'skipped').length;
    const had = slots.filter((s) => s.status === 'taken');
    const taken = had.length;
    const word = taken ? doneText(had.map((s) => s.med)) : tr('skipped');
    if (taken + skipped < slots.length) return null;
    if (taken && skipped) return { text: `${taken} ${word}, ${tr('{0} skipped', skipped)}`, taken };
    if (slots.length === 1) return { text: word[0].toUpperCase() + word.slice(1), taken };
    return { text: tr('All {0} {1}', slots.length, word), taken };
  }

  protected isOpen(moment: Moment): boolean {
    return this.unfolded().has(moment);
  }
  protected toggle(moment: Moment): void {
    this.unfolded.update((open) => {
      const next = new Set(open);
      if (!next.delete(moment)) next.add(moment);
      return next;
    });
  }

  private count(status: Slot['status']): number {
    return this.counted().filter((s) => s.status === status).length;
  }

  protected detail(s: Slot): string {
    if (s.status === 'skipped') return tr('Skipped');
    if (s.log?.spots.length) return logText(s.med, s.log, doseText(s));
    const t = taperStep(s.med, s.day);
    const step = !t
      ? ''
      : t.isNew && !this.past()
        ? `, ${tr('step {0} of {1} starts today', t.n, t.of)}`
        : `, ${tr('step {0} of {1}', t.n, t.of)}`;
    const note = s.optional ? tr('optional') : s.status === 'missed' ? tr('missed') : '';
    return doseText(s) + (note && `, ${note}`) + step;
  }

  protected go(days: number): void {
    const day = addDays(this.day(), days);
    this.picked.set(day < this.store.today() ? day : null);
  }

  /** The day before or after, sliding in from its side. There is nothing after today. */
  protected swipe(days: 1 | -1): void {
    if (!this.store.meds().length || (days > 0 && !this.past())) return;
    this.go(days);
    this.page().slideIn(days);
  }

  protected toToday(): void {
    this.picked.set(null);
    this.page().slideIn(1);
  }

  /** Logs a dose, or shows what was logged. It never clears one: that would lose the body parts. */
  protected async tap(s: Slot): Promise<void> {
    if (s.log) return this.logger.editRequest.set(s.log);
    await this.logger.mark(s, 'taken');
    // The last dose of a moment folds away with it, so this is the place to take it back.
    const log = this.slots().find((x) => x.med.id === s.med.id && x.moment === s.moment)?.log;
    const folded = this.groups().some((g) => g.moment === s.moment && g.done);
    if (log && folded) this.logger.offerUndo(s.med, log);
    // Optional doses don't count, and earlier days are only corrections.
    if (log && !s.optional && !this.past() && !this.left()) this.cheer.show();
  }

  /** Shows what was logged: the use itself, or all of them. Without any, there is only logging. */
  protected view(med: Med, uses: readonly Log[]): void {
    if (!uses.length) this.log(med);
    else if (uses.length === 1) this.logger.editRequest.set(uses[0]);
    else this.listed.set(med);
  }

  protected log(med: Med): void {
    void this.logger.extra(med, this.day());
  }
}
