import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** "×3" after something that is there more than once. Shows nothing for a single one. */
@Component({
  selector: 'app-times',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (n() > 1) {
      <span class="n" aria-hidden="true">×{{ n() }}</span>
      <span class="visually-hidden">, {{ n() }} of these</span>
    }
  `,
  styles: `
    .n {
      margin-left: 4px;
      padding: 1px 8px;
      border-radius: 10px;
      background: var(--acc-soft);
      color: var(--ink);
      font-size: 13px;
      font-weight: 500;
      white-space: nowrap;
    }
  `,
})
export class Times {
  readonly n = input.required<number>();
}
