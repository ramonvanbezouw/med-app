import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { Called } from '../../shared/called';
import { Router, RouterLink } from '@angular/router';
import { addDays, daysBetween, relativeDay, shortDay } from '../../core/days';
import { Logger } from '../../core/logger';
import { onBody } from '../../core/med-types';
import { Log, MOMENT_LABEL, Pack, timeOf, callName } from '../../core/models';
import {
  byInUse,
  lastAdded,
  needsAttention,
  newPack,
  placeText,
  stacks,
  useBy,
  useByText,
} from '../../core/packs';
import {
  amountText,
  describeUse,
  latestPlan,
  logText,
  resumed,
  capital,
  daysText,
  stepIndex,
  stepRhythm,
  stepStart,
  stepWhat,
  stepsLength,
} from '../../core/schedule';
import { Store } from '../../core/store';
import { ToastService } from '../../core/toast';
import { BodyFigure } from '../../shared/body-figure';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { Icon } from '../../shared/icon';
import { LevelGauge } from '../../shared/level';
import { MedIcon } from '../../shared/med-icon';
import { Stairs } from '../../shared/stairs';
import { Times } from '../../shared/times';
import { History } from './history';
import { PackSheet } from './pack-sheet';
import { count, tr } from '../../core/i18n';

@Component({
  selector: 'app-detail',
  imports: [
    RouterLink,
    Icon,
    MedIcon,
    LevelGauge,
    BodyFigure,
    Stairs,
    PackSheet,
    ConfirmDialog,
    Called,
    Times,
    History,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './detail.html',
  styleUrl: './detail.css',
})
export class DetailPage {
  protected readonly tr = tr;
  protected readonly store = inject(Store);
  protected readonly logger = inject(Logger);
  protected readonly timeOf = timeOf;
  protected readonly onBody = onBody;
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly confirm = viewChild.required(ConfirmDialog);

  readonly id = input.required<string>();
  protected readonly med = computed(() => this.store.med(this.id()));
  protected readonly plan = computed(() => {
    const m = this.med();
    return m ? describeUse(m, this.store.today()) : '';
  });

  /** The staircase of a taper, until it's over. */
  protected readonly taper = computed(() => {
    const med = this.med();
    if (!med || med.stopped) return null;
    const plan = latestPlan(med);
    const total = stepsLength(plan.steps);
    const today = this.store.today();
    const day = daysBetween(plan.start, today);
    if (plan.kind !== 'taper' || day >= total) return null;
    const at = stepIndex(plan, today);
    return {
      plan,
      day,
      count: at < 0 ? daysText(total) : tr('Step {0} of {1}', at + 1, plan.steps.length),
      steps: plan.steps.map((s, i) => {
        const from = stepStart(plan, i);
        const last = i === plan.steps.length - 1;
        const end = shortDay(addDays(from, s.days - 1), addDays(from, s.days - 1));
        return {
          rhythm: capital(stepRhythm(s)),
          what: stepWhat(med, plan, s),
          now: i === at,
          past: i < at,
          when:
            last && plan.keepLast
              ? tr('From {0}', shortDay(from, from))
              : i === at
                ? tr('Until {0}', end)
                : tr('{0} to {1}', shortDay(from, from), end),
        };
      }),
    };
  });

  /** The repeating pattern of an alternating plan in words. */
  protected readonly pattern = computed(() => {
    const med = this.med();
    if (!med || latestPlan(med).kind !== 'alternating') return '';
    return latestPlan(med)
      .steps.map((s) => {
        const what = s.amount > 0 ? amountText(med, s.amount).toLowerCase() : tr('none');
        return tr('{0} for {1}', what, count(s.days, 'day', 'days'));
      })
      .join(`, ${tr('then')} `);
  });

  /** How often each body part was used in the last seven days. */
  protected readonly where = computed(() => {
    const since = addDays(this.store.today(), -6);
    const counts = new Map<string, number>();
    for (const l of this.logs())
      if (l.day >= since) for (const s of l.spots) counts.set(s, (counts.get(s) ?? 0) + 1);
    return counts;
  });

  protected readonly packs = computed(() =>
    this.store
      .packsOf(this.id())
      .filter((p) => !p.trashed)
      .sort(byInUse),
  );
  protected readonly stacks = computed(() => stacks(this.packs()));
  protected readonly open = signal<{ pack: Pack; isNew: boolean } | null>(null);

  protected readonly logs = computed(() => this.store.logsOf(this.id()));
  protected readonly shown = signal(5);
  protected readonly latest = computed(() => this.logs().slice(0, this.shown()));

  protected readonly placeText = placeText;
  protected readonly openedText = (p: Pack) =>
    p.opened ? tr('Opened {0}', shortDay(p.opened, this.store.today())) : '';
  protected readonly expiry = (p: Pack) =>
    useBy(p) ? tr('Use by {0}', useByText(p, true)) : tr('No date');
  protected readonly urgent = (p: Pack) => needsAttention(p, this.store.today());

  protected when(l: Log): string {
    const day = relativeDay(l.day, this.store.today());
    return `${day}, ${l.moment ? tr(MOMENT_LABEL[l.moment]).toLowerCase() : tr('extra')}`;
  }

  protected what(l: Log): string {
    if (l.status === 'skipped') return tr('Skipped');
    return logText(this.med()!, l);
  }

  protected add(): void {
    this.open.set({
      pack: newPack(this.id(), lastAdded(this.store.packsOf(this.id()))),
      isNew: true,
    });
  }

  protected async savePacks(packs: Pack[]): Promise<void> {
    if (await this.store.savePacks(packs)) this.open.set(null);
  }

  protected async removePack(pack: Pack): Promise<void> {
    if (await this.store.deletePack(pack.id)) this.open.set(null);
  }

  protected async removeLog(log: Log): Promise<void> {
    await this.logger.remove(log);
  }

  protected async toggleStopped(): Promise<void> {
    const med = this.med()!;
    const today = this.store.today();
    const next = med.stopped ? resumed(med, today) : { ...med, stopped: today };
    if (!(await this.store.saveMed(next))) return;
    this.toast.show(
      med.stopped ? tr('In use again') : tr('{0} stopped', callName(med)),
      () => void this.store.saveMed(med),
    );
  }

  protected async remove(): Promise<void> {
    const med = this.med()!;
    const yes = await this.confirm().ask(
      tr(
        "Delete {0} with its packages and everything you logged? This can't be undone.",
        callName(med),
      ),
      tr('Delete'),
    );
    if (yes && (await this.store.deleteMed(med.id)))
      void this.router.navigate(['/medicines'], { replaceUrl: true });
  }
}
