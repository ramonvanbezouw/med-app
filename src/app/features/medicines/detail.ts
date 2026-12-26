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
  stacks,
  useBy,
  useByText,
} from '../../core/packs';
import {
  amountText,
  describeUse,
  latestPlan,
  logText,
  num,
  resumed,
  stepIndex,
  stepsLength,
  unitOf,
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
import { PackSheet, packPlace } from './pack-sheet';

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
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './detail.html',
  styleUrl: './detail.css',
})
export class DetailPage {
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
    const amount = (i: number) => {
      const n =
        plan.steps[i]?.amount ?? (plan.keepLast ? plan.steps[plan.steps.length - 1].amount : 0);
      return n > 0 ? `${num(n)} ${unitOf(med, n)}` : 'none';
    };
    const i = stepIndex(plan, day < 0 ? plan.start : today);
    const nextIn = stepsLength(plan.steps.slice(0, i + 1)) - Math.max(day, 0);
    const next = addDays(day < 0 ? plan.start : today, nextIn);
    const last = i === plan.steps.length - 1;
    const now =
      day < 0 ? `Starts ${shortDay(plan.start, today)} with ${amount(i)}.` : `Today ${amount(i)}.`;
    const from = nextIn === 1 && day >= 0 ? 'From tomorrow' : `From ${shortDay(next, today)}`;
    return {
      steps: plan.steps,
      day,
      count: day < 0 ? `${total} days` : `Day ${day + 1} of ${total}`,
      start: shortDay(plan.start, today),
      end: shortDay(addDays(plan.start, total - 1), today),
      text:
        last && plan.keepLast
          ? `${now} It stays at this dose.`
          : `${now} ${from}, ${amount(i + 1)}.`,
    };
  });

  /** The repeating pattern of an alternating plan in words. */
  protected readonly pattern = computed(() => {
    const med = this.med();
    if (!med || latestPlan(med).kind !== 'alternating') return '';
    return latestPlan(med)
      .steps.map((s) => {
        const what = s.amount > 0 ? amountText(med, s.amount).toLowerCase() : 'none';
        return `${what} for ${s.days} ${s.days === 1 ? 'day' : 'days'}`;
      })
      .join(', then ');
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

  protected readonly place = packPlace;
  protected readonly openedText = (p: Pack) =>
    p.opened ? `Opened ${shortDay(p.opened, this.store.today())}` : '';
  protected readonly expiry = (p: Pack) => (useBy(p) ? `Use by ${useByText(p, true)}` : 'No date');
  protected readonly urgent = (p: Pack) => needsAttention(p, this.store.today());

  protected when(l: Log): string {
    const day = relativeDay(l.day, this.store.today());
    return `${day}, ${l.moment ? MOMENT_LABEL[l.moment].toLowerCase() : 'extra'}`;
  }

  protected what(l: Log): string {
    if (l.status === 'skipped') return 'Skipped';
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
    if (await this.store.removeLog(log.id))
      this.toast.show('Removed', () => void this.store.putLog(log));
  }

  protected async toggleStopped(): Promise<void> {
    const med = this.med()!;
    const today = this.store.today();
    const next = med.stopped ? resumed(med, today) : { ...med, stopped: today };
    if (!(await this.store.saveMed(next))) return;
    this.toast.show(
      med.stopped ? 'In use again' : `${callName(med)} stopped`,
      () => void this.store.saveMed(med),
    );
  }

  protected async remove(): Promise<void> {
    const med = this.med()!;
    const yes = await this.confirm().ask(
      `Delete ${callName(med)} with its packages and everything you logged? This can't be undone.`,
      'Delete',
    );
    if (yes && (await this.store.deleteMed(med.id)))
      void this.router.navigate(['/medicines'], { replaceUrl: true });
  }
}
