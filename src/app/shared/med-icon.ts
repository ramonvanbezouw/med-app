import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Look, Shape } from '../core/models';
import { isLight, mainColor, textOn } from './colors';

/**
 * Every shape is two plain parts. `b` lies on top, and one of the two reaches half a unit
 * under or over the other so that no seam shows where they meet.
 */
const PARTS: Record<Shape, { a: string; b: string; turn?: string }> = {
  round: {
    a: 'M.5-16H0A16 16 0 0 0 0 16H.5Z',
    b: 'M0-16A16 16 0 0 1 0 16Z',
  },
  oval: {
    a: 'M.5-12H0A19 12 0 0 0 0 12H.5Z',
    b: 'M0-12A19 12 0 0 1 0 12Z',
  },
  capsule: {
    a: 'M.5-9.5H-9.5A9.5 9.5 0 0 0-9.5 9.5H.5Z',
    b: 'M0-9.5H9.5A9.5 9.5 0 0 1 9.5 9.5H0Z',
    turn: 'rotate(-45)',
  },
  caplet: {
    a: 'M.5-10H-14A4 4 0 0 0-18-6V6A4 4 0 0 0-14 10H.5Z',
    b: 'M0-10H14A4 4 0 0 1 18-6V6A4 4 0 0 1 14 10H0Z',
  },
  diamond: {
    a: 'M.5-17.9L0-18Q-1.2-18-2.4-16.8L-16.8-2.4Q-19.2 0-16.8 2.4L-2.4 16.8Q-1.2 18 0 18L.5 17.9Z',
    b: 'M0-18Q1.2-18 2.4-16.8L16.8-2.4Q19.2 0 16.8 2.4L2.4 16.8Q1.2 18 0 18Z',
  },
  drops: {
    a: 'M.5-18.2L0-19L-10.6-2.15A12.5 12.5 0 0 0 0 17H.5Z',
    b: 'M0-19L10.6-2.15A12.5 12.5 0 0 1 0 17Z',
  },
  bottle: {
    a: 'M-7-8H7A4 4 0 0 1 11-4V14A4 4 0 0 1 7 18H-7A4 4 0 0 1-11 14V-4A4 4 0 0 1-7-8Z',
    b: 'M-6-18H6V-7.5H-6Z',
  },
  spray: {
    a: 'M-8.5 1H8.5V14.5A4 4 0 0 1 4.5 18.5H-4.5A4 4 0 0 1-8.5 14.5Z',
    b: 'M-2.8-16.2A2.8 2.8 0 0 1 2.8-16.2L4.4-5.5H9.5A3 3 0 0 1 12.5-2.5V1.5H-12.5V-2.5A3 3 0 0 1-9.5-5.5H-4.4Z',
  },
  inhaler: {
    a: 'M-11-8.5H1A2 2 0 0 1 3-6.5V4H11A2.5 2.5 0 0 1 13.5 6.5V15A2.5 2.5 0 0 1 11 17.5H-9A4 4 0 0 1-13 13.5V-6.5A2 2 0 0 1-11-8.5Z',
    b: 'M-10-15.5A3 3 0 0 1-7-18.5H-3A3 3 0 0 1 0-15.5V-8H-10Z',
  },
  eye: {
    a: 'M-19.5-1.3C-14.5-9-8-13 0-13S14.5-9 19.5-1.3Q20.3 0 19.5 1.3C14.5 9 8 13 0 13S-14.5 9-19.5 1.3Q-20.3 0-19.5-1.3Z',
    b: 'M0-10.5L5.9-1.6A7 7 0 1 1-5.9-1.6Z',
  },
  ear: {
    a: 'M-12.5-6A12.5 12.5 0 0 1 12.5-6C12.5 2.5 6.5 4.5 5.5 11.5A7.2 7.2 0 0 1-8.8 11C-9 6-12.5 1-12.5-6Z',
    b: 'M0-15L5.2-7.1A6.2 6.2 0 1 1-5.2-7.1Z',
  },
  patch: {
    a: 'M-10-16H10A6 6 0 0 1 16-10V10A6 6 0 0 1 10 16H-10A6 6 0 0 1-16 10V-10A6 6 0 0 1-10-16Z',
    b: 'M-6-9.5H6A3.5 3.5 0 0 1 9.5-6V6A3.5 3.5 0 0 1 6 9.5H-6A3.5 3.5 0 0 1-9.5 6V-6A3.5 3.5 0 0 1-6-9.5Z',
  },
  syringe: {
    a: 'M-9-7H8A2.5 2.5 0 0 1 10.5-4.5V4.5A2.5 2.5 0 0 1 8 7H-9Z',
    b: 'M10-1.3H20.5V1.3H10ZM-12-10H-8.5V10H-12V2.4H-16.5V6.5H-20V-6.5H-16.5V-2.4H-12Z',
    turn: 'rotate(-45)',
  },
  brush: {
    a: 'M-15-6H-3Q0-6 1.5-3.5L3 0 1.5 3.5Q0 6-3 6H-15A6 6 0 0 1-15-6Z',
    b: 'M2-1.3H5V-8.5H7.8V-1.3H9.4V-7.5H12.2V-1.3H13.8V-6.5H16.6V-1.3H18.2V-5.5H21V5.5H18.2V1.3H16.6V6.5H13.8V1.3H12.2V7.5H9.4V1.3H7.8V8.5H5V1.3H2Z',
    turn: 'rotate(-45)',
  },
  pick: {
    a: 'M-15.5-6.5Q-5-6 2-2V2Q-5 6-15.5 6.5A4.5 4.5 0 0 1-20 2V-2A4.5 4.5 0 0 1-15.5-6.5Z',
    b: 'M1.5 -2L3.5 -1.5L4 -2.9L6.2 -1.4L6.7 -1.4L7.2 -2.6L9.4 -1.2L9.9 -1.2L10.4 -2.4L12.6 -1.1L13.1 -1.1L13.6 -2.2L15.8 -1L16.3 -.9L16.8 -1.9L19 -.8L21 -.7A.7 .7 0 0 1 21 .7L19 .8L16.8 1.9L16.3 .9L15.8 1L13.6 2.2L13.1 1.1L12.6 1.1L10.4 2.4L9.9 1.2L9.4 1.2L7.2 2.6L6.7 1.4L6.2 1.4L4 2.9L3.5 1.5L1.5 2Z',
    turn: 'rotate(-45)',
  },
  toothbrush: {
    a: 'M-17-1.5H-7Q-3-1.5 0 .7H18.5A2.1 2.1 0 0 1 18.5 4.9H0Q-3 7.1-7 7.1H-17A4.3 4.3 0 0 1-17-1.5Z',
    b: 'M6.5 1.2V-7.5L8.7-6 10.9-7.5 13.1-6 15.3-7.5 17.5-6 19.5-7.5V1.2Z',
    turn: 'rotate(-45)',
  },
  floss: {
    a: 'M-16-4H4V13A4 4 0 0 1 0 17H-12A4 4 0 0 1-16 13Z',
    b: 'M-7.5-9V-12A5.5 5.5 0 0 1-2-17.5H6A6 6 0 0 1 12-11.5C12-6 17.5-5 17.5 1S12 8 12 13A1.5 1.5 0 0 1 9 13C9 7 14.5 6 14.5 1S9-5 9-11.5A3 3 0 0 0 6-14.5H-2A2.5 2.5 0 0 0-4.5-12V-9H1A3 3 0 0 1 4-6V-3.5H-16V-6A3 3 0 0 1-13-9Z',
  },
  tube: {
    a: 'M-11.5-17.5H11.5Q13.4-17.5 13-15.5L9.4 7Q9 9 7 9H-7Q-9 9-9.4 7L-13-15.5Q-13.4-17.5-11.5-17.5Z',
    b: 'M-5.5 8.5H5.5V18H-5.5Z',
  },
  jar: {
    a: 'M-11-6H11A4 4 0 0 1 15-2V11A4 4 0 0 1 11 15H-11A4 4 0 0 1-15 11V-2A4 4 0 0 1-11-6Z',
    b: 'M-11.5-15H11.5V-5.5H-11.5Z',
  },
};

/** A medicine's own icon: a two-color shape, outlined as a whole, on a circle tinted with its main color. */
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
      <circle class="tint" r="24.5" [style.--c]="tint()" />
      @let p = parts();
      <g [attr.transform]="p.turn">
        <!-- Both outlines lie behind both parts, so only the outer edge shows. -->
        <path class="edge" [attr.d]="p.a" />
        <path class="edge" [attr.d]="p.b" />
        <path [attr.d]="p.a" [attr.fill]="look().a" />
        <path [attr.d]="p.b" [attr.fill]="look().b" />
      </g>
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
    /* Half of the stroke lies under the shape. */
    .edge {
      fill: var(--bg);
      stroke: var(--bg);
      stroke-width: 3.2;
      stroke-linejoin: round;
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

  protected readonly parts = computed(() => PARTS[this.look().shape]);
  /** An all-white medicine gets a grey circle, or it would vanish on a white card. */
  protected readonly tint = computed(() => {
    const color = mainColor(this.look());
    return isLight(color) ? '#97A1B3' : color;
  });

  /** One character sits in the middle; two get a half of the shape each. */
  protected readonly chars = computed(() => {
    const { shape, a, b, text, ink } = this.look();
    const turn = PARTS[shape].turn ?? null;
    const on = (...colors: string[]) => ink ?? textOn(...colors);
    const t = [...text];
    if (!t.length) return [];
    const whole = (y: number, size: number, fill: string) => [
      { text: t.join(''), x: 0, y, size, fill, turn },
    ];
    const halves = (dx: number, y: number, size: number) =>
      t.length === 2
        ? [
            { text: t[0], x: -dx, y, size, fill: on(a), turn },
            { text: t[1], x: dx, y, size, fill: on(b), turn },
          ]
        : whole(y, size, on(a, b));
    switch (shape) {
      case 'round':
        return halves(7, 5, 14.5);
      case 'oval':
        return halves(7.8, 4.8, 14);
      case 'capsule':
        return halves(8.2, 4.5, 13);
      case 'caplet':
        return halves(8.4, 5, 14.5);
      case 'diamond':
        return halves(6.2, 4.6, 13);
      case 'drops':
        return halves(5.6, 9, 12.5);
      case 'bottle':
        return whole(t.length > 1 ? 9 : 10, t.length > 1 ? 12 : 15, on(a));
      case 'spray':
        return whole(t.length > 1 ? 13.5 : 14.5, t.length > 1 ? 10.5 : 13.5, on(a));
      case 'inhaler':
        return whole(14.8, t.length > 1 ? 11 : 12.5, on(a));
      case 'eye':
        return whole(t.length > 1 ? 5.6 : 6.4, t.length > 1 ? 9 : 12, on(b));
      case 'ear':
        return whole(t.length > 1 ? -0.8 : 0, t.length > 1 ? 8 : 11, on(b));
      case 'patch':
        return whole(4.6, 13, on(b));
      case 'syringe':
        return whole(4, 11.5, on(a));
      case 'brush':
      case 'pick':
        return whole(3.6, t.length > 1 ? 9 : 10.5, on(a)).map((c) => ({ ...c, x: -8.5 }));
      case 'toothbrush':
        return whole(6, t.length > 1 ? 8 : 9, on(a)).map((c) => ({ ...c, x: -11.5 }));
      case 'floss':
        return whole(t.length > 1 ? 10.5 : 11.5, t.length > 1 ? 11.5 : 14, on(a)).map((c) => ({
          ...c,
          x: -6,
        }));
      case 'tube':
        return whole(1, t.length > 1 ? 11 : 14, on(a));
      case 'jar':
        return whole(9.5, 14, on(a));
    }
  });
}
