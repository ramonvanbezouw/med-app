import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type IconName =
  | 'today'
  | 'week'
  | 'meds'
  | 'inventory'
  | 'gear'
  | 'back'
  | 'next'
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
          <path d="M4 7H13M17 7H20M4 17H7M11 17H20" />
          <circle cx="15" cy="7" r="2" />
          <circle cx="9" cy="17" r="2" />
        }
        @case ('back') {
          <path d="M14.5 5.5L8 12L14.5 18.5" />
        }
        @case ('next') {
          <path d="M9.5 5.5L16 12L9.5 18.5" />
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
