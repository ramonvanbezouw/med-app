import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import {
  BACK_OUTLINE,
  BACK_X,
  BODY_AREAS,
  BODY_HEIGHT,
  BODY_OUTLINE,
  BODY_WIDTH,
  BodyArea,
  FRONT_X,
  HEAD_OUTLINE,
} from './body-shape';

let nextId = 0;

/**
 * The body, with the back of the torso beside it. With `picked` it is a set of toggles;
 * with `counts` it is a picture of how often each area was used.
 */
@Component({
  selector: 'app-body-figure',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="frame" [style.width.px]="width()" [style.height.px]="height()">
      <svg
        aria-hidden="true"
        [attr.viewBox]="viewBox"
        [attr.width]="width()"
        [attr.height]="height()"
      >
        <defs>
          <clipPath [attr.id]="uid + 'f'">
            <path [attr.d]="head" />
            <path [attr.d]="body" />
          </clipPath>
          <clipPath [attr.id]="uid + 'b'"><path [attr.d]="back" /></clipPath>
        </defs>
        @for (side of sides; track side.id) {
          <g [attr.transform]="'translate(' + side.x + ' 0)'">
            <g [attr.clip-path]="'url(#' + uid + side.id + ')'">
              @for (a of side.areas; track a.name) {
                <path
                  class="area"
                  [attr.d]="a.path"
                  [class.on]="picked()?.includes(a.name)"
                  [style.--n]="strength(a.name)"
                />
              }
            </g>
          </g>
        }
      </svg>
      @if (picked(); as p) {
        <span class="side" [style.left.px]="21 * scale()" aria-hidden="true">Left</span>
        <span class="side" [style.left.px]="113 * scale()" aria-hidden="true">Right</span>
        @for (a of areas; track a.name) {
          <button
            type="button"
            class="hit"
            [class.on]="p.includes(a.name)"
            [attr.aria-label]="a.name"
            [attr.aria-pressed]="p.includes(a.name)"
            [style.left.px]="a.box[0] * scale()"
            [style.top.px]="a.box[1] * scale()"
            [style.width.px]="a.box[2] * scale()"
            [style.height.px]="a.box[3] * scale()"
            (click)="toggled.emit(a.name)"
          >
            {{ named.includes(a.name) ? a.name : '' }}
          </button>
        }
      } @else {
        <span
          class="side back"
          [style.left.px]="backX * scale()"
          [style.top.px]="50 * scale() - 24"
        >
          Back
        </span>
        @for (c of labels(); track c.name) {
          <span
            class="count"
            [class.beside]="c.thin"
            [style.left.px]="c.x"
            [style.top.px]="c.y"
            [style.width.px]="c.w"
            [style.height.px]="c.h"
            >{{ c.n }}</span
          >
        }
      }
    </div>
    @if (!picked()) {
      <p class="visually-hidden">{{ summary() }}</p>
    }
  `,
  styles: `
    .frame {
      position: relative;
      margin: 0 auto;
    }
    svg {
      position: absolute;
      inset: 0;
      display: block;
    }
    .area {
      fill: color-mix(in srgb, var(--heat) calc(var(--n, 0) * 100%), var(--shell));
      stroke: var(--card);
      stroke-width: 1.3;
    }
    .area.on {
      fill: var(--acc);
    }
    .side {
      position: absolute;
      top: 58px;
      font-size: 14px;
      color: var(--soft);
    }
    .back {
      transform: translateX(-50%);
    }
    .hit {
      position: absolute;
      padding: 0;
      border: 0;
      border-radius: 10px;
      background: none;
      color: var(--ink);
      font-size: 14px;
      font-weight: 500;
    }
    .hit.on {
      color: var(--on-acc);
    }
    .count {
      position: absolute;
      display: grid;
      place-items: center;
      color: var(--on-heat);
      font-size: 13px;
      font-weight: 700;
    }
    .count.beside {
      color: var(--ink);
    }
  `,
})
export class BodyFigure {
  readonly picked = input<readonly string[] | null>(null);
  readonly counts = input<ReadonlyMap<string, number>>(new Map());
  readonly scale = input(1.22);
  readonly toggled = output<string>();

  protected readonly uid = `body${nextId++}`;
  protected readonly areas = BODY_AREAS;
  protected readonly sides: { id: string; x: number; areas: BodyArea[] }[] = [
    { id: 'f', x: FRONT_X, areas: BODY_AREAS.filter((a) => !a.back) },
    { id: 'b', x: BACK_X, areas: BODY_AREAS.filter((a) => a.back) },
  ];
  protected readonly head = HEAD_OUTLINE;
  protected readonly body = BODY_OUTLINE;
  protected readonly back = BACK_OUTLINE;
  protected readonly backX = BACK_X;
  protected readonly viewBox = `0 0 ${BODY_WIDTH} ${BODY_HEIGHT}`;
  /** Areas with room for their own name. */
  protected readonly named = ['Chest', 'Belly', 'Upper back', 'Lower back'];
  protected readonly width = computed(() => BODY_WIDTH * this.scale());
  protected readonly height = computed(() => BODY_HEIGHT * this.scale());

  protected strength(name: string): number {
    const n = this.counts().get(name) ?? 0;
    return n ? Math.min(0.55 + 0.1 * n, 1) : 0;
  }

  /** Counts sit on the area, or next to it where it is narrow. */
  protected readonly labels = computed(() => {
    const k = this.scale();
    return BODY_AREAS.filter((a) => this.counts().get(a.name)).map((a) => {
      const thin = /(upper arm|elbow|forearm|hand|ankle)$/.test(a.name);
      const [x, y, w, h] = a.box;
      const shift = thin ? (a.name.startsWith('Left') ? -19 : 19) : 0;
      return {
        name: a.name,
        thin,
        n: this.counts().get(a.name),
        x: x * k + shift,
        y: y * k,
        w: w * k,
        h: h * k,
      };
    });
  });

  protected readonly summary = computed(() =>
    [...this.counts()].map(([name, n]) => `${name}: ${n} ${n === 1 ? 'time' : 'times'}`).join(', '),
  );
}
