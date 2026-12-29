import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  viewChild,
} from '@angular/core';
import { Called } from '../../shared/called';
import { MONTHS, lastDayOfMonth } from '../../core/days';
import { LEVEL_LABEL, Level, Look, Pack, Period, callName } from '../../core/models';
import {
  PLACES,
  dateText,
  placeOf,
  placeText,
  pastUseBy,
  needsAttention,
  newPack,
  stacks,
  useBy,
  useByText,
} from '../../core/packs';
import { Store } from '../../core/store';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { Icon } from '../../shared/icon';
import { LevelGauge } from '../../shared/level';
import { MedIcon } from '../../shared/med-icon';
import { NumberField } from '../../shared/number-field';
import { Picker } from '../../shared/picker';
import { Sheet } from '../../shared/sheet';
import { count as plural, tr } from '../../core/i18n';

const ONE = { days: 'day', weeks: 'week', months: 'month' } as const;

/** "Home, House brand" */
export function packPlace(p: Pack): string {
  return [placeText(p.place), p.brand].filter(Boolean).join(', ');
}

/** One package: look at it and set its level, or fill in its details. */
@Component({
  selector: 'app-pack-sheet',
  imports: [Sheet, MedIcon, LevelGauge, NumberField, ConfirmDialog, Icon, Picker, Called],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pack-sheet.html',
  styleUrl: './pack-sheet.css',
})
export class PackSheet {
  protected readonly tr = tr;
  private readonly store = inject(Store);
  readonly med = input.required<{
    name: string;
    nickname?: string;
    strength: string;
    look: Look;
  }>();
  readonly pack = input.required<Pack>();
  readonly isNew = input(false);
  /** Packages that aren't stored yet, while a new medicine is being filled in. */
  readonly unsaved = input<readonly Pack[]>([]);
  /** Details filled in and confirmed: more than one when several of the same were added. */
  readonly saved = output<Pack[]>();
  /** A new package with the same brand, place and period, to fill in next. */
  readonly another = output<Pack>();
  /** Level or trashed changed while the sheet stays open. */
  readonly changed = output<Pack>();
  readonly removed = output<Pack>();
  readonly closed = output<void>();
  private readonly confirm = viewChild(ConfirmDialog);
  private readonly picker = viewChild(Picker);
  private readonly injector = inject(Injector);

  protected readonly p = linkedSignal(() => this.pack());
  protected readonly editing = linkedSignal(() => this.isNew());
  protected readonly today = this.store.today;

  protected readonly levels: Level[] = [2, 1, 0];
  protected readonly levelText = LEVEL_LABEL;
  protected readonly months = MONTHS;
  protected readonly periods: Period[] = ['days', 'weeks', 'months'];
  protected readonly dateText = dateText;
  protected readonly placeText = placeText;

  protected readonly title = computed(() =>
    [callName(this.med()) || tr('New medicine'), this.med().strength].filter(Boolean).join(', '),
  );
  protected readonly line = computed(() => packPlace(this.p()));
  protected readonly useBy = computed(() => {
    const u = useBy(this.p());
    return u && { ...u, text: useByText(this.p()) };
  });
  /** How many identical packages there are, this one included. */
  protected readonly same = computed(() => {
    const packs = this.store.packsOf(this.p().medId);
    return stacks(packs).find((s) => s.some((p) => p.id === this.p().id))?.length ?? 1;
  });
  protected readonly urgent = computed(() => needsAttention(this.p(), this.today()));
  protected readonly past = computed(() => pastUseBy(this.p(), this.today()));
  protected readonly withinText = computed(() => {
    const w = this.p().within;
    return w ? plural(w.n, ONE[w.unit], w.unit) : '';
  });

  private readonly known = computed(() => [...this.store.packs(), ...this.unsaved()]);

  /* ---- Where it is kept ---- */
  protected readonly places = computed(() => {
    const used = this.known().map((p) => p.place);
    // By what is shown: a place that was typed in Dutch is the same as the one from the list.
    const shown = new Map<string, string>();
    for (const p of [...PLACES, ...used])
      if (p && !shown.has(placeText(p))) shown.set(placeText(p), p);
    return [...shown.values()];
  });
  protected readonly otherPlace = linkedSignal({ source: this.pack, computation: () => false });

  /** Identical packages to add in one go. */
  protected readonly count = linkedSignal({ source: this.pack, computation: () => 1 });

  /* ---- Expiry: often only a month is printed, so the day is optional ---- */
  protected readonly expiry = linkedSignal(() => {
    const [y = '', m = '', d = ''] = (this.pack().expires ?? '').split('-');
    return { y, m, d };
  });
  /** Most packages only show a month, so the day stays out of the way until it's needed. */
  protected readonly showDay = linkedSignal(() => !!this.pack().expires?.split('-')[2]);
  protected readonly years = computed(() => {
    const now = Number(this.today().slice(0, 4));
    const set = new Set(Array.from({ length: 12 }, (_, i) => String(now - 1 + i)));
    if (this.expiry().y) set.add(this.expiry().y);
    return [...set].sort();
  });
  protected readonly daysInMonth = computed(() => {
    const { y, m } = this.expiry();
    const n = m ? lastDayOfMonth(Number(y || 2028), Number(m)) : 31;
    return Array.from({ length: n }, (_, i) => String(i + 1).padStart(2, '0'));
  });
  protected readonly error = linkedSignal({ source: this.pack, computation: () => '' });

  protected setExpiry(part: 'y' | 'm' | 'd', value: string): void {
    const e = { ...this.expiry(), [part]: value };
    if (e.d && e.m && Number(e.d) > lastDayOfMonth(Number(e.y || 2028), Number(e.m))) e.d = '';
    this.expiry.set(e);
    this.error.set('');
  }

  /* ---- Opened ---- */
  protected readonly openedOn = computed(() => {
    const o = this.p().opened;
    return !o ? 'no' : o === this.today() && !this.pickDate() ? 'today' : 'earlier';
  });
  protected readonly pickDate = linkedSignal({ source: this.pack, computation: () => false });

  protected setOpened(choice: 'no' | 'today' | 'earlier'): void {
    this.pickDate.set(choice === 'earlier');
    this.patch({
      opened:
        choice === 'no'
          ? null
          : choice === 'earlier'
            ? (this.p().opened ?? this.today())
            : this.today(),
    });
    // Straight on to the picker, as soon as its field is on the screen.
    if (choice === 'earlier')
      afterNextRender(() => this.picker()?.open(), { injector: this.injector });
  }

  protected setUnit(unit: string): void {
    this.patch({ within: unit ? { n: this.p().within?.n ?? 4, unit: unit as Period } : null });
  }

  protected patch(change: Partial<Pack>): void {
    this.p.update((p) => ({ ...p, ...change }));
  }

  /** A change from the overview is stored right away. */
  protected change(change: Partial<Pack>): void {
    this.patch(change);
    this.changed.emit(this.p());
  }

  protected save(): void {
    const { y, m, d } = this.expiry();
    if ((y || m || d) && !(y && m)) {
      this.error.set(tr('Pick a month and a year, or leave the date empty.'));
      return;
    }
    const pack: Pack = {
      ...this.p(),
      place: placeOf(this.p().place),
      brand: this.p().brand.trim(),
      expires: y ? [y, m, d].filter(Boolean).join('-') : null,
    };
    // An opened package is one of a kind.
    const copies = this.isNew() && !pack.opened ? this.count() - 1 : 0;
    this.saved.emit([
      pack,
      ...Array.from({ length: copies }, () => ({ ...pack, id: crypto.randomUUID() })),
    ]);
  }

  protected addAnother(): void {
    this.another.emit(newPack(this.p().medId, this.p()));
  }

  protected async remove(): Promise<void> {
    const yes = await this.confirm()?.ask(
      tr('Delete this package? To keep a record of it, mark it as trashed instead.'),
      tr('Delete'),
    );
    if (yes) this.removed.emit(this.pack());
  }
}
