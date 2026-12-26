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
      case 'tube':
        return whole(1, t.length > 1 ? 11 : 14, on(a));
      case 'jar':
        return whole(9.5, 14, on(a));
    }
  });
}
