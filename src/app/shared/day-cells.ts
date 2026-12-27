import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { DayCell } from '../core/day-cells';
import { Day } from '../core/days';
import { Look } from '../core/models';
import { Store } from '../core/store';
import { mainColor, textOn } from './colors';
import { Mid } from './mid';

/** The days of one medicine as circles to tap. They are laid out by the grid this is placed in. */
@Component({
  selector: 'app-day-cells',
  imports: [Mid],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--c]': 'color()', '[style.--on]': 'on()' },
  template: `
    @for (c of cells(); track c.day) {
      <button
        type="button"
        class="spot"
        [class.today]="markToday() && c.day === store.today()"
        [disabled]="!c.tappable"
        [attr.aria-label]="c.label"
        (click)="opened.emit(c.day)"
      >
        @if (c.dot) {
          <span
            [class]="'dot ' + c.dot"
            [style.width.px]="c.dot === 'none' ? null : c.size"
            [style.height.px]="c.dot === 'none' ? null : c.size"
          >
            @if (c.text) {
              <app-mid [text]="c.text" />
            }
          </span>
          @if (c.plus) {
            <span class="plus">+{{ c.plus }}</span>
          }
        }
      </button>
    }
  `,
  styles: `
    :host {
      display: contents;
    }
    .spot {
      position: relative;
      height: 44px;
      display: grid;
      place-items: center;
      padding: 0;
      border: 0;
      background: none;
    }
    .spot:disabled {
      color: inherit;
      cursor: default;
    }
    .dot {
      position: relative;
      border: 2px solid var(--soft);
      border-radius: 50%;
      font-size: 13px;
      font-weight: 600;
    }
    .dot.all {
      /* The lighter colors need an edge to stand out on the card. */
      border-color: color-mix(in srgb, var(--c) 55%, var(--ink));
      background: var(--c);
      color: var(--on);
    }
    .dot.part {
      border-color: color-mix(in srgb, var(--c) 55%, var(--ink));
      background: linear-gradient(90deg, var(--c) 50%, transparent 50%);
    }
    .dot.missed {
      border-color: var(--bad);
    }
    .dot.optional {
      border-style: dashed;
    }
    .dot.none {
      width: 8px;
      height: 2px;
      border: 0;
      border-radius: 0;
      background: var(--soft);
    }
    .plus {
      position: absolute;
      top: 0;
      right: 0;
      padding: 0 3px;
      border-radius: 7px;
      background: var(--card);
      font-size: 12px;
      font-weight: 600;
    }
    .spot.today {
      border-radius: 12px;
      background: var(--acc-soft);
    }
  `,
})
export class DayCells {
  protected readonly store = inject(Store);
  readonly cells = input.required<readonly DayCell[]>();
  readonly look = input.required<Look>();
  readonly markToday = input(false);
  readonly opened = output<Day>();

  protected readonly color = computed(() => mainColor(this.look()));
  protected readonly on = computed(() => textOn(this.color()));
}
