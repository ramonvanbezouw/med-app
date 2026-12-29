import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Pack, byCategory } from '../../core/models';
import { byUseBy, needsAttention, pastUseBy, useByText, countText } from '../../core/packs';
import { describe } from '../../core/schedule';
import { Store } from '../../core/store';
import { Called } from '../../shared/called';
import { Icon } from '../../shared/icon';
import { MedIcon } from '../../shared/med-icon';
import { Sort } from './sort';
import { count, tr } from '../../core/i18n';

/** What the user takes. What they have of it is in the inventory. */
@Component({
  selector: 'app-medicines',
  imports: [RouterLink, Icon, MedIcon, Called, Sort],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './medicines.html',
  styleUrls: ['../../shared/item-row.css', './medicines.css'],
})
export class MedicinesPage {
  protected readonly tr = tr;
  protected readonly store = inject(Store);
  protected readonly count = count;
  protected readonly showStopped = signal(false);
  protected readonly sorting = signal(false);

  private readonly rows = computed(() =>
    this.store.meds().map((med) => {
      const packs = this.store.packsOf(med.id).filter((p) => !p.trashed);
      const urgent = packs.filter((p) => needsAttention(p, this.store.today())).sort(byUseBy)[0];
      return {
        med,
        strength: [med.strength, packs.length ? countText(packs) : ''].filter(Boolean).join(', '),
        plan: describe(med, this.store.today()),
        warning: urgent ? this.warning(urgent) : '',
      };
    }),
  );
  protected readonly inUse = computed(() => this.rows().filter((r) => !r.med.stopped));
  protected readonly stopped = computed(() => this.rows().filter((r) => r.med.stopped));
  protected readonly sections = computed(() =>
    byCategory(this.inUse()).map((s) => ({ ...s, meds: s.rows.map((r) => r.med) })),
  );

  private warning(pack: Pack): string {
    return pastUseBy(pack, this.store.today())
      ? tr('Past its date')
      : tr('Use by {0}', useByText(pack, true).replace(/ \d{4}$/, ''));
  }
}
