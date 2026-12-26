import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { Picker } from './picker';

let nextId = 0;

/** A label with a time to pick next to it. Empty means the time isn't known. */
@Component({
  selector: 'app-time-field',
  imports: [Picker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label [attr.for]="uid">{{ label() }}</label>
    <input
      type="time"
      appPicker
      class="input"
      [id]="uid"
      [value]="time() ?? ''"
      (change)="time.set($any($event.target).value || null)"
    />
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-weight: 500;
    }
    .input {
      width: auto;
      min-width: 112px;
      flex: none;
    }
  `,
})
export class TimeField {
  readonly time = model.required<string | null>();
  readonly label = input('Time');
  protected readonly uid = `time${nextId++}`;
}
