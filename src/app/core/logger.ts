import { Injectable, inject, signal } from '@angular/core';
import { Day, relativeDay } from './days';
import { Med } from './models';
import { Slot, SlotStatus } from './schedule';
import { Store } from './store';
import { ToastService } from './toast';

export interface SpotRequest {
  med: Med;
  /** Spots of the previous use, for "Same as last time". */
  last: string[];
  done: (spots: string[] | null) => void;
}

/** The logging steps every screen shares: ask where for topicals, store, offer an undo. */
@Injectable({ providedIn: 'root' })
export class Logger {
  private readonly store = inject(Store);
  private readonly toast = inject(ToastService);
  /** The open "Where did you use it?" question. */
  readonly spotRequest = signal<SpotRequest | null>(null);

  async mark(slot: Slot, status: SlotStatus): Promise<void> {
    if (slot.status === status) return;
    let spots: string[] = [];
    if (status === 'taken' && slot.med.type === 'topical') {
      const picked = await this.askSpots(slot.med);
      if (!picked) return;
      spots = picked;
    }
    const before = slot.log;
    if (!(await this.store.mark(slot, status, spots))) return;
    // Clearing a log is the one step that loses something, such as the body parts.
    if (before && (status === 'open' || status === 'missed'))
      this.toast.show(`${slot.med.name} cleared`, () => void this.store.putLog(before));
    else this.toast.clear();
  }

  async extra(med: Med, day: Day): Promise<void> {
    let spots: string[] = [];
    if (med.type === 'topical') {
      const picked = await this.askSpots(med);
      if (!picked) return;
      spots = picked;
    }
    const log = await this.store.addExtra(med, day, spots);
    if (!log) return;
    const when = day === this.store.today() ? '' : ` for ${relativeDay(day, this.store.today())}`;
    this.toast.show(`${med.name} logged${when}`, () => void this.store.removeLog(log.id));
  }

  private askSpots(med: Med): Promise<string[] | null> {
    const last = this.store.logsOf(med.id).find((l) => l.spots.length)?.spots ?? [];
    return new Promise((resolve) => {
      this.spotRequest.set({
        med,
        last,
        done: (spots) => {
          this.spotRequest.set(null);
          resolve(spots);
        },
      });
    });
  }
}
