import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

/** The belly of the logo, without the hand in it: a splat of ointment with a loose drop. */
const BELLY =
  'M-29.93 8.44L-29.17 9.35L-28.99 9.61L-28.77 10.03L-28.64 10.32L-28.55 10.62L-28.44 11.08L-28.41 11.39L-28.39 11.71L-28.40 12.02L-28.44 12.34L-28.54 12.80L-28.64 13.10L-28.76 13.39L-28.98 13.81L-29.25 14.20L-29.57 14.55L-29.80 14.76L-30.05 14.96L-30.31 15.13L-31.47 15.74L-31.89 16.00L-32.29 16.28L-32.69 16.60L-33.05 16.92L-33.37 17.26L-33.72 17.67L-34.03 18.12L-34.31 18.59L-34.54 19.07L-34.71 19.51L-34.84 19.98L-34.94 20.49L-34.98 21.00L-34.98 21.46L-34.93 22.02L-34.83 22.52L-34.68 23.01L-34.49 23.49L-34.24 23.96L-33.96 24.40L-33.63 24.83L-33.26 25.23L-32.85 25.61L-32.40 25.96L-31.92 26.27L-31.41 26.56L-30.95 26.78L-30.41 26.99L-29.93 27.14L-29.19 27.34L-28.90 27.45L-28.47 27.66L-28.20 27.82L-27.94 28.01L-27.70 28.21L-27.48 28.44L-27.27 28.68L-27.09 28.93L-26.92 29.21L-26.78 29.49L-26.66 29.78L-26.52 30.24L-26.46 30.55L-26.43 30.86L-26.42 31.18L-26.43 31.49L-26.47 31.81L-26.54 32.12L-26.68 32.57L-26.88 33.01L-27.60 34.18L-27.83 34.64L-28.03 35.10L-28.22 35.60L-28.37 36.15L-28.48 36.66L-28.56 37.15L-28.59 37.64L-28.60 38.12L-28.57 38.60L-28.51 39.13L-28.40 39.62L-28.27 40.07L-28.11 40.51L-27.92 40.93L-27.56 41.57L-27.12 42.15L-26.61 42.68L-26.07 43.14L-25.51 43.51L-24.84 43.85L-24.14 44.11L-23.42 44.29L-22.75 44.39L-22.04 44.43L-21.27 44.40L-20.58 44.30L-19.96 44.16L-19.30 43.96L-18.82 43.78L-18.12 43.45L-17.68 43.28L-17.23 43.16L-16.77 43.10L-16.45 43.09L-16.14 43.10L-15.83 43.14L-15.53 43.20L-15.23 43.28L-14.94 43.39L-14.65 43.52L-14.38 43.67L-14.12 43.84L-13.87 44.03L-13.54 44.35L-13.33 44.59L-13.15 44.84L-12.98 45.10L-12.84 45.38L-12.66 45.81L-12.57 46.11L-12.51 46.41L-12.42 47.16L-12.33 47.68L-12.19 48.26L-12.03 48.78L-11.82 49.34L-11.55 49.90L-11.24 50.43L-10.90 50.94L-10.50 51.44L-10.08 51.88L-9.63 52.29L-9.16 52.66L-8.65 52.99L-8.13 53.27L-7.58 53.51L-7.02 53.70L-6.45 53.85L-5.80 53.95L-5.18 54.00L-4.52 53.98L-3.94 53.92L-3.33 53.80L-2.70 53.61L-2.14 53.40L-1.58 53.12L-0.99 52.76L-0.42 52.34L0.08 51.88L0.52 51.42L0.96 50.86L1.30 50.35L1.74 49.56L1.92 49.29L2.12 49.04L2.46 48.70L2.70 48.50L2.97 48.31L3.24 48.15L3.53 48.01L3.83 47.89L4.29 47.76L5.82 47.53L6.66 47.39L7.87 47.14L9.08 46.85L9.90 46.63L11.06 46.27L12.64 45.72L13.77 45.28L14.54 44.94L15.62 44.44L16.37 44.06L17.42 43.49L18.14 43.07L19.14 42.44L20.13 41.77L21.11 41.04L22.04 40.30L22.93 39.53L23.79 38.73L24.61 37.89L25.40 37.04L26.14 36.15L26.85 35.24L27.51 34.30L28.13 33.35L28.71 32.37L29.24 31.38L29.73 30.36L30.17 29.33L30.57 28.29L31.01 26.91L31.38 25.48L31.61 24.37L31.82 22.94L31.93 21.82L32.00 20.38L31.99 19.25L31.90 17.82L31.78 16.69L31.53 15.24L31.21 13.83L30.91 12.74L30.44 11.36L30.02 10.30L29.41 8.96L28.88 7.93L28.13 6.65L27.49 5.67L26.62 4.45L25.88 3.53L24.88 2.39L24.05 1.53L22.93 0.47L22.02 -0.32L20.77 -1.30L19.47 -2.22L18.14 -3.07L17.06 -3.69L15.65 -4.42L14.52 -4.95L13.03 -5.57L11.85 -6.01L10.27 -6.52L9.10 -6.84L8.27 -7.05L7.07 -7.31L6.23 -7.46L5.02 -7.65L4.17 -7.76L2.94 -7.88L2.00 -7.94L1.68 -7.70L1.28 -7.46L0.86 -7.26L0.41 -7.12L0.11 -7.05L-0.20 -7.01L-1.62 -6.95L-2.63 -6.86L-3.60 -6.73L-4.57 -6.56L-5.82 -6.28L-6.80 -6.02L-8.02 -5.62L-8.95 -5.28L-9.58 -5.02L-10.48 -4.61L-11.36 -4.16L-12.23 -3.68L-13.33 -3.00L-14.17 -2.42L-14.97 -1.82L-16.09 -0.91L-16.34 -0.72L-16.61 -0.55L-16.88 -0.41L-17.17 -0.29L-17.62 -0.15L-18.09 -0.06L-18.56 -0.03L-19.03 -0.06L-19.49 -0.14L-19.79 -0.22L-20.09 -0.33L-21.22 -0.88L-22.04 -1.20L-22.51 -1.34L-22.99 -1.45L-23.88 -1.59L-24.34 -1.62L-24.82 -1.62L-25.30 -1.60L-25.70 -1.56L-26.15 -1.49L-26.61 -1.39L-27.05 -1.26L-27.48 -1.10L-27.84 -0.95L-28.23 -0.76L-28.56 -0.57L-28.91 -0.34L-29.21 -0.11L-29.52 0.16L-30.03 0.68L-30.47 1.28L-30.66 1.60L-30.85 1.95L-31.11 2.61L-31.22 2.99L-31.30 3.35L-31.35 3.75L-31.38 4.12L-31.37 4.87L-31.27 5.59L-31.17 5.99L-31.06 6.36L-30.92 6.75L-30.76 7.11L-30.37 7.81ZM-27.60 44.46L-27.62 44.10L-27.67 43.79L-27.75 43.49L-27.88 43.16L-28.01 42.88L-28.20 42.57L-28.41 42.29L-28.63 42.06L-28.90 41.83L-29.15 41.65L-29.46 41.47L-29.74 41.34L-30.08 41.23L-30.38 41.16L-30.73 41.11L-31.04 41.10L-31.36 41.12L-31.71 41.17L-32.05 41.27L-32.34 41.38L-32.62 41.51L-32.93 41.70L-33.17 41.89L-33.44 42.13L-33.64 42.36L-33.85 42.65L-34.03 42.96L-34.16 43.24L-34.27 43.58L-34.34 43.88L-34.39 44.19L-34.40 44.54L-34.38 44.90L-34.33 45.21L-34.25 45.51L-34.12 45.84L-33.97 46.16L-33.80 46.43L-33.61 46.67L-33.37 46.94L-33.10 47.17L-32.85 47.35L-32.54 47.53L-32.26 47.66L-31.97 47.76L-31.62 47.84L-31.27 47.89L-30.96 47.90L-30.64 47.88L-30.29 47.83L-29.95 47.73L-29.66 47.62L-29.38 47.49L-29.07 47.30L-28.83 47.11L-28.56 46.87L-28.36 46.64L-28.15 46.35L-27.97 46.04L-27.84 45.76L-27.73 45.42L-27.66 45.12L-27.61 44.81Z';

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
        <circle class="disc berry" r="54" />
        <g clip-path="url(#cheer-disc)">
          <g class="body">
            <g transform="translate(4 -4) scale(0.9)">
              <path class="white" [attr.d]="belly" />
              <path class="hand berry" [attr.d]="hand" />
              <g transform="translate(-1 -9)">
                <g class="head">
                  <g transform="rotate(-9) scale(1.3)">
                    <ellipse class="white neck" rx="19.5" ry="16" />
                    <circle class="white" cx="-15.5" cy="-11.5" r="7.8" />
                    <circle class="white" cx="15.5" cy="-11.5" r="7.8" />
                    <ellipse class="white" rx="19.5" ry="16" />
                    <g class="eyes berry">
                      <circle cx="-7.5" cy="-4.2" r="2.2" />
                      <circle cx="7.5" cy="-4.2" r="2.2" />
                    </g>
                    <path
                      class="line shut"
                      d="M-10.3 -3.3Q-7.5 -6.7 -4.7 -3.3M4.7 -3.3Q7.5 -6.7 10.3 -3.3"
                    />
                    <ellipse class="berry" cy="1.5" rx="4.8" ry="3.5" />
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
    /* The berry and white of the logo, also in the dark. */
    .berry {
      fill: #a8326a;
    }
    .white {
      fill: #ffffff;
    }
    .neck {
      stroke: #a8326a;
      stroke-width: 5.23;
    }
    .line {
      fill: none;
      stroke: #a8326a;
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
