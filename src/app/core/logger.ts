import { Injectable, inject, signal } from '@angular/core';
import { Day, relativeDay } from './days';
import { isCounted, whereOf } from './med-types';
import { Log, Med, callName } from './models';
import { Slot, SlotStatus } from './schedule';
import { Store } from './store';
import { ToastService } from './toast';
import { inner, tr } from './i18n';

export interface SpotRequest {
  med: Med;
  /** Spots of the previous use, for "Same as last time". */
  last: string[];
  /** The time to start from, or null when it isn't known. */
  time: string | null;
  done: (answer: SpotAnswer | null) => void;
}
export interface SpotAnswer {
  spots: string[];
  time: string | null;
}

/** The logging steps every screen shares: ask where it was used, store, offer an undo. */
@Injectable({ providedIn: 'root' })
export class Logger {
  private readonly store = inject(Store);
  private readonly toast = inject(ToastService);
  /** The open "Where did you use it?" question. */
  readonly spotRequest = signal<SpotRequest | null>(null);
  /** The logged use that is open to look at or change. */
  readonly editRequest = signal<Log | null>(null);

  async mark(slot: Slot, status: SlotStatus): Promise<void> {
    if (slot.status === status) return;
    let answer: SpotAnswer | null = null;
    if (status === 'taken' && whereOf(slot.med)) {
      answer = await this.askSpots(slot.med, slot.day);
      if (!answer) return;
    }
    const before = slot.log;
    if (!(await this.store.mark(slot, status, answer?.spots, answer?.time))) return;
    // Whatever replaces a use loses its details, such as the body parts.
    if (before && status !== 'taken')
      this.toast.show(
        tr(status === 'skipped' ? '{0} skipped' : '{0} cleared', callName(slot.med)),
        () => void this.store.putLog(before),
      );
    else this.toast.clear();
  }

  /** Removes a log, with an undo. Returns whether that worked. */
  async remove(log: Log): Promise<boolean> {
    if (!(await this.store.removeLog(log.id))) return false;
    this.toast.show(tr('Removed'), () => void this.store.putLog(log));
    return true;
  }

  async extra(med: Med, day: Day): Promise<void> {
    let answer: SpotAnswer | null = null;
    if (whereOf(med)) {
      answer = await this.askSpots(med, day);
      if (!answer) return;
    }
    const log = await this.store.addExtra(med, day, answer?.spots, answer?.time);
    if (log) this.offerUndo(med, log);
  }

  /** Says that a use was logged, with an undo and a way to change it. */
  offerUndo(med: Med, log: Log): void {
    const today = this.store.today();
    const name = callName(med);
    this.toast.show(
      log.day === today
        ? tr('{0} logged', name)
        : tr('{0} logged for {1}', name, inner(relativeDay(log.day, today))),
      () => void this.store.removeLog(log.id),
      // Without an amount, everything was part of the question.
      whereOf(med) && !isCounted(med)
        ? undefined
        : { label: tr('Change'), run: () => this.editRequest.set(log) },
    );
  }

  private askSpots(med: Med, day: Day): Promise<SpotAnswer | null> {
    const last = this.store.logsOf(med.id).find((l) => l.spots.length)?.spots ?? [];
    return new Promise((resolve) => {
      this.spotRequest.set({
        med,
        last,
        time: this.store.nowFor(day),
        done: (answer) => {
          this.spotRequest.set(null);
          resolve(answer);
        },
      });
    });
  }
}
