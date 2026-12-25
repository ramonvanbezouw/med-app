import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Step } from '../core/models';
import { num, stepsLength } from '../core/schedule';

/** The steps of a taper as a staircase: one bar per day, or per step when it takes long. */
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
  readonly steps = input.required<readonly Step[]>();
  /** Days since the start; leave out while editing. */
  readonly day = input<number | null>(null);
  readonly height = input(78);

  protected readonly bars = computed(() => {
    const steps = this.steps();
    const now = this.day();
    const max = Math.max(...steps.map((s) => s.amount), 0.001);
    const perDay = stepsLength(steps) <= 12;
    let at = 0;
    return steps.flatMap((s) =>
      Array.from({ length: perDay ? s.days : 1 }, () => {
        const days = perDay ? 1 : s.days;
        const state = now === null || now < at ? '' : now >= at + days ? 'past' : 'now';
        at += days;
        return {
          amount: s.amount,
          days,
          state,
          share: (s.amount / max) * 100,
          text: num(s.amount),
        };
      }),
    );
  });

  protected readonly label = computed(() =>
    this.steps()
      .map((s) => `${num(s.amount)} for ${s.days} ${s.days === 1 ? 'day' : 'days'}`)
      .join(', then '),
  );
}
