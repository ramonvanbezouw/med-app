import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type IconName =
  | 'today'
  | 'week'
  | 'meds'
  | 'inventory'
  | 'gear'
  | 'sort'
  | 'handle'
  | 'back'
  | 'next'
  | 'up'
  | 'down'
  | 'plus'
  | 'minus'
  | 'check'
  | 'close';

/** Line icons for the interface itself. Always decorative: the control carries the label. */
@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      [attr.width]="size()"
      [attr.height]="size()"
      [attr.stroke-width]="weight()"
    >
      @switch (name()) {
        @case ('today') {
          <circle cx="12" cy="12" r="8.6" />
          <path d="M8.2 12.3L10.9 15L15.9 9.6" />
        }
        @case ('week') {
          <rect x="3.8" y="5" width="16.4" height="15" rx="3.2" />
          <path d="M3.8 10H20.2M8 3V6.6M16 3V6.6" />
          <path stroke-width="2.3" d="M8 13.2h0M12 13.2h0M16 13.2h0M8 16.8h0M12 16.8h0M16 16.8h0" />
        }
        @case ('meds') {
          <g transform="rotate(-45 12 12)">
            <rect x="3" y="7.8" width="18" height="8.4" rx="4.2" />
            <path d="M12 7.8V16.2" />
          </g>
        }
        @case ('inventory') {
          <rect x="3" y="4.5" width="18" height="5" rx="1.8" />
          <path d="M4.8 9.5V16.5A3 3 0 0 0 7.8 19.5H16.2A3 3 0 0 0 19.2 16.5V9.5M10 13.3H14" />
        }
        @case ('gear') {
          <path
            d="M10.4 5.3L10.7 2.8L13.3 2.8L13.6 5.3L15.6 6.1L17.6 4.6L19.4 6.4L17.9 8.4L18.7 10.4L21.2 10.7L21.2 13.3L18.7 13.6L17.9 15.6L19.4 17.6L17.6 19.4L15.6 17.9L13.6 18.7L13.3 21.2L10.7 21.2L10.4 18.7L8.4 17.9L6.4 19.4L4.6 17.6L6.1 15.6L5.3 13.6L2.8 13.3L2.8 10.7L5.3 10.4L6.1 8.4L4.6 6.4L6.4 4.6L8.4 6.1Z"
          />
          <circle cx="12" cy="12" r="2.9" />
        }
        @case ('sort') {
          <path d="M8 19V5M4.5 8.5L8 5L11.5 8.5M16 5V19M12.5 15.5L16 19L19.5 15.5" />
        }
        @case ('handle') {
          <path d="M5 9H19M5 15H19" />
        }
        @case ('back') {
          <path d="M14.5 5.5L8 12L14.5 18.5" />
        }
        @case ('next') {
          <path d="M9.5 5.5L16 12L9.5 18.5" />
        }
        @case ('up') {
          <path d="M5.5 15L12 8.5L18.5 15" />
        }
        @case ('down') {
          <path d="M5.5 9L12 15.5L18.5 9" />
        }
        @case ('plus') {
          <path d="M12 5V19M5 12H19" />
        }
        @case ('minus') {
          <path d="M5 12H19" />
        }
        @case ('check') {
          <path d="M5.5 12.5L10.2 17L18.5 7.5" />
        }
        @case ('close') {
          <path d="M6 6L18 18M18 6L6 18" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-grid;
      flex: none;
    }
    svg {
      display: block;
    }
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input(24);
  readonly weight = input(1.8);
}
