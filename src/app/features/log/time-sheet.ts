import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { relativeDay } from '../../core/days';
import { Log, MOMENT_LABEL, timeOf } from '../../core/models';
import { Store } from '../../core/store';
import { MedIcon } from '../../shared/med-icon';
import { Sheet } from '../../shared/sheet';
import { TimeField } from '../../shared/time-field';

/** Changes when something was used. Clearing the field means the time isn't known. */
@Component({
  selector: 'app-time-sheet',
  imports: [Sheet, MedIcon, TimeField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-sheet label="Set the time" (closed)="closed.emit()">
      <div class="sheet-head">
        @if (med(); as m) {
          <app-med-icon [look]="m.look" [size]="48" />
        }
        <div>
          <h2>{{ med()?.name }}</h2>
          <p>{{ when() }}</p>
        </div>
      </div>
      <app-time-field label="When did you use it?" [(time)]="time" />
      <button type="button" class="btn wide" (click)="save()">Save</button>
    </app-sheet>
  `,
  styles: `
    .btn {
      margin-top: 20px;
    }
  `,
})
export class TimeSheet {
  private readonly store = inject(Store);
  readonly log = input.required<Log>();
  readonly closed = output<void>();

  protected readonly med = computed(() => this.store.med(this.log().medId));
  protected readonly time = linkedSignal(() => timeOf(this.log()));
  protected readonly when = computed(() => {
    const { day, moment } = this.log();
    const part = moment ? MOMENT_LABEL[moment].toLowerCase() : 'extra';
    return `${relativeDay(day, this.store.today())}, ${part}`;
  });

  protected async save(): Promise<void> {
    if (await this.store.putLog({ ...this.log(), time: this.time() })) this.closed.emit();
  }
}
