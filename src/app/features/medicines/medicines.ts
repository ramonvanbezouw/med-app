import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Pack } from '../../core/models';
import { byUseBy, needsAttention, pastUseBy, useByText } from '../../core/packs';
import { describe, isUnscheduled } from '../../core/schedule';
import { Store } from '../../core/store';
import { Called } from '../../shared/called';
import { Icon } from '../../shared/icon';
import { MedIcon } from '../../shared/med-icon';

/** What the user takes. What they have of it is in the inventory. */
@Component({
  selector: 'app-medicines',
  imports: [RouterLink, Icon, MedIcon, Called],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './medicines.html',
  styleUrls: ['../../shared/item-row.css', './medicines.css'],
})
export class MedicinesPage {
  protected readonly store = inject(Store);
  protected readonly showStopped = signal(false);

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
      {
        title: 'On a schedule',
        rows: this.inUse().filter((r) => !r.med.extra && !isUnscheduled(r.med)),
      },
      { title: 'Use whenever you like', rows: this.inUse().filter((r) => r.med.extra) },
      { title: 'No schedule yet', rows: this.inUse().filter((r) => isUnscheduled(r.med)) },
    ].filter((s) => s.rows.length),
  );

  private warning(pack: Pack): string {
    return pastUseBy(pack, this.store.today())
      ? 'Past its date'
      : `Use by ${useByText(pack, true).replace(/ \d{4}$/, '')}`;
  }
}
