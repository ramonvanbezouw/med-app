import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { relativeDay, shortDay } from '../../core/days';
import { Med, Pack, byCategory } from '../../core/models';
import {
  byBrand,
  byInUse,
  lastAdded,
  needsAttention,
  newPack,
  stacks,
  useBy,
  useByText,
  countText,
} from '../../core/packs';
import { Store } from '../../core/store';
import { Called } from '../../shared/called';
import { Icon } from '../../shared/icon';
import { LevelGauge } from '../../shared/level';
import { MedIcon } from '../../shared/med-icon';
import { Sheet } from '../../shared/sheet';
import { Times } from '../../shared/times';
import { PackSheet, packPlace } from '../medicines/pack-sheet';
import { count, tr } from '../../core/i18n';

/** What the user has at hand: every package, where it is and until when it's good. */
@Component({
  selector: 'app-inventory',
  imports: [RouterLink, Icon, MedIcon, LevelGauge, Sheet, PackSheet, Called, Times],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './inventory.html',
  styleUrls: ['../../shared/item-row.css', './date.css', './inventory.css'],
})
export class InventoryPage {
  protected readonly tr = tr;
  protected readonly store = inject(Store);
  protected readonly count = count;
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
  protected readonly current = computed(() => this.packRows().filter((r) => !r.pack.trashed));
  /** One item per medicine. Its packages are per brand, with identical ones together. */
  private readonly groups = computed(() =>
    this.store
      .meds()
      .map((med) => ({
        med,
        packs: this.store
          .packsOf(med.id)
          .filter((p) => !p.trashed)
          .sort(byInUse),
      }))
      .filter((g) => g.packs.length)
      .map(({ med, packs }) => ({ med, brands: byBrand(packs).map(stacks) })),
  );
  protected readonly sections = computed(() => byCategory(this.groups()));
  protected readonly trashed = computed(() =>
    this.packRows()
      .filter((r) => r.pack.trashed)
      .sort((a, b) => b.pack.trashed!.localeCompare(a.pack.trashed!)),
  );
  protected readonly subtitle = computed(() => countText(this.current().map((r) => r.pack)));

  protected readonly place = packPlace;
  protected readonly dateText = (p: Pack) => (useBy(p) ? useByText(p, true) : '');
  protected readonly urgent = (p: Pack) => needsAttention(p, this.store.today());
  protected readonly openedText = (p: Pack) =>
    p.opened ? tr('Opened {0}', shortDay(p.opened, this.store.today())) : '';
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
