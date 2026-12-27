import { Injectable, computed, signal } from '@angular/core';
import { Day, toDay, toTime } from './days';
import { BackupData } from './backup';
import { Change, readAll, replaceAll, write } from './db';
import { Log, Med, Pack, byOrder, doseId, timeOf } from './models';
import { currentColor } from '../shared/colors';
import { Slot, SlotStatus, slotsOn } from './schedule';

/** Medicines from before 0.2.0 take the new palette. It's stored the next time they are saved. */
function recolored(med: Med): Med {
  const { a, b } = med.look;
  return { ...med, look: { ...med.look, a: currentColor(a), b: currentColor(b) } };
}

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

  /** In the order of every list. */
  readonly meds = computed(() => [...this.medMap().values()].sort(byOrder));
  readonly packs = computed(() => [...this.packMap().values()]);
  /** Newest first. */
  readonly logs = computed(() =>
    [...this.logMap().values()].sort(
      (a, b) =>
        b.day.localeCompare(a.day) ||
        (timeOf(b) ?? '').localeCompare(timeOf(a) ?? '') ||
        b.at.localeCompare(a.at),
    ),
  );

  async load(): Promise<void> {
    try {
      this.show(await readAll());
      // Ask the browser not to clear the data when the phone runs low on space.
      void navigator.storage?.persist?.().catch(() => false);
    } catch {
      this.broken.set(true);
    }
    const tick = () => this.today.set(toDay(new Date()));
    document.addEventListener('visibilitychange', tick);
    setInterval(tick, 30_000);
  }

  private show({ meds, packs, logs }: BackupData): void {
    this.medMap.set(new Map(meds.map((m) => [m.id, recolored(m)])));
    this.packMap.set(new Map(packs.map((p) => [p.id, p])));
    this.logMap.set(new Map(logs.map((l) => [l.id, l])));
  }

  snapshot(): BackupData {
    return { meds: this.meds(), packs: this.packs(), logs: this.logs() };
  }

  /** Replaces everything with the contents of a backup: all of it, or nothing on a failure. */
  async restore({ meds, packs, logs }: BackupData): Promise<boolean> {
    try {
      await replaceAll({ meds, packs, logs });
    } catch {
      this.saveFailed.set(true);
      return false;
    }
    this.saveFailed.set(false);
    this.show({ meds, packs, logs });
    return true;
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

  /** Sets what happened to a planned dose. Every other status means: nothing logged. */
  mark(
    slot: Slot,
    status: SlotStatus,
    spots: string[] = [],
    time: string | null = this.nowFor(slot.day),
  ): Promise<boolean> {
    const id = doseId(slot.med.id, slot.day, slot.moment);
    if (status !== 'taken' && status !== 'skipped')
      return this.commit([{ table: 'logs', delete: id }]);
    return this.putLog({
      id,
      medId: slot.med.id,
      day: slot.day,
      moment: slot.moment,
      status,
      amount: slot.planned,
      spots,
      time: status === 'taken' ? time : null,
      at: new Date().toISOString(),
    });
  }

  async addExtra(
    med: Med,
    day: Day,
    spots: string[] = [],
    time: string | null = this.nowFor(day),
  ): Promise<Log | null> {
    const log: Log = {
      id: crypto.randomUUID(),
      medId: med.id,
      day,
      moment: null,
      status: 'taken',
      amount: med.extraAmount,
      spots,
      time,
      at: new Date().toISOString(),
    };
    return (await this.putLog(log)) ? log : null;
  }

  /** The time to start from: now for today. For another day it isn't known. */
  nowFor(day: Day): string | null {
    const now = new Date();
    return toDay(now) === day ? toTime(now) : null;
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

  /** Keeps these medicines, all of one category, in this order. */
  sortMeds(meds: readonly Med[]): Promise<boolean> {
    return this.commit(meds.map((m, order): Change => ({ table: 'meds', put: { ...m, order } })));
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

  savePacks(packs: readonly Pack[]): Promise<boolean> {
    return this.commit(packs.map((put): Change => ({ table: 'packs', put })));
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
