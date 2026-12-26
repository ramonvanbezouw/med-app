import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Called } from '../../shared/called';
import { RouterLink } from '@angular/router';
import { longDay } from '../../core/days';
import { Logger } from '../../core/logger';
import { MOMENTS, MOMENT_LABEL, Med, timeOf } from '../../core/models';
import { Slot, doseText, logText } from '../../core/schedule';
import { Store } from '../../core/store';
import { UpdateService } from '../../core/update.service';
import { AppMark } from '../../shared/app-mark';
import { Icon } from '../../shared/icon';
import { MedIcon } from '../../shared/med-icon';

@Component({
  selector: 'app-today',
  imports: [RouterLink, Icon, MedIcon, AppMark, Called],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './today.html',
  styleUrl: './today.css',
})
export class TodayPage {
  protected readonly store = inject(Store);
  protected readonly logger = inject(Logger);
  protected readonly update = inject(UpdateService);

  protected readonly timeOf = timeOf;
  protected readonly date = computed(() => longDay(this.store.today()));
  private readonly slots = computed(() =>
    this.store.meds().flatMap((m) => this.store.slots(m, this.store.today())),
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
  protected readonly left = computed(() => this.count('open'));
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
      .filter((m) => m.extra && !m.stopped)
      .map((med) => ({ med, uses: this.store.extras(med.id, this.store.today()).length })),
  );

  private count(status: Slot['status']): number {
    return this.counted().filter((s) => s.status === status).length;
  }

  protected detail(s: Slot): string {
    if (s.status === 'skipped') return 'Skipped';
    if (s.log?.spots.length) return logText(s.med, s.log, doseText(s));
    return doseText(s) + (s.optional ? ', optional' : '');
  }

  /** Logs a dose, or shows what was logged. It never clears one: that would lose the body parts. */
  protected tap(s: Slot): void {
    if (s.log) this.logger.editRequest.set(s.log);
    else void this.logger.mark(s, 'taken');
  }

  protected log(med: Med): void {
    void this.logger.extra(med, this.store.today());
  }
}
