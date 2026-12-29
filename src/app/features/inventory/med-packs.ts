import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Day, shortDay } from '../../core/days';
import { Pack } from '../../core/models';
import {
  byBrand,
  byInUse,
  lastAdded,
  needsAttention,
  newPack,
  placeText,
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
import { Times } from '../../shared/times';
import { PackSheet } from '../medicines/pack-sheet';
import { tr } from '../../core/i18n';

/** The packages of one medicine, large enough to tap. In the same order as in the inventory. */
@Component({
  selector: 'app-med-packs',
  imports: [RouterLink, Icon, MedIcon, LevelGauge, PackSheet, Called, Times],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './med-packs.html',
  styleUrls: ['./date.css', './med-packs.css'],
})
export class MedPacksPage {
  protected readonly tr = tr;
  protected readonly store = inject(Store);
  readonly id = input.required<string>();
  protected readonly med = computed(() => this.store.med(this.id()));
  protected readonly placeText = placeText;
  protected readonly open = signal<{ pack: Pack; isNew: boolean } | null>(null);

  protected readonly packs = computed(() =>
    byBrand(
      this.store
        .packsOf(this.id())
        .filter((p) => !p.trashed)
        .sort(byInUse),
    ).flat(),
  );
  protected readonly stacks = computed(() => stacks(this.packs()));
  protected readonly subtitle = computed(() =>
    this.packs().length ? countText(this.packs()) : tr('No packages left'),
  );

  protected readonly dateText = (p: Pack) => (useBy(p) ? useByText(p, true) : '');
  protected readonly urgent = (p: Pack) => needsAttention(p, this.store.today());
  protected readonly day = (d: Day) => shortDay(d, this.store.today());

  protected add(): void {
    const like = lastAdded(this.store.packsOf(this.id()));
    this.open.set({ pack: newPack(this.id(), like), isNew: true });
  }

  protected async save(packs: Pack[]): Promise<void> {
    if (await this.store.savePacks(packs)) this.open.set(null);
  }

  protected async remove(pack: Pack): Promise<void> {
    if (await this.store.deletePack(pack.id)) this.open.set(null);
  }
}
