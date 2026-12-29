import { ChangeDetectionStrategy, Component, computed, input, model, signal } from '@angular/core';
import { num } from '../core/schedule';
import { Icon } from './icon';
import { tr } from '../core/i18n';

/** Minus, a number to type in, plus. Takes a comma or a point as decimal sign. */
@Component({
  selector: 'app-number-field',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      [attr.aria-label]="tr('Less, {0}', label())"
      [disabled]="value() <= min()"
      (click)="step(-1)"
    >
      <app-icon name="minus" [size]="20" [weight]="2.2" />
    </button>
    <input
      type="text"
      autocomplete="off"
      [attr.inputmode]="whole() ? 'numeric' : 'decimal'"
      [attr.aria-label]="label()"
      [value]="shown()"
      (input)="type($any($event.target).value)"
      (blur)="typed.set(null)"
    />
    <button type="button" [attr.aria-label]="tr('More, {0}', label())" (click)="step(1)">
      <app-icon name="plus" [size]="20" [weight]="2.2" />
    </button>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      border: 1px solid var(--soft);
      border-radius: 14px;
      background: var(--card);
    }
    button {
      width: 44px;
      height: 44px;
      display: grid;
      place-items: center;
      padding: 0;
      border: 0;
      border-radius: 14px;
      background: none;
      color: var(--acc);
    }
    button:disabled {
      opacity: 0.35;
    }
    input {
      width: 44px;
      height: 44px;
      padding: 0;
      border: 0;
      background: none;
      color: var(--ink);
      font-size: 17px;
      font-weight: 600;
      text-align: center;
    }
  `,
})
export class NumberField {
  protected readonly tr = tr;
  readonly value = model.required<number>();
  readonly label = input.required<string>();
  readonly min = input(0);
  readonly max = input(9999);
  readonly by = input(1);
  readonly whole = input(false);
  /** What is being typed, kept as is until the field is left. */
  protected readonly typed = signal<string | null>(null);
  protected readonly shown = computed(() => this.typed() ?? num(this.value()));

  protected type(text: string): void {
    this.typed.set(text);
    const n = Number(text.trim().replace(',', '.'));
    if (!text.trim() || !Number.isFinite(n)) return;
    this.set(this.whole() ? Math.round(n) : n);
  }

  protected step(dir: 1 | -1): void {
    this.typed.set(null);
    this.set(this.value() + dir * this.by());
  }

  private set(n: number): void {
    this.value.set(Math.min(this.max(), Math.max(this.min(), Math.round(n * 1000) / 1000)));
  }
}
