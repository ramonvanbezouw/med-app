import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** The Doosje logo: a solid box with a checkmark. Keep public/favicon.svg the same. */
@Component({
  selector: 'app-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      aria-hidden="true"
      viewBox="-54 -54 108 108"
      [attr.width]="size()"
      [attr.height]="size()"
      style="display: block"
    >
      <rect x="-54" y="-54" width="108" height="108" rx="27" fill="#2F54C8" />
      <g fill="#fff">
        <rect
          x="-34"
          width="34"
          height="34"
          rx="3"
          transform="translate(-2 1.2) matrix(.866 .5 0 1 0 0)"
        />
        <rect width="34" height="34" rx="3" transform="translate(2 1.2) matrix(.866 -.5 0 1 0 0)" />
        <rect
          width="34"
          height="34"
          rx="3"
          transform="translate(0 -2.3) matrix(.866 -.5 -.866 -.5 0 0)"
        />
      </g>
      <path
        d="M8 18L14 25L25 7"
        transform="translate(2 1.2) matrix(.866 -.5 0 1 0 0)"
        fill="none"
        stroke="#2F54C8"
        stroke-width="6"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  `,
})
export class AppMark {
  readonly size = input(104);
}
