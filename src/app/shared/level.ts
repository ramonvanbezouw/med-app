import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LEVEL_LABEL, Level } from '../core/models';
import { tr } from '../core/i18n';

/** Three small blocks showing roughly how much is left in a package. */
@Component({
  selector: 'app-level',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="blocks" aria-hidden="true" [class.low]="level() === 0" [class.big]="big()">
      @for (i of [0, 1, 2]; track i) {
        <i [class.on]="i <= level()"></i>
      }
    </span>
    {{ tr(text[level()]) }}
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: var(--soft);
      font-size: 13px;
      white-space: nowrap;
    }
    :host(.stack) {
      flex-direction: column;
      gap: 7px;
      color: inherit;
      font-size: 14px;
    }
    .blocks {
      --c: var(--acc);
      display: inline-flex;
      gap: 2px;
      /* After the text, so the blocks line up in a list. */
      order: 1;
    }
    :host(.stack) .blocks {
      order: 0;
    }
    .low {
      --c: var(--bad);
    }
    i {
      width: 8px;
      height: 10px;
      border: 1.5px solid var(--c);
      border-radius: 3px;
    }
    .on {
      background: var(--c);
    }
    .big {
      --c: var(--ink);
    }
    .big i {
      width: 14px;
      height: 12px;
    }
  `,
})
export class LevelGauge {
  protected readonly tr = tr;
  readonly level = input.required<Level>();
  readonly big = input(false);
  protected readonly text = LEVEL_LABEL;
}
