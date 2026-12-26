import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Called } from '../../shared/called';
import { Router, RouterLink } from '@angular/router';
import { relativeDay } from '../../core/days';
import { Med, Pack } from '../../core/models';
import {
  byUseBy,
  lastAdded,
  needsAttention,
  newPack,
  pastUseBy,
  useByText,
} from '../../core/packs';
import { describe } from '../../core/schedule';
import { Store } from '../../core/store';
import { Icon } from '../../shared/icon';
import { LevelGauge } from '../../shared/level';
import { MedIcon } from '../../shared/med-icon';
import { Sheet } from '../../shared/sheet';
import { PackSheet, packPlace } from './pack-sheet';

@Component({
  selector: 'app-medicines',
  imports: [RouterLink, Icon, MedIcon, LevelGauge, Sheet, PackSheet, Called],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './medicines.html',
  styleUrl: './medicines.css',
})
export class MedicinesPage {
  protected readonly store = inject(Store);
  private readonly router = inject(Router);
  /** From the address: `?view=packages`. */
  readonly view = input<string>();
  protected readonly packages = computed(() => this.view() === 'packages');

  protected readonly showStopped = signal(false);
  protected readonly showTrashed = signal(false);
  protected readonly choosing = signal(false);
  protected readonly open = signal<{ pack: Pack; isNew: boolean } | null>(null);
  protected readonly openMed = computed(() => {
    const o = this.open();
    return o ? this.store.med(o.pack.medId) : undefined;
  });

  private readonly rows = computed(() =>
    this.store.meds().map((med) => {
      const packs = this.store.packsOf(med.id).filter((p) => !p.trashed);
      const urgent = packs.filter((p) => needsAttention(p, this.store.today())).sort(byUseBy)[0];
      return {
        med,
        strength: [med.strength, packs.length > 1 ? `${packs.length} packages` : '']
          .filter(Boolean)
          .join(', '),
        plan: describe(med, this.store.today()),
        warning: urgent ? this.warning(urgent) : '',
      };
    }),
  );
  protected readonly inUse = computed(() => this.rows().filter((r) => !r.med.stopped));
  protected readonly stopped = computed(() => this.rows().filter((r) => r.med.stopped));
  protected readonly sections = computed(() =>
    [
      { title: 'On a schedule', rows: this.inUse().filter((r) => !r.med.extra) },
      { title: 'Use whenever you like', rows: this.inUse().filter((r) => r.med.extra) },
    ].filter((s) => s.rows.length),
  );

  private readonly packRows = computed(() =>
    this.store
      .packs()
      .map((pack) => ({ pack, med: this.store.med(pack.medId) }))
      .filter((r): r is { pack: Pack; med: Med } => !!r.med),
  );
  protected readonly current = computed(() =>
    this.packRows()
      .filter((r) => !r.pack.trashed)
      .sort((a, b) => byUseBy(a.pack, b.pack)),
  );
  /** One item per medicine, in the order of its soonest package. */
  protected readonly groups = computed(() => {
    const groups = new Map<string, { med: Med; packs: Pack[] }>();
    for (const { med, pack } of this.current()) {
      const group = groups.get(med.id);
      if (group) group.packs.push(pack);
      else groups.set(med.id, { med, packs: [pack] });
    }
    return [...groups.values()];
  });
  protected readonly trashed = computed(() =>
    this.packRows()
      .filter((r) => r.pack.trashed)
      .sort((a, b) => b.pack.trashed!.localeCompare(a.pack.trashed!)),
  );
  protected readonly subtitle = computed(() => {
    if (!this.packages()) return `${this.inUse().length} in use`;
    const n = this.current().length;
    return n > 1
      ? `${n} packages, use the top one of each first`
      : `${n} ${n === 1 ? 'package' : 'packages'}`;
  });

  protected readonly place = packPlace;
  protected readonly dateText = (p: Pack) => useByText(p, true);
  protected readonly urgent = (p: Pack) => needsAttention(p, this.store.today());
  protected readonly when = (p: Pack) => relativeDay(p.trashed!, this.store.today());

  private warning(pack: Pack): string {
    return pastUseBy(pack, this.store.today())
      ? 'Past its date'
      : `Use by ${useByText(pack, true).replace(/ \d{4}$/, '')}`;
  }

  protected show(view: 'packages' | null): void {
    void this.router.navigate([], { queryParams: { view }, replaceUrl: true });
  }

  protected choose(med: Med): void {
    this.choosing.set(false);
    this.open.set({ pack: newPack(med.id, lastAdded(this.store.packsOf(med.id))), isNew: true });
  }

  protected async save(packs: Pack[]): Promise<void> {
    if (await this.store.savePacks(packs)) this.open.set(null);
  }

  protected async remove(pack: Pack): Promise<void> {
    if (await this.store.deletePack(pack.id)) this.open.set(null);
  }
}
