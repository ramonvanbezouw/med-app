import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Plan } from '../core/models';
import { daysText, perWeek, stepRhythm } from '../core/schedule';
import { tr } from '../core/i18n';

/** The steps of a taper as a staircase: one numbered bar per step, as wide as it takes. */
@Component({
  selector: 'app-stairs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stairs" role="img" [attr.aria-label]="label()" [style.height.px]="height()">
      @for (b of bars(); track $index) {
        <span
          [class]="b.state"
          [style.flex-grow]="b.days"
          [style.height.%]="b.share"
          [class.none]="!b.amount"
          >{{ b.text }}</span
        >
      }
    </div>
  `,
  styles: `
    .stairs {
      display: flex;
      align-items: flex-end;
      gap: 4px;
    }
    span {
      flex: 1 1 0;
      min-width: 18px;
      min-height: 22px;
      display: grid;
      place-items: center;
      border-radius: 9px;
      background: var(--shell);
      color: var(--ink);
      font-size: 14px;
      font-weight: 600;
      overflow: hidden;
    }
    .past {
      background: var(--acc-soft);
    }
    .now {
      background: var(--acc);
      color: var(--on-acc);
    }
    .none {
      background: none;
      border: 1px dashed var(--soft);
    }
    .none.now {
      border: 2px solid var(--acc);
      color: var(--ink);
    }
  `,
})
export class Stairs {
  readonly plan = input.required<Pick<Plan, 'doses' | 'steps'>>();
  /** Days since the start; leave out while editing. */
  readonly day = input<number | null>(null);
  readonly height = input(78);

  protected readonly bars = computed(() => {
    const plan = this.plan();
    const now = this.day();
    const max = Math.max(...plan.steps.map((s) => perWeek(plan, s)), 0.001);
    let at = 0;
    return plan.steps.map((s, i) => {
      const last = i === plan.steps.length - 1;
      const state = now === null || now < at ? '' : now >= at + s.days && !last ? 'past' : 'now';
      at += s.days;
      const amount = perWeek(plan, s);
      return { amount, days: s.days, state, share: (amount / max) * 100, text: String(i + 1) };
    });
  });
  protected readonly label = computed(() =>
    this.plan()
      .steps.map((s, i) => tr('Step {0}: {1} for {2}', i + 1, stepRhythm(s), daysText(s.days)))
      .join(', '),
  );
}
