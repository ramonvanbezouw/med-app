import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { sideOf, sides, spotsText, whereOf } from '../core/med-types';
import { Med } from '../core/models';
import { BodyFigure } from './body-figure';
import { tr } from '../core/i18n';

/** Where a medicine was used: on the body figure, or left, right or both. */
@Component({
  selector: 'app-where-field',
  imports: [BodyFigure],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (options(); as list) {
      <div
        class="sides"
        role="group"
        [attr.aria-label]="tr(sideOf(med()) === 'eye' ? 'Which eye?' : 'Which ear?')"
      >
        @for (o of list; track o.label) {
          <button
            type="button"
            class="chip"
            [attr.aria-pressed]="o.spots.join() === spots().join()"
            (click)="spots.set(o.spots)"
          >
            {{ tr(o.label) }}
          </button>
        }
      </div>
    } @else {
      <app-body-figure [color]="med().look.b" [picked]="spots()" (toggled)="toggle($event)" />
      <p class="picked" aria-live="polite">{{ text() }}</p>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    .sides {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      margin-bottom: 18px;
    }
    .chip {
      min-height: 52px;
      padding: 0 6px;
      border-radius: 26px;
    }
    .picked {
      min-height: 42px;
      margin: 10px 0;
      display: grid;
      place-items: center;
      font-weight: 500;
      text-align: center;
    }
  `,
})
export class WhereField {
  protected readonly tr = tr;
  readonly med = input.required<Med>();
  readonly spots = model.required<string[]>();

  protected readonly sideOf = sideOf;
  protected readonly options = computed(() => {
    const side = sideOf(this.med());
    return side && sides(side);
  });
  protected readonly text = computed(() => spotsText(this.spots()) || tr('Nothing picked yet'));

  /** Adds a spot, or takes it away when it was picked already. A patch is in one place only. */
  protected toggle(name: string): void {
    const now = this.spots();
    if (now.includes(name)) this.spots.set(now.filter((s) => s !== name));
    else this.spots.set(whereOf(this.med()) === 'spot' ? [name] : [...now, name]);
  }
}
