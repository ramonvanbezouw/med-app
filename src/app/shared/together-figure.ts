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
              <rect [attr.x]="c.x" [attr.width]="stripe + 0.3" height="10" [style.fill]="c.color" />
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
            <clipPath [attr.id]="uid + side.id + 'S'"><path [attr.d]="side.striped" /></clipPath>
            @for (a of side.areas; track a.name) {
              @if (a.split) {
                <path
                  class="split"
                  [attr.d]="a.split"
                  [attr.clip-path]="'url(#' + uid + side.id + 'S)'"
                />
              }
              @if (a.fill) {
                <path
                  class="area on"
                  [class.pale]="a.pale"
                  [style.fill]="a.fill"
                  [style.stroke]="a.pale ? null : a.fill"
                  [attr.d]="a.path"
                />
              }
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
    </svg>
    <ul>
      @for (i of items(); track i.med.id) {
        <li>
          <i [class.pale]="isLight(i.med.look.b)" [style.background]="i.med.look.b"></i>
          <span>
            <b>{{ i.med | called }}</b>
            <span class="soft">{{ text(i.spots) }}</span>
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
    /* A bit over the neighbors, or a hairline would show between two of the same color. */
    .area {
      stroke-width: 1;
    }
    /* A thin line where stripes meet other stripes: each would run on into the next. */
    .split {
      fill: none;
      stroke: var(--card);
      stroke-width: 3.4;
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
  readonly items = input.required<readonly { med: Med; spots: readonly string[] }[]>();

  protected readonly uid = `together${nextId++}`;
  protected readonly text = spotsText;
  protected readonly isLight = isLight;
  protected readonly stripe = STRIPE;
  protected readonly scale = 0.86;
  protected readonly width = BODY_WIDTH;
  protected readonly height = BODY_HEIGHT;
  protected readonly viewBox = `0 0 ${BODY_WIDTH} ${BODY_HEIGHT}`;
  protected readonly body = BODY_OUTLINE;
  protected readonly head = HEAD_OUTLINE;
  protected readonly back = BACK_OUTLINE;

  /** The colors on each used part. */
  private readonly colors = computed(() => {
    const colors = new Map<string, string[]>();
    for (const { med, spots } of this.items())
      for (const s of spots) colors.set(s, [...(colors.get(s) ?? []), med.look.b]);
    return colors;
  });
  protected readonly stripes = computed(() =>
    [...this.colors()]
      .filter(([, colors]) => colors.length > 1)
      .map(([name, colors]) => ({
        id: this.idOf(name) + 'S',
        width: colors.length * STRIPE,
        // The left side mirrors the right one.
        turn: `${name.startsWith('Left') ? 'scale(-1 1) ' : ''}rotate(45)`,
        bands: colors.map((color, i) => ({ color, x: i * STRIPE })),
      })),
  );
  protected readonly sides = computed(() => {
    const areas = BODY_AREAS.map((a) => ({
      ...a,
      id: this.idOf(a.name),
      fill: this.fill(a.name),
      pale: this.colors().get(a.name)?.some(isLight) ?? false,
      stripes: this.stripesOf(a.name),
    }))
      // The same stripes together, and outlined ones last: no neighbor may cover their edge.
      .sort((a, b) => Number(a.pale) - Number(b.pale) || a.stripes.localeCompare(b.stripes));
    /** Adds what is needed for the lines around parts with the same stripes. */
    const withLines = (all: typeof areas) => ({
      striped: this.join(all.filter((a) => a.stripes)),
      areas: all.map((a, i) => ({
        ...a,
        split:
          a.stripes && !a.pale && a.stripes !== all[i - 1]?.stripes
            ? this.join(all.filter((b) => b.stripes === a.stripes))
            : null,
      })),
    });
    const isHead = (a: { name: string }) => a.name === 'Head';
    return [
      {
        id: 'front',
        clip: 'f',
        x: FRONT_X,
        outline: BODY_OUTLINE,
        ...withLines(areas.filter((a) => !a.back && !isHead(a))),
      },
      {
        id: 'back',
        clip: 'b',
        x: BACK_X,
        outline: BACK_OUTLINE,
        ...withLines(areas.filter((a) => a.back)),
      },
      // Last, in front of the neck.
      {
        id: 'head',
        clip: 'h',
        x: FRONT_X,
        outline: HEAD_OUTLINE,
        ...withLines(areas.filter(isHead).map((a) => ({ ...a, path: HEAD_OUTLINE }))),
      },
    ];
  });

  private join(areas: readonly { path: string }[]): string {
    return areas.map((a) => a.path).join('');
  }
  /** What tells the stripes on one part from those on another, or '' without stripes. */
  private stripesOf(name: string): string {
    const colors = this.colors().get(name) ?? [];
    return colors.length > 1 ? colors.join() : '';
  }
  private idOf(name: string): string {
    return name.replaceAll(' ', '');
  }
  private fill(name: string): string | null {
    const colors = this.colors().get(name);
    if (!colors) return null;
    return colors.length > 1 ? `url(#${this.uid}${this.idOf(name)}S)` : colors[0];
  }
}
