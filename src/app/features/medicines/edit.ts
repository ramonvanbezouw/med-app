import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { Location } from '@angular/common';
import { Router } from '@angular/router';
import { WEEKDAYS, addDays, shortDay } from '../../core/days';
import { TYPES, sideOf } from '../../core/med-types';
import {
  CATEGORIES,
  CATEGORY_LABEL,
  Look,
  MED_TYPES,
  MOMENTS,
  MOMENT_LABEL,
  MedType,
  Moment,
  Pack,
  Step,
  categoryOf,
} from '../../core/models';
import { capital, daysText, stepRhythm, stepWhat, stepsLength, unitOf } from '../../core/schedule';
import { lastAdded, newPack, placeText, useBy, useByText } from '../../core/packs';
import { Store } from '../../core/store';
import { INKS, PALETTE } from '../../shared/colors';
import { Icon } from '../../shared/icon';
import { LevelGauge } from '../../shared/level';
import { MedIcon } from '../../shared/med-icon';
import { Picker } from '../../shared/picker';
import { NumberField } from '../../shared/number-field';
import { Stairs } from '../../shared/stairs';
import {
  Draft,
  DraftKind,
  LOOK_FOR,
  SHAPES_FOR,
  draftOf,
  newDraft,
  scheduleProblem,
  toMed,
  toggleMoment,
  withKind,
  withType,
} from './draft';
import { PackSheet } from './pack-sheet';
import { Text, count, tr } from '../../core/i18n';

/** Adding or editing a medicine in three steps. The step is in the address, so back goes back one. */
@Component({
  selector: 'app-edit',
  imports: [Icon, MedIcon, LevelGauge, NumberField, Stairs, PackSheet, Picker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './edit.html',
  styleUrl: './edit.css',
})
export class EditPage implements OnInit {
  protected readonly tr = tr;
  protected readonly store = inject(Store);
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  /** Missing for a new medicine. */
  readonly id = input<string>();
  readonly step = input<string>();
  private readonly newId = crypto.randomUUID();

  /** A new medicine starts as the first type in the list. */
  protected readonly draft = signal<Draft>(withType(newDraft(this.store.today()), MED_TYPES[0]));
  protected readonly packs = signal<Pack[]>([]);
  protected readonly openPack = signal<{ pack: Pack; isNew: boolean } | null>(null);
  protected readonly problem = signal('');
  private saving = false;
  /** False when the app was opened at this address, with no earlier page to go back to. */
  private readonly fromApp = this.router.navigated;

  protected readonly existing = computed(() => {
    const id = this.id();
    return id ? this.store.med(id) : undefined;
  });
  /** Later steps need a name, so opening one directly starts at the first. */
  protected readonly at = computed(() => {
    const n = Number(this.step() ?? 1);
    return this.draft().name.trim() && (n === 2 || n === 3) ? n : 1;
  });
  protected readonly title = computed(
    () =>
      [
        this.existing() ? tr('Edit medicine') : tr('Add medicine'),
        tr('Choose a look'),
        tr('Set a schedule'),
      ][this.at() - 1],
  );

  protected readonly types = MED_TYPES.map((value) => ({
    value,
    label: TYPES[value].label,
    look:
      value === 'liquid'
        ? { ...LOOK_FOR.liquid, shape: 'bottle' as const, a: PALETTE[10].hex, b: PALETTE[11].hex }
        : LOOK_FOR[value],
  }));
  protected readonly categories = CATEGORIES.map((value) => ({
    value,
    label: CATEGORY_LABEL[value].one,
  }));
  protected readonly category = computed(() => categoryOf(this.draft()));
  protected readonly info = computed(() => TYPES[this.draft().type]);
  protected readonly strengthTip = computed(() => {
    const { size, strength } = this.info();
    return size ? tr('0.5 mm') : strength;
  });
  protected readonly howMuch = computed(() => {
    const side = sideOf(this.draft());
    return tr(side ? `How much per ${side}?` : 'How much?');
  });
  protected readonly palette = PALETTE;
  /** `undefined` picks a readable color for each half. */
  protected readonly inks: { hex: string | undefined; name: Text }[] = [
    { hex: undefined, name: 'Automatic' },
    ...INKS,
  ];
  protected readonly shapes = computed(() => SHAPES_FOR[this.draft().type]);
  protected readonly kinds = computed(
    () =>
      [
        { value: 'daily', label: 'Every day' },
        { value: 'weekdays', label: 'Certain days' },
        { value: 'alternating', label: 'Alternating' },
        { value: 'taper', label: 'Tapering off' },
        { value: 'needed', label: 'As needed' },
        { value: 'none', label: 'No schedule yet' },
      ] satisfies { value: DraftKind; label: Text }[],
  );
  /** Whether the chosen kind has doses to plan. */
  protected readonly scheduled = computed(() => !['needed', 'none'].includes(this.draft().kind));
  protected readonly momentList = MOMENTS;
  protected readonly momentText = MOMENT_LABEL;
  protected readonly weekdays = WEEKDAYS;
  protected readonly chosen = computed(() =>
    MOMENTS.filter((m) => this.draft().doses[m] !== undefined),
  );
  protected readonly length = computed(() => stepsLength(this.draft().steps));
  /** Half tablets are common; liquids go by whole ones, or type the exact amount. */
  protected readonly by = computed(() => (this.draft().type === 'pill' ? 0.5 : 1));

  protected readonly startText = computed(() => shortDay(this.draft().start, this.store.today()));

  ngOnInit(): void {
    const med = this.existing();
    if (med) this.draft.set(draftOf(med));
    else if (this.id()) void this.router.navigate(['/medicines'], { replaceUrl: true });
  }

  protected patch(change: Partial<Draft>): void {
    this.draft.update((d) => ({ ...d, ...change }));
    this.problem.set('');
  }
  protected look(change: Partial<Look>): void {
    this.patch({ look: { ...this.draft().look, ...change } });
  }
  protected setText(field: HTMLInputElement): void {
    // Counted in characters, so an emoji or accent isn't cut in half.
    const text = [...field.value.trim()].slice(0, 2).join('');
    field.value = text;
    this.look({ text });
  }
  protected setType(type: MedType): void {
    this.patch(withType(this.draft(), type));
  }
  protected setKind(kind: DraftKind): void {
    if (kind === this.draft().kind) return;
    this.patch(withKind(this.draft(), kind, this.store.today()));
    this.showStep(kind === 'taper' ? 0 : -1);
  }
  /** Picking a day in the past is for planning the days since then. */
  protected setStart(day: string): void {
    const start = day || this.store.today();
    this.patch({ start, past: start < this.store.today() });
  }
  protected toggleMoment(m: Moment): void {
    this.patch(toggleMoment(this.draft(), m));
  }
  protected setDose(m: Moment, n: number): void {
    this.patch({ doses: { ...this.draft().doses, [m]: n } });
  }
  protected toggleDay(d: number): void {
    const w = this.draft().weekdays;
    this.patch({ weekdays: w.includes(d) ? w.filter((x) => x !== d) : [...w, d] });
  }
  protected setStep(i: number, change: Partial<Step>): void {
    this.patch({ steps: this.draft().steps.map((s, j) => (j === i ? { ...s, ...change } : s)) });
  }
  /** The step of a taper that is open, or -1. */
  protected readonly openStep = signal(-1);
  /** Whether the length of the open step is filled in by the week. */
  protected readonly inWeeks = signal(true);
  protected showStep(i: number): void {
    this.openStep.set(i);
    if (i >= 0) this.inWeeks.set(this.draft().steps[i].days % 7 === 0);
  }
  protected setLength(i: number, n: number, weeks: boolean): void {
    this.setStep(i, { days: weeks ? n * 7 : n });
  }
  /** Another unit keeps the number: 2 weeks become 2 days. */
  protected setUnit(i: number, weeks: boolean): void {
    if (weeks === this.inWeeks()) return;
    const { days } = this.draft().steps[i];
    this.setLength(i, weeks ? Math.min(days, 52) : days / 7, weeks);
    this.inWeeks.set(weeks);
  }
  protected readonly count = count;
  protected readonly placeText = placeText;
  protected readonly daysText = daysText;
  protected readonly stepRhythm = stepRhythm;
  protected readonly stepWhat = stepWhat;
  protected readonly capital = capital;
  protected readonly endText = computed(() => {
    const d = this.draft();
    const end = addDays(d.start, stepsLength(d.steps) - 1);
    return tr('until {0}', shortDay(end, this.store.today()));
  });
  protected with(doses: Step['doses'], m: Moment, n: number): Step['doses'] {
    return { ...doses, [m]: n };
  }
  protected toggleStepMoment(i: number, m: Moment): void {
    const doses = { ...this.draft().steps[i].doses };
    if (doses[m] !== undefined) delete doses[m];
    else doses[m] = Object.values(doses)[0] ?? 1;
    this.setStep(i, { doses });
  }
  protected toggleStepDay(i: number, d: number): void {
    const w = this.draft().steps[i].weekdays ?? [];
    this.setStep(i, { weekdays: w.includes(d) ? w.filter((x) => x !== d) : [...w, d] });
  }
  protected addStep(): void {
    if (this.draft().kind === 'taper') {
      this.patch({ steps: [...this.draft().steps, { ...this.draft().steps.at(-1)! }] });
      this.showStep(this.draft().steps.length - 1);
      return;
    }
    const last = this.draft().steps.at(-1) ?? { amount: 1, days: 1 };
    const amount =
      this.draft().kind === 'taper'
        ? Math.max(last.amount - (last.amount > 1 ? 1 : 0.5), 0)
        : last.amount;
    this.patch({ steps: [...this.draft().steps, { amount, days: last.days }] });
  }
  protected removeStep(i: number): void {
    this.openStep.set(-1);
    this.patch({ steps: this.draft().steps.filter((_, j) => j !== i) });
  }
  protected unit(n: number): string {
    return unitOf(this.draft(), n);
  }
  protected packDate(p: Pack): string {
    return useBy(p) ? tr('Use by {0}', useByText(p, true)) : tr('No date');
  }

  protected addPack(): void {
    this.openPack.set({ pack: newPack(this.newId, lastAdded(this.packs())), isNew: true });
  }
  /** Replaces the ones already listed and adds the rest. */
  protected putPacks(packs: Pack[]): void {
    this.packs.update((l) => [
      ...new Map([...l, ...packs].map((p): [string, Pack] => [p.id, p])).values(),
    ]);
  }
  protected dropPack(pack: Pack): void {
    this.packs.update((l) => l.filter((p) => p.id !== pack.id));
    this.openPack.set(null);
  }

  protected back(): void {
    if (this.at() > 1) this.location.back();
    else this.leave();
  }

  protected next(): void {
    if (!this.draft().name.trim()) return this.problem.set(tr('Give it a name first.'));
    void this.router
      .navigate([], { queryParams: { step: this.at() + 1 } })
      .then(() => scrollTo({ top: 0 }));
  }

  protected async save(): Promise<void> {
    if (!this.draft().name.trim()) return this.problem.set(tr('Give it a name first.'));
    const problem = scheduleProblem(this.draft());
    if (problem) {
      this.problem.set(problem);
      return;
    }
    // A second tap while storing must not add it twice or leave twice.
    if (this.saving) return;
    this.saving = true;
    const med = toMed(this.draft(), this.id() ?? this.newId, this.store.today(), this.existing());
    const ok = await this.store.saveMed(med, this.existing() ? [] : this.packs());
    this.saving = false;
    if (ok) this.leave();
  }

  /** Back to where this started, past the steps in the browser's history. */
  private leave(): void {
    if (this.fromApp) this.location.historyGo(-Math.max(Number(this.step() ?? 1), 1));
    else void this.router.navigate(['/medicines'], { replaceUrl: true });
  }
}
