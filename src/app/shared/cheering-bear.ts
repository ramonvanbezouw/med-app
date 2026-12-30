import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { BELLY, HAND } from './bear-shape';

/** How long the bear stays, and how long leaving takes, in milliseconds. */
const STAY = 2900;
const LEAVE = 450;

/**
 * The bear of the logo with a line below it. It rubs its belly and leaves by itself, or on a tap.
 * The undo toast and the tabs stay in reach. With reduced motion it stands still.
 */
@Component({
  selector: 'app-cheering-bear',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" [class.bye]="leaving()" (click)="leave()">
      <svg viewBox="-54 -54 108 108" aria-hidden="true">
        <clipPath id="cheer-disc"><circle r="54" /></clipPath>
        <circle class="disc tile" r="54" />
        <g clip-path="url(#cheer-disc)">
          <g class="body">
            <g transform="translate(4 -4) scale(0.9)">
              <path class="bear" [attr.d]="belly" />
              <path class="hand tile" [attr.d]="hand" />
              <g transform="translate(-1 -9)">
                <g class="head">
                  <g transform="rotate(-9) scale(1.3)">
                    <ellipse class="bear neck" rx="19.5" ry="16" />
                    <circle class="bear" cx="-15.5" cy="-11.5" r="7.8" />
                    <circle class="bear" cx="15.5" cy="-11.5" r="7.8" />
                    <ellipse class="bear" rx="19.5" ry="16" />
                    <g class="eyes tile">
                      <circle cx="-7.5" cy="-4.2" r="2.2" />
                      <circle cx="7.5" cy="-4.2" r="2.2" />
                    </g>
                    <path
                      class="line shut"
                      d="M-10.3 -3.3Q-7.5 -6.7 -4.7 -3.3M4.7 -3.3Q7.5 -6.7 10.3 -3.3"
                    />
                    <ellipse class="tile" cy="1.5" rx="4.8" ry="3.5" />
                    <path class="line" d="M-3.8 9.3Q1.8 11.7 6.3 7.6" />
                  </g>
                </g>
              </g>
            </g>
          </g>
        </g>
      </svg>
      <span role="status">{{ text() }}</span>
    </button>
  `,
  styles: `
    button {
      position: fixed;
      z-index: 4;
      inset: 0 0 var(--tabs);
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 20px;
      /* Leaves room for the toast. */
      padding: 0 24px 64px;
      border: 0;
      background: color-mix(in srgb, var(--bg) 92%, transparent);
      color: var(--ink);
      font-size: 32px;
      font-weight: 600;
      line-height: 1.1;
      letter-spacing: -0.01em;
      text-wrap: balance;
      animation: fade 0.2s ease-out backwards;
    }
    svg {
      flex: none;
      width: min(240px, 58vw, 38vh);
      overflow: visible;
    }
    /* The colors of the logo, the same in light and dark. */
    .tile {
      fill: var(--logo);
    }
    .bear {
      fill: var(--on-logo);
    }
    .neck {
      stroke: var(--logo);
      stroke-width: 5.23;
    }
    .line {
      fill: none;
      stroke: var(--logo);
      stroke-width: 1.9;
      stroke-linecap: round;
    }
    .shut {
      opacity: 0;
    }
    .disc {
      animation: grow 0.38s cubic-bezier(0.2, 1.5, 0.4, 1) backwards;
    }
    .body {
      animation: rise 0.5s 0.12s cubic-bezier(0.2, 1.35, 0.4, 1) backwards;
    }
    span {
      animation: say 0.3s 0.38s cubic-bezier(0.2, 1.5, 0.4, 1) backwards;
    }
    .hand {
      animation: rub 0.8s 0.65s ease-in-out 2;
    }
    .head {
      animation: nod 0.8s 0.65s ease-in-out 2;
    }
    .eyes {
      animation: hide 1.6s 0.7s step-end;
    }
    .shut {
      animation: show 1.6s 0.7s step-end;
    }
    .bye {
      animation: leave 0.3s 0.15s ease-in both;
    }
    .bye .body {
      animation: sink 0.3s ease-in both;
    }
    @keyframes fade {
      from {
        opacity: 0;
      }
    }
    @keyframes leave {
      to {
        opacity: 0;
      }
    }
    @keyframes grow {
      from {
        transform: scale(0);
      }
    }
    @keyframes rise {
      from {
        transform: translateY(115px);
      }
    }
    @keyframes sink {
      to {
        transform: translateY(115px);
      }
    }
    @keyframes say {
      from {
        opacity: 0;
        transform: scale(0.6);
      }
    }
    /* Small circles, turning around the elbow. */
    @keyframes rub {
      0%,
      100% {
        transform: translate(34px, 22px) rotate(0) translate(-34px, -22px);
      }
      25% {
        transform: translate(31.5px, 22px) rotate(4deg) translate(-34px, -22px);
      }
      50% {
        transform: translate(35.5px, 22px) rotate(1deg) translate(-34px, -22px);
      }
      75% {
        transform: translate(36px, 22px) rotate(-4deg) translate(-34px, -22px);
      }
    }
    @keyframes nod {
      50% {
        transform: rotate(3.5deg);
      }
    }
    @keyframes hide {
      from {
        opacity: 0;
      }
    }
    @keyframes show {
      from {
        opacity: 1;
      }
    }
  `,
})
export class CheeringBear {
  readonly text = input.required<string>();
  readonly closed = output<void>();
  protected readonly belly = BELLY;
  protected readonly hand = HAND;
  protected readonly leaving = signal(false);
  private timer = setTimeout(() => this.leave(), STAY);

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected leave(): void {
    if (this.leaving()) return;
    this.leaving.set(true);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.closed.emit(), LEAVE);
  }
}
