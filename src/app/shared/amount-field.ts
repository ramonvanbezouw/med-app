import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { Med } from '../core/models';
import { unitOf } from '../core/schedule';
import { NumberField } from './number-field';
import { tr } from '../core/i18n';

/** How much was used, in the unit of the medicine. */
@Component({
  selector: 'app-amount-field',
  imports: [NumberField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span>{{ tr('Amount') }}</span>
    <span class="right">
      <app-number-field [label]="tr('Amount')" [by]="by()" [min]="min()" [(value)]="amount" />
      <span class="soft">{{ unit() }}</span>
    </span>
  `,
  styles: `
    :host,
    .right {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    :host {
      font-weight: 500;
    }
    .soft {
      font-weight: 400;
    }
  `,
})
export class AmountField {
  protected readonly tr = tr;
  readonly med = input.required<Med>();
  readonly amount = model.required<number>();
  protected readonly unit = computed(() => unitOf(this.med(), this.amount()));
  protected readonly by = computed(() => (this.med().type === 'pill' ? 0.5 : 1));
  /** Never zero: nothing used means skipped, or not logged. */
  protected readonly min = computed(() => {
    const { type, unit } = this.med();
    return type === 'pill' ? 0.25 : type === 'liquid' && unit === 'ml' ? 0.1 : 1;
  });
}
