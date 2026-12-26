import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { Called } from '../../shared/called';
import { RouterLink } from '@angular/router';
import { Day, WEEKDAYS, addDays, longDay, relativeDay, weekday } from '../../core/days';
import { Logger } from '../../core/logger';
import { MOMENTS, MOMENT_LABEL, Med, timeOf } from '../../core/models';
import { Slot, doseText, logText } from '../../core/schedule';
import { Store } from '../../core/store';
import { UpdateService } from '../../core/update.service';
import { AppMark } from '../../shared/app-mark';
import { Icon } from '../../shared/icon';
import { MedIcon } from '../../shared/med-icon';
import { Swipe } from '../../shared/swipe';

@Component({
  selector: 'app-today',
  imports: [RouterLink, Icon, MedIcon, AppMark, Called, Swipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './today.html',
  styleUrl: './today.css',
})
export class TodayPage {
  protected readonly store = inject(Store);
  protected readonly logger = inject(Logger);
  protected readonly update = inject(UpdateService);

  protected readonly timeOf = timeOf;
  private readonly page = viewChild.required<ElementRef<HTMLElement>>('page');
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
    return day < addDays(today, -1) ? WEEKDAYS[weekday(day)] : relativeDay(day, today);
  });
  protected readonly date = computed(() => longDay(this.day()));
  private readonly slots = computed(() =>
    this.store.meds().flatMap((m) => this.store.slots(m, this.day())),
  );
  protected readonly groups = computed(() =>
    MOMENTS.map((m) => ({
      moment: m,
      label: MOMENT_LABEL[m],
      slots: this.slots().filter((s) => s.moment === m),
    })).filter((g) => g.slots.length),
  );
  /** Optional doses are on the list, but don't count. */
  private readonly counted = computed(() => this.slots().filter((s) => !s.optional));
  protected readonly total = computed(() => this.counted().length);
  protected readonly taken = computed(() => this.count('taken'));
  protected readonly left = computed(() => this.count('open') + this.count('missed'));
  protected readonly leftText = computed(() => {
    if (!this.left()) return 'All done';
    return `${this.left()} ${this.past() ? 'not logged' : 'to go'}`;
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
      .map((med) => ({ med, uses: this.store.extras(med.id, this.day()).length })),
  );

  private count(status: Slot['status']): number {
    return this.counted().filter((s) => s.status === status).length;
  }

  protected detail(s: Slot): string {
    if (s.status === 'skipped') return 'Skipped';
    if (s.log?.spots.length) return logText(s.med, s.log, doseText(s));
    return doseText(s) + (s.optional ? ', optional' : s.status === 'missed' ? ', missed' : '');
  }

  protected go(days: number): void {
    const day = addDays(this.day(), days);
    this.picked.set(day < this.store.today() ? day : null);
  }

  /** The day before or after, sliding in from its side. There is nothing after today. */
  protected swipe(days: 1 | -1): void {
    if (!this.store.meds().length || (days > 0 && !this.past())) return;
    this.go(days);
    // Back to the top, where the title says which day this is.
    scrollTo(0, 0);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.page().nativeElement.animate(
      [{ transform: `translateX(${days * 48}px)`, opacity: 0 }, {}],
      { duration: 180, easing: 'ease-out' },
    );
  }

  /** Logs a dose, or shows what was logged. It never clears one: that would lose the body parts. */
  protected tap(s: Slot): void {
    if (s.log) this.logger.editRequest.set(s.log);
    else void this.logger.mark(s, 'taken');
  }

  protected log(med: Med): void {
    void this.logger.extra(med, this.day());
  }
}
