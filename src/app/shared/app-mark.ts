import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';
import { BELLY, HAND } from './bear-shape';

/** The Smeerbeer logo in the colors of the theme: a bear with a hand on its belly. */
@Component({
  selector: 'app-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      aria-hidden="true"
      [class.round]="round()"
      [attr.viewBox]="round() ? '-65 -65 130 130' : '-54 -54 108 108'"
      [attr.width]="size()"
      [attr.height]="size()"
    >
      <g transform="translate(5.982 -8.979) scale(1.06)">
        <path [attr.d]="belly" />
        <path class="tile" [attr.d]="hand" />
        <g transform="translate(-1 -9) rotate(-9) scale(1.3)">
          <ellipse class="neck" rx="19.5" ry="16" />
          <circle cx="-15.5" cy="-11.5" r="7.8" />
          <circle cx="15.5" cy="-11.5" r="7.8" />
          <ellipse rx="19.5" ry="16" />
          <circle class="tile" cx="-7.5" cy="-4.2" r="2.2" />
          <circle class="tile" cx="7.5" cy="-4.2" r="2.2" />
          <ellipse class="tile" cy="1.5" rx="4.8" ry="3.5" />
          <path class="mouth" d="M-3.8 9.3Q1.8 11.7 6.3 7.6" />
        </g>
      </g>
    </svg>
  `,
  styles: `
    svg {
      display: block;
      border-radius: 25%;
      background: var(--logo);
      fill: var(--on-logo);
    }
    .round {
      border-radius: 50%;
    }
    .tile {
      fill: var(--logo);
    }
    .neck {
      stroke: var(--logo);
      stroke-width: 5.23;
    }
    .mouth {
      fill: none;
      stroke: var(--logo);
      stroke-width: 1.9;
      stroke-linecap: round;
    }
  `,
})
export class AppMark {
  readonly size = input(104);
  /** A circle with more room around the bear, like the icon on an Android home screen. */
  readonly round = input(false, { transform: booleanAttribute });
  protected readonly belly = BELLY;
  protected readonly hand = HAND;
}
