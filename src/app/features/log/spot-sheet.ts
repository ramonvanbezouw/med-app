import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { Called } from '../../shared/called';
import { SpotRequest } from '../../core/logger';
import { BodyFigure } from '../../shared/body-figure';
import { MedIcon } from '../../shared/med-icon';
import { Sheet } from '../../shared/sheet';
import { TimeField } from '../../shared/time-field';

export function spotsText(spots: readonly string[]): string {
  return spots.map((s, i) => (i ? s.toLowerCase() : s)).join(', ');
}

/** Adds a spot, or takes it away when it was picked already. */
export function toggled(spots: readonly string[], name: string): string[] {
  return spots.includes(name) ? spots.filter((x) => x !== name) : [...spots, name];
}

/** Asks where a topical was used. Closing it without saving logs nothing. */
@Component({
  selector: 'app-spot-sheet',
  imports: [Sheet, MedIcon, BodyFigure, TimeField, Called],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-sheet label="Where did you use it?" (closed)="request().done(null)">
      <div class="sheet-head">
        <app-med-icon [look]="request().med.look" [size]="48" />
        <div>
          <h2>Where did you use it?</h2>
          <p>{{ request().med | called }}. Tap every spot.</p>
        </div>
      </div>
      <app-body-figure
        [color]="request().med.look.b"
        [picked]="picked()"
        (toggled)="toggle($event)"
      />
      <p class="picked" aria-live="polite">{{ text() }}</p>
      <app-time-field class="time" [(time)]="time" />
      <div class="actions">
        <button
          type="button"
          class="btn soft"
          [disabled]="!request().last.length"
          (click)="picked.set(request().last)"
        >
          Same as last time
        </button>
        <button type="button" class="btn" [disabled]="!picked().length" (click)="save()">
          Save
        </button>
      </div>
    </app-sheet>
  `,
  styles: `
    .picked {
      min-height: 42px;
      margin: 10px 0;
      display: grid;
      place-items: center;
      font-weight: 500;
      text-align: center;
    }
    .time {
      margin-bottom: 14px;
    }
    .actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .btn {
      padding: 0 8px;
    }
  `,
})
export class SpotSheet {
  readonly request = input.required<SpotRequest>();
  protected readonly picked = linkedSignal<SpotRequest, string[]>({
    source: this.request,
    computation: () => [],
  });
  protected readonly time = linkedSignal(() => this.request().time);
  protected readonly text = computed(() => spotsText(this.picked()) || 'Nothing picked yet');

  protected toggle(name: string): void {
    this.picked.update((p) => toggled(p, name));
  }

  protected save(): void {
    this.request().done({ spots: this.picked(), time: this.time() });
  }
}
