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
  signal,
  viewChild,
} from '@angular/core';
import { Called } from '../../shared/called';
import { MONTHS, lastDayOfMonth } from '../../core/days';
import { LEVEL_LABEL, Level, Look, Pack, Period, callName } from '../../core/models';
import { dateText, pastUseBy, needsAttention, useBy, useByText } from '../../core/packs';
import { Store } from '../../core/store';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { Icon } from '../../shared/icon';
import { LevelGauge } from '../../shared/level';
import { MedIcon } from '../../shared/med-icon';
import { NumberField } from '../../shared/number-field';
import { Picker } from '../../shared/picker';
import { Sheet } from '../../shared/sheet';

export function newPack(medId: string): Pack {
  return {
    id: crypto.randomUUID(),
    medId,
    place: 'Home',
    brand: '',
    expires: null,
    opened: null,
    within: null,
    level: 2,
    trashed: null,
  };
}

/** "Home, House brand" */
export function packPlace(p: Pack): string {
  return [p.place, p.brand].filter(Boolean).join(', ');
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
  private readonly store = inject(Store);
  readonly med = input.required<{
    name: string;
    nickname?: string;
    strength: string;
    look: Look;
  }>();
  readonly pack = input.required<Pack>();
  readonly isNew = input(false);
  /** Details filled in and confirmed. */
  readonly saved = output<Pack>();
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

  protected readonly title = computed(() =>
    [callName(this.med()) || 'New medicine', this.med().strength].filter(Boolean).join(', '),
  );
  protected readonly line = computed(() => packPlace(this.p()));
  protected readonly useBy = computed(() => {
    const u = useBy(this.p());
    return u && { ...u, text: useByText(this.p()) };
  });
  protected readonly urgent = computed(() => needsAttention(this.p(), this.today()));
  protected readonly past = computed(() => pastUseBy(this.p(), this.today()));
  protected readonly withinText = computed(() => {
    const w = this.p().within;
    return w ? `${w.n} ${w.n === 1 ? w.unit.slice(0, -1) : w.unit}` : '';
  });

  /* ---- Where it is kept ---- */
  protected readonly places = computed(() => {
    const used = this.store.packs().map((p) => p.place);
    return [...new Set(['Home', 'Work bag', ...used])].filter(Boolean);
  });
  protected readonly otherPlace = signal(false);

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
  protected readonly error = signal('');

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
  protected readonly pickDate = signal(false);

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
      this.error.set('Pick a month and a year, or leave the date empty.');
      return;
    }
    this.saved.emit({
      ...this.p(),
      place: this.p().place.trim(),
      brand: this.p().brand.trim(),
      expires: y ? [y, m, d].filter(Boolean).join('-') : null,
    });
  }

  protected async remove(): Promise<void> {
    const yes = await this.confirm()?.ask(
      'Delete this package? To keep a record of it, mark it as trashed instead.',
      'Delete',
    );
    if (yes) this.removed.emit(this.pack());
  }
}
