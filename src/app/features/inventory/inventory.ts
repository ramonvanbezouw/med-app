import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { relativeDay, shortDay } from '../../core/days';
import { Med, Pack } from '../../core/models';
import {
  byBrand,
  byInUse,
  byUseBy,
  lastAdded,
  needsAttention,
  newPack,
  stacks,
  useBy,
  useByText,
} from '../../core/packs';
import { Store } from '../../core/store';
import { Called } from '../../shared/called';
import { Icon } from '../../shared/icon';
import { LevelGauge } from '../../shared/level';
import { MedIcon } from '../../shared/med-icon';
import { Sheet } from '../../shared/sheet';
import { Times } from '../../shared/times';
import { PackSheet, packPlace } from '../medicines/pack-sheet';

/** What the user has at hand: every package, where it is and until when it's good. */
@Component({
  selector: 'app-inventory',
  imports: [RouterLink, Icon, MedIcon, LevelGauge, Sheet, PackSheet, Called, Times],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './inventory.html',
  styleUrls: ['../../shared/item-row.css', './date.css', './inventory.css'],
})
export class InventoryPage {
  protected readonly store = inject(Store);
  protected readonly showTrashed = signal(false);
  protected readonly choosing = signal(false);
  protected readonly open = signal<{ pack: Pack; isNew: boolean } | null>(null);
  protected readonly openMed = computed(() => {
    const o = this.open();
    return o ? this.store.med(o.pack.medId) : undefined;
  });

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
  /**
   * One item per medicine, in the order of its soonest package. Its packages are per brand,
   * with identical ones together.
   */
  protected readonly groups = computed(() => {
    const groups = new Map<string, { med: Med; packs: Pack[] }>();
    for (const { med, pack } of this.current()) {
      const group = groups.get(med.id);
      if (group) group.packs.push(pack);
      else groups.set(med.id, { med, packs: [pack] });
    }
    return [...groups.values()].map((g) => ({
      med: g.med,
      brands: byBrand(g.packs.sort(byInUse)).map(stacks),
    }));
  });
  protected readonly trashed = computed(() =>
    this.packRows()
      .filter((r) => r.pack.trashed)
      .sort((a, b) => b.pack.trashed!.localeCompare(a.pack.trashed!)),
  );
  protected readonly subtitle = computed(() => {
    const n = this.current().length;
    return `${n} ${n === 1 ? 'package' : 'packages'}`;
  });

  protected readonly place = packPlace;
  protected readonly dateText = (p: Pack) => (useBy(p) ? useByText(p, true) : '');
  protected readonly urgent = (p: Pack) => needsAttention(p, this.store.today());
  protected readonly openedText = (p: Pack) =>
    p.opened ? `Opened ${shortDay(p.opened, this.store.today())}` : '';
  protected readonly when = (p: Pack) => relativeDay(p.trashed!, this.store.today());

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
