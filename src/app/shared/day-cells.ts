import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { DayCell } from '../core/day-cells';
import { Day } from '../core/days';
import { Look } from '../core/models';
import { Store } from '../core/store';
import { mainColor, textOn } from './colors';
import { DotMark } from './dot';

/** The days of one medicine as circles to tap. They are laid out by the grid this is placed in. */
@Component({
  selector: 'app-day-cells',
  imports: [DotMark],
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
          <app-dot [dot]="c.dot" [size]="c.size" [text]="c.text" />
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
