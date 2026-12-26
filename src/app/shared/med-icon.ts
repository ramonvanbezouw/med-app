import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Look } from '../core/models';
import { BLACK, isLight, mainColor, mix, textOn } from './colors';

/** A medicine's own icon: a two-color shape on a circle softly tinted with its main color. */
@Component({
  selector: 'app-med-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      viewBox="-25 -25 50 50"
      [attr.width]="size()"
      [attr.height]="size()"
      [attr.role]="label() ? 'img' : null"
      [attr.aria-label]="label() || null"
      [attr.aria-hidden]="label() ? null : 'true'"
    >
      <circle
        class="tint"
        r="24.5"
        [style.--c]="tint()"
        [attr.stroke]="tintEdge()"
        stroke-width="0.6"
      />
      @let l = look();
      @let e = edge();
      @switch (l.shape) {
        @case ('round') {
          <circle r="15" [attr.fill]="l.a" [attr.stroke]="e" />
          <path d="M0-15A15 15 0 0 1 0 15Z" [attr.fill]="l.b" />
        }
        @case ('oval') {
          <g transform="rotate(-18)">
            <ellipse rx="18" ry="11" [attr.fill]="l.a" [attr.stroke]="e" />
            <path d="M0-11A18 11 0 0 1 0 11Z" [attr.fill]="l.b" />
          </g>
        }
        @case ('capsule') {
          <g transform="rotate(-45)">
            <rect
              x="-18.5"
              y="-8.5"
              width="37"
              height="17"
              rx="8.5"
              [attr.fill]="l.a"
              [attr.stroke]="e"
            />
            <path d="M0-8.5H10A8.5 8.5 0 0 1 10 8.5H0Z" [attr.fill]="l.b" />
          </g>
        }
        @case ('caplet') {
          <g transform="rotate(-18)">
            <rect
              x="-18"
              y="-8.5"
              width="36"
              height="17"
              rx="5"
              [attr.fill]="l.a"
              [attr.stroke]="e"
            />
            <path d="M0-8.5H13A5 5 0 0 1 18-3.5V3.5A5 5 0 0 1 13 8.5H0Z" [attr.fill]="l.b" />
          </g>
        }
        @case ('diamond') {
          <rect
            x="-12"
            y="-12"
            width="24"
            height="24"
            rx="5"
            transform="rotate(45)"
            [attr.fill]="l.a"
            [attr.stroke]="e"
          />
          <path
            d="M0-14.9Q1.8-14.9 3.5-13.4L13.4-3.5Q16.4 0 13.4 3.5L3.5 13.4Q1.8 14.9 0 14.9Z"
            [attr.fill]="l.b"
          />
        }
        @case ('drops') {
          <path
            d="M0-18C6.5-9.5 12-3.5 12 4A12 12 0 0 1-12 4C-12-3.5-6.5-9.5 0-18Z"
            [attr.fill]="l.a"
            [attr.stroke]="e"
          />
          <path d="M0-18C6.5-9.5 12-3.5 12 4A12 12 0 0 1 0 16Z" [attr.fill]="l.b" />
        }
        @case ('bottle') {
          <rect x="-6" y="-18" width="12" height="7" rx="2" [attr.fill]="l.b" />
          <path
            d="M-5-10H5Q11-9 11-3V13Q11 17 7 17H-7Q-11 17-11 13V-3Q-11-9-5-10Z"
            [attr.fill]="l.a"
            [attr.stroke]="e"
          />
          <rect x="-8" y="-1" width="16" height="12" rx="2" fill="#fff" [attr.stroke]="e" />
        }
        @case ('tube') {
          <path
            d="M-11-17.5H11L7.5 8H-7.5Z"
            stroke-linejoin="round"
            [attr.fill]="l.a"
            [attr.stroke]="e"
          />
          <rect x="-6.5" y="9.5" width="13" height="8" rx="2" [attr.fill]="l.b" />
          @if (!chars().length) {
            <path d="M-9-13H9" stroke-width="2.5" [attr.stroke]="l.b" />
          }
        }
        @case ('jar') {
          <rect x="-14" y="-13" width="28" height="8" rx="3" [attr.fill]="l.b" />
          <path d="M-13-3H13V9Q13 14 8 14H-8Q-13 14-13 9Z" [attr.fill]="l.a" [attr.stroke]="e" />
        }
      }
      @for (c of chars(); track $index) {
        <text
          text-anchor="middle"
          [attr.x]="c.x"
          [attr.y]="c.y"
          [attr.font-size]="c.size"
          [attr.fill]="c.fill"
          [attr.transform]="c.turn"
        >
          {{ c.text }}
        </text>
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      flex: none;
      line-height: 0;
    }
    svg {
      display: block;
    }
    .tint {
      fill: color-mix(in srgb, var(--c) var(--tint-amount), var(--tint-base));
    }
    text {
      font-weight: 700;
    }
  `,
})
export class MedIcon {
  readonly look = input.required<Look>();
  readonly size = input(44);
  readonly label = input('');

  protected readonly tint = computed(() => mainColor(this.look()));
  /** A white medicine gives a white circle, which needs an edge on a white card. */
  protected readonly tintEdge = computed(() => (isLight(this.tint()) ? '#8C95AC' : null));
  /** A thin outline keeps a white pill visible. */
  protected readonly edge = computed(() => {
    const { a, b } = this.look();
    if (!isLight(a)) return null;
    return isLight(b) ? '#8C95AC' : mix(b, '#182038', 0.6);
  });

  /** One character sits in the middle; two get a half of the shape each. */
  protected readonly chars = computed(() => {
    const { shape, a, b, text, ink } = this.look();
    const on = (...colors: string[]) => ink ?? textOn(...colors);
    const t = [...text];
    if (!t.length) return [];
    const whole = (
      x: number,
      y: number,
      size: number,
      fill: string,
      turn: string | null = null,
    ) => [{ text: t.join(''), x, y, size, fill, turn }];
    const halves = (dx: number, y: number, size: number, turn: string | null = null) =>
      t.length === 2
        ? [
            { text: t[0], x: -dx, y, size, fill: on(a), turn },
            { text: t[1], x: dx, y, size, fill: on(b), turn },
          ]
        : whole(0, y, size, on(a, b), turn);
    switch (shape) {
      case 'round':
        return halves(6, 5, 14);
      case 'oval':
        return halves(7, 4.6, 13, 'rotate(-18)');
      case 'capsule':
        return halves(8, 4.4, 12, 'rotate(-45)');
      case 'caplet':
        return halves(8, 4.4, 12, 'rotate(-18)');
      case 'diamond':
        return halves(5.4, 4.4, 12);
      case 'drops':
        return halves(5.2, 8, 12);
      case 'bottle':
        return whole(0, 9, t.length > 1 ? 10 : 11, ink ?? BLACK);
      case 'tube':
        return whole(0, -1, t.length > 1 ? 10.5 : 12, on(a));
      case 'jar':
        return whole(0, 9.5, 11.5, on(a));
    }
  });
}
