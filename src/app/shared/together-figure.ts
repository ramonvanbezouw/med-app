import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { spotsText } from '../core/med-types';
import { Med } from '../core/models';
import {
  BACK_OUTLINE,
  BACK_X,
  BODY_AREAS,
  BODY_HEIGHT,
  BODY_OUTLINE,
  BODY_WIDTH,
  FRONT_X,
  HEAD_OUTLINE,
} from './body-shape';
import { Called } from './called';
import { isLight } from './colors';

/** Width of one stripe, in the units of the drawing. */
const STRIPE = 5;

let nextId = 0;

/**
 * One body with everything that was used on it, each in its own color. A part with more than one
 * medicine is striped in their colors, mirrored on the left and the right.
 */
/** One stripe per color, side by side, wider for more uses. */
function bandsOf(colors: readonly { color: string; n: number }[]) {
  let end = 0;
  const wide = localStorage.getItem('sketch') !== 'numbers';
  return colors.map(({ color, n }) => {
    const x = end;
    end += STRIPE * (wide ? Math.min(n, 3) : 1);
    return { color, x, end };
  });
}

@Component({
  selector: 'app-together-figure',
  imports: [Called],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      aria-hidden="true"
      [attr.viewBox]="viewBox"
      [attr.width]="width * scale"
      [attr.height]="height * scale"
    >
      <defs>
        <clipPath [attr.id]="uid + 'f'"><path [attr.d]="body" /></clipPath>
        <clipPath [attr.id]="uid + 'h'"><path [attr.d]="head" /></clipPath>
        <clipPath [attr.id]="uid + 'b'"><path [attr.d]="back" /></clipPath>
        @for (s of stripes(); track s.id) {
          <pattern
            [attr.id]="uid + s.id"
            [attr.width]="s.width"
            height="10"
            patternUnits="userSpaceOnUse"
            [attr.patternTransform]="s.turn"
          >
            @for (c of s.bands; track $index) {
              <rect
                [attr.x]="c.x"
                [attr.width]="c.end - c.x + 0.3"
                height="10"
                [style.fill]="c.color"
              />
            }
          </pattern>
        }
      </defs>
      @for (side of sides(); track side.id) {
        <g [attr.transform]="'translate(' + side.x + ' 0)'">
          <g [attr.clip-path]="'url(#' + uid + side.clip + ')'">
            <!-- Under a colored head it would shine through along the neck. -->
            @if (side.id !== 'head' || !side.areas[0].fill) {
              <path class="body" [attr.d]="side.outline" />
            }
            @for (a of side.areas; track a.name) {
              @if (a.fill) {
                <path
                  class="area on"
                  [class.pale]="a.pale"
                  [style.fill]="a.fill"
                  [style.stroke]="a.pale ? null : a.fill"
                  [attr.d]="a.path"
                />
              }
            }
            @for (a of side.areas; track a.name) {
              <path class="line" [attr.d]="a.path" />
            }
            @for (a of side.areas; track a.name) {
              @if (a.pale) {
                <clipPath [attr.id]="uid + a.id"><path [attr.d]="a.path" /></clipPath>
                <path
                  class="edge"
                  [attr.d]="side.outline"
                  [attr.clip-path]="'url(#' + uid + a.id + ')'"
                />
              }
            }
          </g>
        </g>
      }
      @if (sketch) {
        @for (m of marks(); track m.name) {
          <circle [attr.cx]="m.x" [attr.cy]="m.y" r="8" style="fill: var(--card)" />
          <text
            [attr.x]="m.x"
            [attr.y]="m.y + 4.2"
            text-anchor="middle"
            style="fill: var(--ink); font-size: 12px; font-weight: 600"
          >
            {{ m.n }}
          </text>
        }
      }
    </svg>
    <ul>
      @for (i of items(); track i.med.id) {
        <li>
          <i [class.pale]="isLight(i.med.look.b)" [style.background]="i.med.look.b"></i>
          <span>
            <b>{{ i.med | called }}</b>
            @for (l of lines(i.counts); track l) {
              <span class="soft">{{ l }}</span>
            }
          </span>
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: grid;
    }
    svg,
    ul {
      grid-area: 1 / 1;
    }
    .body {
      fill: var(--shell-faint);
    }
    /* Just under the line around it. */
    .area {
      stroke-width: 0.4;
    }
    /* Between all parts, also without anything on them. */
    .line {
      fill: none;
      stroke: var(--card);
      stroke-width: 0.8;
    }
    /* White would look like a hole in the body. */
    .area.pale,
    .edge {
      stroke: color-mix(in srgb, var(--ink) 65%, var(--card));
      stroke-width: 2;
    }
    .edge {
      fill: none;
    }
    /* In the empty corner below the back. A longer list makes the card taller. */
    ul {
      display: grid;
      gap: 12px;
      align-content: start;
      margin: 0;
      padding: 184px 0 0 150px;
      list-style: none;
    }
    li {
      display: flex;
      gap: 10px;
    }
    i {
      flex: none;
      width: 18px;
      height: 18px;
      margin-top: 1px;
      border-radius: 50%;
    }
    i.pale {
      border: 1.5px solid color-mix(in srgb, var(--ink) 65%, var(--card));
    }
    li > span {
      min-width: 0;
      overflow-wrap: break-word;
    }
    b,
    .soft {
      display: block;
      font-size: 14px;
      line-height: 1.3;
    }
    b {
      font-weight: 500;
      font-size: 15px;
    }
  `,
})
export class TogetherFigure {
  readonly items = input.required<readonly { med: Med; counts: ReadonlyMap<string, number> }[]>();

  protected readonly uid = `together${nextId++}`;
  protected readonly isLight = isLight;
  protected readonly scale = 0.86;
  protected readonly width = BODY_WIDTH;
  protected readonly height = BODY_HEIGHT;
  protected readonly viewBox = `0 0 ${BODY_WIDTH} ${BODY_HEIGHT}`;
  protected readonly body = BODY_OUTLINE;
  protected readonly head = HEAD_OUTLINE;
  protected readonly back = BACK_OUTLINE;

  /** The colors on each used part. */
  private readonly colors = computed(() => {
    const colors = new Map<string, { color: string; n: number }[]>();
    for (const { med, counts } of this.items())
      for (const [s, n] of counts)
        colors.set(s, [...(colors.get(s) ?? []), { color: med.look.b, n }]);
    return colors;
  });
  protected readonly stripes = computed(() =>
    [...this.colors()]
      .filter(([, colors]) => colors.length > 1)
      .map(([name, colors]) => ({
        id: this.idOf(name) + 'S',
        width: bandsOf(colors).at(-1)!.end,
        // The left side mirrors the right one.
        turn: `${name.startsWith('Left') ? 'scale(-1 1) ' : ''}rotate(45)`,
        bands: bandsOf(colors),
      })),
  );
  protected readonly sides = computed(() => {
    const areas = BODY_AREAS.map((a) => ({
      ...a,
      id: this.idOf(a.name),
      fill: this.fill(a.name),
      pale:
        this.colors()
          .get(a.name)
          ?.some((c) => isLight(c.color)) ?? false,
    }))
      // Outlined ones last, so that no neighbor covers their edge.
      .sort((a, b) => Number(a.pale) - Number(b.pale));
    const isHead = (a: { name: string }) => a.name === 'Head';
    return [
      {
        id: 'front',
        clip: 'f',
        x: FRONT_X,
        outline: BODY_OUTLINE,
        areas: areas.filter((a) => !a.back && !isHead(a)),
      },
      {
        id: 'back',
        clip: 'b',
        x: BACK_X,
        outline: BACK_OUTLINE,
        areas: areas.filter((a) => a.back),
      },
      // Last, in front of the neck.
      {
        id: 'head',
        clip: 'h',
        x: FRONT_X,
        outline: HEAD_OUTLINE,
        areas: areas.filter(isHead).map((a) => ({ ...a, path: HEAD_OUTLINE })),
      },
    ];
  });

  /** The parts, with those used more than once on lines of their own. */
  protected lines(counts: ReadonlyMap<string, number>): string[] {
    const times = [...new Set(counts.values())].sort((a, b) => b - a);
    return times.map((n) => {
      const text = spotsText([...counts].filter(([, m]) => m === n).map(([s]) => s));
      return times[0] === 1 ? text : `${n}× ${text.toLowerCase()}`;
    });
  }
  protected readonly sketch = localStorage.getItem('sketch') === 'numbers';
  protected readonly marks = computed(() =>
    BODY_AREAS.map((a) => ({
      name: a.name,
      x: a.box[0] + a.box[2] / 2,
      y: a.box[1] + a.box[3] / 2,
      n: (this.colors().get(a.name) ?? []).reduce((sum, c) => sum + c.n, 0),
    })).filter((m) => m.n > 1),
  );
  private idOf(name: string): string {
    return name.replaceAll(' ', '');
  }
  private fill(name: string): string | null {
    const colors = this.colors().get(name);
    if (!colors) return null;
    return colors.length > 1 ? `url(#${this.uid}${this.idOf(name)}S)` : colors[0].color;
  }
}
