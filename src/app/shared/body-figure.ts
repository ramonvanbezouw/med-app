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
import { isLight, textOn } from './colors';

/** Room for a number next to a narrow area, in pixels. */
const BESIDE = 30;

let nextId = 0;

/**
 * The body, with the back of the torso beside it. With `picked` it is a set of toggles;
 * with `counts` it is a picture of how often each area was used.
 */
@Component({
  selector: 'app-body-figure',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="frame"
      [class.heatmap]="!picked()"
      [class.pale]="pale()"
      [style.--c]="color()"
      [style.--on]="onColor()"
      [style.width.px]="width()"
      [style.height.px]="height()"
    >
      <svg
        aria-hidden="true"
        [attr.viewBox]="viewBox"
        [attr.width]="width()"
        [attr.height]="height()"
      >
        <defs>
          <clipPath [attr.id]="uid + 'f'"><path [attr.d]="body" /></clipPath>
          <clipPath [attr.id]="uid + 'h'"><path [attr.d]="head" /></clipPath>
          <clipPath [attr.id]="uid + 'b'"><path [attr.d]="back" /></clipPath>
        </defs>
        @for (side of sides; track side.id) {
          <g [attr.transform]="'translate(' + side.x + ' 0)'">
            <g [attr.clip-path]="'url(#' + uid + side.id + ')'">
              @for (a of side.areas; track a.name) {
                <path class="area" [attr.d]="a.path" />
              }
              <!-- On top, so that no neighbor covers their edge. -->
              @for (a of side.areas; track a.name) {
                @if (filled(a.name)) {
                  <path class="area on" [style.--heat]="heat(a.name)" [attr.d]="a.path" />
                }
                @if (pale() && filled(a.name)) {
                  <clipPath [attr.id]="uid + a.name.replaceAll(' ', '')">
                    <path [attr.d]="a.path" />
                  </clipPath>
                  <!-- The part of the body's own outline along this area. -->
                  <g [attr.clip-path]="'url(#' + uid + a.name.replaceAll(' ', '') + ')'">
                    <path class="edge" [attr.d]="side.outline" />
                    @if (a.name === 'Neck') {
                      <path class="edge" [attr.d]="head" />
                    }
                  </g>
                }
              }
            </g>
          </g>
        }
        <!-- Last, in front of the neck. -->
        <g [attr.transform]="'translate(' + frontX + ' 0)'">
          <path
            class="area"
            [class.on]="filled('Head')"
            [style.--heat]="heat('Head')"
            [attr.d]="head"
            [attr.clip-path]="'url(#' + uid + 'h)'"
          />
        </g>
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
          [style.top.px]="51 * scale() - 24"
        >
          Back
        </span>
        @for (c of labels(); track c.name) {
          <span
            class="count"
            [class.beside]="c.thin"
            [class.left]="c.left"
            [class.faint]="c.faint"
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
      --body: var(--shell);
      position: relative;
      margin: 0 auto;
    }
    /* Fainter, so that a pale color stands out in a few steps. */
    .heatmap {
      --body: var(--shell-faint);
    }
    svg {
      position: absolute;
      inset: 0;
      display: block;
    }
    .area {
      fill: var(--body);
      stroke: var(--card);
      stroke-width: 1.3;
    }
    /* White would look like a hole in the body. */
    .pale .area.on,
    .edge {
      stroke: color-mix(in srgb, var(--c) 40%, var(--ink));
      stroke-width: 2;
    }
    .edge {
      fill: none;
    }
    .area.on {
      fill: var(--c);
    }
    .heatmap .area.on {
      fill: color-mix(in srgb, var(--c) var(--heat), var(--body));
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
      color: var(--on);
    }
    .count {
      position: absolute;
      display: grid;
      place-items: center;
      color: var(--on);
      font-size: 12px;
      font-weight: 700;
    }
    .count.faint {
      color: var(--ink);
    }
    .count.beside {
      justify-items: start;
      color: var(--ink);
    }
    .count.beside.left {
      justify-items: end;
    }
  `,
})
export class BodyFigure {
  readonly picked = input<readonly string[] | null>(null);
  readonly counts = input<ReadonlyMap<string, number>>(new Map());
  /** Of the filled areas, as #RRGGBB: the lid in the medicine's icon. */
  readonly color = input.required<string>();
  readonly scale = input(1.22);
  readonly toggled = output<string>();

  protected readonly uid = `body${nextId++}`;
  protected readonly areas = BODY_AREAS;
  protected readonly sides: { id: string; x: number; outline: string; areas: BodyArea[] }[] = [
    {
      id: 'f',
      x: FRONT_X,
      outline: BODY_OUTLINE,
      areas: BODY_AREAS.filter((a) => !a.back && a.name !== 'Head'),
    },
    { id: 'b', x: BACK_X, outline: BACK_OUTLINE, areas: BODY_AREAS.filter((a) => a.back) },
  ];
  protected readonly head = HEAD_OUTLINE;
  protected readonly body = BODY_OUTLINE;
  protected readonly back = BACK_OUTLINE;
  protected readonly frontX = FRONT_X;
  protected readonly backX = BACK_X;
  protected readonly viewBox = `0 0 ${BODY_WIDTH} ${BODY_HEIGHT}`;
  /** Areas with room for their own name. */
  protected readonly named = ['Chest', 'Belly', 'Upper back', 'Lower back'];
  protected readonly width = computed(() => BODY_WIDTH * this.scale());
  protected readonly height = computed(() => BODY_HEIGHT * this.scale());

  protected readonly pale = computed(() => isLight(this.color()));
  protected readonly onColor = computed(() => textOn(this.color()));

  protected filled(name: string): boolean {
    return this.picked()?.includes(name) ?? this.counts().has(name);
  }

  /** The more often an area was used, the stronger its color. A few uses never look like a lot. */
  private readonly most = computed(() => Math.max(3, ...this.counts().values()));
  private share(name: string): number {
    return (this.counts().get(name) ?? 0) / this.most();
  }
  protected heat(name: string): string | null {
    return this.picked() ? null : `${Math.round(45 + 55 * this.share(name))}%`;
  }

  /** Counts sit on the area, or next to it where it is narrow. */
  protected readonly labels = computed(() => {
    const k = this.scale();
    return BODY_AREAS.filter((a) => this.counts().get(a.name)).map((a) => {
      const thin = /(shoulder|upper arm|elbow|forearm|hand|ankle)$/.test(a.name);
      const [x, y, w, h] = a.box;
      const left = a.name.startsWith('Left');
      const middle = (x + w / 2) * k;
      return {
        name: a.name,
        thin,
        left,
        faint: this.share(a.name) < 0.25,
        n: this.counts().get(a.name),
        // Beside the body, longer numbers grow away from it.
        x: !thin ? x * k : left ? middle - 12 - BESIDE : middle + 12,
        y: y * k,
        w: thin ? BESIDE : w * k,
        h: h * k,
      };
    });
  });

  protected readonly summary = computed(() =>
    [...this.counts()].map(([name, n]) => `${name}: ${n} ${n === 1 ? 'time' : 'times'}`).join(', '),
  );
}
