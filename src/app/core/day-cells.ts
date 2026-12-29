import { Day, longDay } from './days';
import { doneText, isCounted } from './med-types';
import { Med, callName } from './models';
import { Slot, amountText, isPartial, num } from './schedule';
import { Store } from './store';
import { Text, count, tr } from './i18n';

export type Dot = 'all' | 'part' | 'skipped' | 'missed' | 'open' | 'optional' | 'none';
const DOT_TEXT: Record<Exclude<Dot, 'all' | 'part'>, Text> = {
  skipped: 'skipped',
  missed: 'missed',
  open: 'still to come',
  optional: 'optional',
  none: 'nothing planned',
};

/** One day of one medicine, as a circle or a dash. */
export interface DayCell {
  day: Day;
  /** Null leaves the day empty. */
  dot: Dot | null;
  /** Whether the circle stands for uses outside a schedule. */
  used: boolean;
  /** Uses on top of the circle. */
  plus: number;
  /** Width of the circle in pixels. */
  size: number;
  text: string;
  tappable: boolean;
  label: string;
}

export function dotOf(all: readonly Slot[]): Dot {
  if (!all.length) return 'none';
  // An optional dose only counts once it is logged.
  const slots = all.filter((s) => s.status !== 'optional');
  if (!slots.length) return 'optional';
  const n = (s: Slot['status']) => slots.filter((x) => x.status === s).length;
  if (n('taken') === slots.length && !slots.some(isPartial)) return 'all';
  if (n('taken')) return 'part';
  if (n('missed')) return 'missed';
  return n('open') ? 'open' : 'skipped';
}

function textOf(dot: Dot, med: Med): string {
  if (dot === 'all') return doneText([med]);
  return dot === 'part' ? tr('partly {0}', doneText([med])) : tr(DOT_TEXT[dot]);
}

/** A medicine on a row of days. */
export function dayCells(
  store: Pick<Store, 'today' | 'slots' | 'extras'>,
  med: Med,
  days: readonly Day[],
): DayCell[] {
  const today = store.today();
  const slots = days.map((d) => store.slots(med, d));
  const planned = slots.some((d) => d.length);
  const amounts = slots.map((d) => d.reduce((n, s) => n + s.amount, 0));
  const top = Math.max(...amounts);
  // Show the amount only when it changes between these days, as in a taper.
  const varies = isCounted(med) && amounts.some((a) => a > 0 && a !== top);
  return days.map((day, i): DayCell => {
    const uses = store.extras(med.id, day).length;
    const dot = dotOf(slots[i]);
    const amount = varies ? amounts[i] : 0;
    const parts = planned
      ? [dot === 'open' && day < today ? tr('not logged') : textOf(dot, med)]
      : [];
    if (amount) parts.push(amountText(med, amount));
    if (uses || !planned) parts.push(count(uses, 'extra use', 'extra uses'));
    // Without a dose, the uses are the circle. Days to come of an unplanned medicine stay empty.
    const used = dot === 'none' && uses > 0;
    return {
      day,
      dot: used ? 'all' : !planned && day > today ? null : dot,
      used,
      plus: used ? 0 : uses,
      size: amount ? 20 + 10 * (amount / top) : 26,
      text: used ? num(uses) : dot === 'skipped' ? '−' : amount ? num(amount) : '',
      // An empty day has nothing to show, and days to come can't be logged.
      tappable: slots[i].length > 0 || (day <= today && (uses > 0 || med.extra)),
      label: `${callName(med)}, ${longDay(day)}: ${parts.join(', ')}`,
    };
  });
}
