import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  BACK_OUTLINE,
  BACK_X,
  BODY_AREAS,
  BODY_OUTLINE,
  FRONT_X,
  HEAD_OUTLINE,
} from './body-shape';

let nextId = 0;

/**
 * A tiny body that shows at a glance where something was used. Only a picture: the names of the
 * body parts are next to it. The back is there only when it was used.
 */
@Component({
  selector: 'app-mini-figure',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[style.--c]': 'color()' },
  template: `
    <svg [attr.viewBox]="view().box" [attr.width]="view().width" [attr.height]="height">
      @for (s of sides(); track s.id) {
        <g [attr.transform]="'translate(' + s.x + ' 0)'">
          <path class="body" [attr.d]="s.outline" />
          @if (!s.back) {
            <path class="body" [class.on]="head()" [attr.d]="headOutline" />
          }
          <clipPath [attr.id]="uid + s.id">
            @for (a of s.areas; track a.name) {
              <path [attr.d]="a.path" />
            }
          </clipPath>
          <!-- With a thick edge, or narrow parts would be too small to see. -->
          <path class="on" [attr.d]="s.outline" [attr.clip-path]="'url(#' + uid + s.id + ')'" />
        </g>
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      flex: none;
      line-height: 0;
    }
    .body {
      fill: var(--shell);
    }
    .on {
      fill: color-mix(in srgb, var(--c) 88%, var(--ink));
      stroke: color-mix(in srgb, var(--c) 88%, var(--ink));
      stroke-width: 14;
    }
    .body.on {
      stroke-width: 0;
    }
  `,
})
export class MiniFigure {
  readonly spots = input.required<readonly string[]>();
  /** As #RRGGBB: the lid in the medicine's icon. */
  readonly color = input.required<string>();

  protected readonly uid = `mini${nextId++}`;
  protected readonly height = 48;
  protected readonly headOutline = HEAD_OUTLINE;
  protected readonly head = computed(() => this.spots().includes('Head'));
  protected readonly sides = computed(() => {
    const used = BODY_AREAS.filter((a) => this.spots().includes(a.name) && a.name !== 'Head');
    const back = used.filter((a) => a.back);
    const front = {
      id: 'f',
      back: false,
      x: FRONT_X,
      outline: BODY_OUTLINE,
      areas: used.filter((a) => !a.back),
    };
    return back.length
      ? [front, { id: 'b', back: true, x: BACK_X, outline: BACK_OUTLINE, areas: back }]
      : [front];
  });
  /** The whole body, or only the half around the used parts when that shows them bigger. */
  protected readonly view = computed(() => {
    const boxes = BODY_AREAS.filter((a) => this.spots().includes(a.name)).map((a) => a.box);
    const [top, bottom] = [
      Math.min(...boxes.map((b) => b[1])),
      Math.max(...boxes.map((b) => b[1] + b[3])),
    ];
    const [left, right] = this.sides().length > 1 ? [-4, 256] : [-4, 164];
    const zoom = bottom - top < 150;
    const tall = zoom ? 185 : 392;
    const y = zoom ? Math.max(-6, Math.min(386 - tall, (top + bottom - tall) / 2)) : -6;
    return {
      box: `${left} ${y} ${right - left} ${tall}`,
      width: (this.height * (right - left)) / tall,
    };
  });
}
