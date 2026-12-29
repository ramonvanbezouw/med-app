import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

/** The hand of the logo, on its own so that it can move. */
const HAND =
  'M-14.50 26.21L-14.46 26.60L-14.38 26.92L-14.22 27.31L-14.05 27.59L-13.80 27.89L-13.56 28.11L-13.21 28.35L-12.90 28.49L-11.77 28.91L-10.63 29.28L-9.50 29.61L-8.09 29.97L-6.96 30.21L-5.56 30.46L-2.82 30.81L-2.64 30.89L-2.50 30.98L-2.29 31.25L-2.21 31.48L-2.20 31.78L-2.22 31.98L-2.30 32.19L-2.43 32.37L-2.60 32.51L-2.81 32.60L-3.03 32.63L-4.63 32.49L-6.26 32.27L-8.35 31.89L-10.63 31.34L-11.04 31.30L-11.42 31.33L-11.73 31.39L-12.03 31.50L-12.39 31.69L-12.65 31.88L-12.87 32.10L-13.07 32.35L-13.23 32.62L-13.38 32.98L-13.48 33.44L-13.49 33.92L-13.41 34.39L-13.24 34.83L-12.98 35.23L-12.70 35.53L-12.32 35.81L-11.89 36.01L-10.67 36.34L-9.34 36.64L-8.03 36.90L-6.48 37.14L-5.16 37.31L-3.61 37.46L-0.71 37.60L-0.40 37.72L-0.16 37.95L-0.03 38.17L0.04 38.35L0.06 38.57L0.03 38.79L-0.06 38.99L-0.20 39.16L-0.38 39.29L-0.59 39.37L-1.18 39.39L-2.84 39.32L-5.87 39.05L-6.30 39.11L-6.64 39.22L-7.02 39.42L-7.30 39.63L-7.54 39.90L-7.70 40.14L-7.92 40.66L-7.98 40.94L-8.00 41.29L-7.97 41.57L-7.89 41.93L-7.78 42.19L-7.60 42.49L-7.21 42.91L-6.92 43.12L-6.66 43.25L-6.10 43.40L-3.76 43.63L-1.29 43.75L0.36 43.76L2.05 43.72L3.90 43.74L5.64 43.68L7.88 43.50L9.99 43.21L12.03 42.84L14.24 42.31L16.42 41.66L18.69 40.83L20.79 39.92L22.72 38.94L24.50 37.90L26.21 36.76L28.01 35.39L28.83 34.69L29.78 33.82L30.00 33.71L30.21 33.66L30.41 33.66L58.87 37.45L59.19 37.44L59.44 37.36L59.66 37.21L59.87 36.96L59.97 36.72L60.00 36.46L60.00 -9.31L59.98 -9.50L59.90 -9.75L59.75 -9.97L59.50 -10.17L59.26 -10.27L59.00 -10.31L26.54 -10.31L26.35 -10.29L26.10 -10.20L25.83 -10.01L25.68 -9.81L25.58 -9.57L25.52 -9.19L25.46 -9.01L25.36 -8.84L25.04 -8.49L24.90 -8.12L24.82 -6.40L24.76 -6.19L24.59 -5.87L24.53 -5.60L24.44 -0.12L24.20 1.12L23.96 2.09L23.71 2.92L23.33 4.00L22.76 5.32L22.27 6.31L21.59 7.48L20.82 8.65L20.09 9.63L19.13 10.78L18.17 11.80L17.19 12.72L15.98 13.75L14.77 14.65L13.47 15.50L12.02 16.33L10.57 17.04L9.12 17.63L7.68 18.12L6.23 18.50L4.20 18.92L2.21 19.22L1.25 19.27L-0.20 19.26L-1.89 19.16L-3.83 18.92L-5.76 18.55L-6.11 18.40L-7.08 18.13L-7.65 18.08L-8.12 18.14L-8.63 18.32L-9.11 18.63L-9.49 19.02L-9.74 19.42L-9.91 19.86L-9.99 20.33L-9.98 20.81L-9.88 21.27L-9.68 21.70L-9.41 22.09L-9.06 22.42L-8.66 22.67L-8.27 22.83L-7.05 23.16L-5.81 23.45L-3.59 23.84L-2.36 23.98L-1.01 24.09L-0.76 24.15L-0.55 24.28L-0.37 24.49L-0.27 24.73L-0.25 24.97L-0.31 25.24L-0.46 25.52L-0.63 25.70L-0.83 25.83L-1.01 25.88L-1.20 25.90L-2.82 25.78L-4.28 25.60L-5.75 25.35L-7.21 25.04L-8.43 24.72L-9.64 24.35L-11.40 23.74L-11.72 23.68L-12.05 23.67L-12.53 23.72L-13.00 23.87L-13.43 24.11L-13.80 24.43L-14.10 24.81L-14.33 25.25L-14.46 25.72Z';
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
        <circle class="disc blue" r="54" />
        <g clip-path="url(#cheer-disc)">
          <g class="body">
            <g transform="translate(1 -1.5) scale(0.9)">
              <ellipse class="white" cy="20" rx="32" ry="28" />
              <path class="hand blue" [attr.d]="hand" />
              <g transform="translate(-1 -9)">
                <g class="head">
                  <g transform="rotate(-9) scale(1.3)">
                    <ellipse class="white neck" rx="19.5" ry="16" />
                    <circle class="white" cx="-15.5" cy="-11.5" r="7.8" />
                    <circle class="white" cx="15.5" cy="-11.5" r="7.8" />
                    <ellipse class="white" rx="19.5" ry="16" />
                    <g class="eyes blue">
                      <circle cx="-7.5" cy="-4.2" r="2.2" />
                      <circle cx="7.5" cy="-4.2" r="2.2" />
                    </g>
                    <path
                      class="line shut"
                      d="M-10.3 -3.3Q-7.5 -6.7 -4.7 -3.3M4.7 -3.3Q7.5 -6.7 10.3 -3.3"
                    />
                    <ellipse class="blue" cy="1.5" rx="4.8" ry="3.5" />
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
    /* The blue and white of the logo, also in the dark. */
    .blue {
      fill: #2f54c8;
    }
    .white {
      fill: #ffffff;
    }
    .neck {
      stroke: #2f54c8;
      stroke-width: 5.23;
    }
    .line {
      fill: none;
      stroke: #2f54c8;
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
