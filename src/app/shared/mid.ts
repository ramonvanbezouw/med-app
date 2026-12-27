import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * A few characters exactly in the middle of the circle around it, which needs a position.
 * Browsers round the place of ordinary text, which is easy to see in a small circle. In an
 * SVG they don't.
 */
@Component({
  selector: 'app-mid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg>
    <text x="50%" y="50%" [attr.dy]="down()">{{ text() }}</text>
  </svg>`,
  styles: `
    :host {
      position: absolute;
      inset: 0;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    text {
      fill: currentColor;
      text-anchor: middle;
    }
  `,
})
export class Mid {
  readonly text = input.required<string | number>();
  /** Half the height of a digit in Rubik. Its minus sign is a little lower. */
  protected readonly down = computed(() => (this.text() === '−' ? '.29em' : '.35em'));
}
