import { Injectable, computed, signal } from '@angular/core';
import { Day, toDay } from './days';
import { Change, readAll, write } from './db';
import { Log, Med, Pack, doseId } from './models';
import { Slot, SlotStatus, slotsOn } from './schedule';

/** All data in memory, written through to the device. A few thousand rows a year at most. */
@Injectable({ providedIn: 'root' })
export class Store {
  private readonly medMap = signal<ReadonlyMap<string, Med>>(new Map());
  private readonly packMap = signal<ReadonlyMap<string, Pack>>(new Map());
  private readonly logMap = signal<ReadonlyMap<string, Log>>(new Map());

  /** Follows the clock, so an app left open past midnight moves on to the new day. */
  readonly today = signal<Day>(toDay(new Date()));
  /** Set when the device's storage can't be opened. */
  readonly broken = signal(false);
  /** Set when the last change couldn't be stored. */
  readonly saveFailed = signal(false);

  readonly meds = computed(() =>
    [...this.medMap().values()].sort((a, b) => a.name.localeCompare(b.name)),
  );
  readonly packs = computed(() => [...this.packMap().values()]);
  /** Newest first. */
  readonly logs = computed(() =>
    [...this.logMap().values()].sort(
      (a, b) => b.day.localeCompare(a.day) || b.at.localeCompare(a.at),
    ),
  );

  async load(): Promise<void> {
    try {
      const { meds, packs, logs } = await readAll();
      this.medMap.set(new Map(meds.map((m) => [m.id, m])));
      this.packMap.set(new Map(packs.map((p) => [p.id, p])));
      this.logMap.set(new Map(logs.map((l) => [l.id, l])));
      // Ask the browser not to clear the data when the phone runs low on space.
      void navigator.storage?.persist?.().catch(() => false);
    } catch {
      this.broken.set(true);
    }
    const tick = () => this.today.set(toDay(new Date()));
    document.addEventListener('visibilitychange', tick);
    setInterval(tick, 30_000);
  }

  med(id: string): Med | undefined {
    return this.medMap().get(id);
  }

  packsOf(medId: string): Pack[] {
    return this.packs().filter((p) => p.medId === medId);
  }

  logsOf(medId: string): Log[] {
    return this.logs().filter((l) => l.medId === medId);
  }

  slots(med: Med, day: Day): Slot[] {
    return slotsOn(med, day, this.today(), this.logMap());
  }

  /** Extra uses of a medicine on a day, newest first. */
  extras(medId: string, day: Day): Log[] {
    return this.logs().filter((l) => l.medId === medId && l.day === day && !l.moment);
  }

  /** Sets what happened to a planned dose. Open and missed both mean: nothing logged. */
  mark(slot: Slot, status: SlotStatus, spots: string[] = []): Promise<boolean> {
    const id = doseId(slot.med.id, slot.day, slot.moment);
    if (status === 'open' || status === 'missed')
      return this.commit([{ table: 'logs', delete: id }]);
    return this.putLog({
      id,
      medId: slot.med.id,
      day: slot.day,
      moment: slot.moment,
      status,
      amount: slot.amount,
      spots,
      at: new Date().toISOString(),
    });
  }

  async addExtra(med: Med, day: Day, spots: string[] = []): Promise<Log | null> {
    const log: Log = {
      id: crypto.randomUUID(),
      medId: med.id,
      day,
      moment: null,
      status: 'taken',
      amount: med.extraAmount,
      spots,
      at: new Date().toISOString(),
    };
    return (await this.putLog(log)) ? log : null;
  }

  putLog(log: Log): Promise<boolean> {
    return this.commit([{ table: 'logs', put: log }]);
  }

  removeLog(id: string): Promise<boolean> {
    return this.commit([{ table: 'logs', delete: id }]);
  }

  saveMed(med: Med, packs: readonly Pack[] = []): Promise<boolean> {
    return this.commit([
      { table: 'meds', put: med },
      ...packs.map((put): Change => ({ table: 'packs', put })),
    ]);
  }

  /** Removes a medicine with its packages and its whole history. */
  deleteMed(id: string): Promise<boolean> {
    return this.commit([
      { table: 'meds', delete: id },
      ...this.packsOf(id).map((p): Change => ({ table: 'packs', delete: p.id })),
      ...this.logsOf(id).map((l): Change => ({ table: 'logs', delete: l.id })),
    ]);
  }

  savePack(pack: Pack): Promise<boolean> {
    return this.commit([{ table: 'packs', put: pack }]);
  }

  deletePack(id: string): Promise<boolean> {
    return this.commit([{ table: 'packs', delete: id }]);
  }

  /** Stores first and shows after, so the screen never claims something that isn't saved. */
  private async commit(changes: Change[]): Promise<boolean> {
    try {
      await write(changes);
    } catch {
      this.saveFailed.set(true);
      return false;
    }
    this.saveFailed.set(false);
    const next = {
      meds: new Map(this.medMap()),
      packs: new Map(this.packMap()),
      logs: new Map(this.logMap()),
    };
    for (const c of changes) {
      if ('delete' in c) next[c.table].delete(c.delete);
      else (next[c.table] as Map<string, unknown>).set(c.put.id, c.put);
    }
    const touched = new Set(changes.map((c) => c.table));
    if (touched.has('meds')) this.medMap.set(next.meds);
    if (touched.has('packs')) this.packMap.set(next.packs);
    if (touched.has('logs')) this.logMap.set(next.logs);
    return true;
  }
}
