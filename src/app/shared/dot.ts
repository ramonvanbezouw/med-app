import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Dot } from '../core/day-cells';
import { Mid } from './mid';

/** What happened on a day, as a circle or a dash. Colored by `--c`, with `--on` for the text. */
@Component({
  selector: 'app-dot',
  imports: [Mid],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'dot()',
    '[style.width.px]': "dot() === 'none' ? null : size()",
    '[style.height.px]': "dot() === 'none' ? null : size()",
  },
  template: `
    @if (text()) {
      <app-mid [text]="text()" />
    }
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      flex: none;
      border: 2px solid var(--soft);
      border-radius: 50%;
      font-size: 13px;
      font-weight: 600;
    }
    :host(.all) {
      /* The lighter colors need an edge to stand out on the card. */
      border-color: color-mix(in srgb, var(--c) 55%, var(--ink));
      background: var(--c);
      color: var(--on);
    }
    :host(.part) {
      border-color: color-mix(in srgb, var(--c) 55%, var(--ink));
      background: linear-gradient(90deg, var(--c) 50%, transparent 50%);
    }
    :host(.missed) {
      border-color: var(--bad);
    }
    :host(.optional) {
      border-style: dashed;
    }
    :host(.none) {
      width: 8px;
      height: 2px;
      border: 0;
      border-radius: 0;
      background: var(--soft);
    }
  `,
})
export class DotMark {
  readonly dot = input.required<Dot>();
  readonly size = input(26);
  readonly text = input('');
}
