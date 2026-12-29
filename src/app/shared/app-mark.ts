import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** The Smeerbeer logo: a bear with a hand on its belly. The drawing is public/favicon.svg. */
@Component({
  selector: 'app-mark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <img src="favicon.svg" alt="" [width]="size()" [height]="size()" style="display: block" />
  `,
})
export class AppMark {
  readonly size = input(104);
}
