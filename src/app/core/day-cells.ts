import { Day, longDay } from './days';
import { isCounted } from './med-types';
import { Med, callName } from './models';
import { Slot, amountText, isPartial, num } from './schedule';
import { Store } from './store';

export type Dot = 'all' | 'part' | 'skipped' | 'missed' | 'open' | 'optional' | 'none';
const DOT_TEXT: Record<Dot, string> = {
  all: 'taken',
  part: 'partly taken',
  skipped: 'skipped',
  missed: 'missed',
  open: 'still to come',
  optional: 'optional',
  none: 'nothing planned',
};

/** One day of one medicine, as a circle or as a number of uses. */
export interface DayCell {
  day: Day;
  dot: Dot;
  /** Uses outside the schedule. */
  uses: number;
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

/** A medicine on a row of days, and whether anything was planned on any of them. */
export function dayCells(
  store: Pick<Store, 'today' | 'slots' | 'extras'>,
  med: Med,
  days: readonly Day[],
): { planned: boolean; cells: DayCell[] } {
  const today = store.today();
  const slots = days.map((d) => store.slots(med, d));
  const planned = slots.some((d) => d.length);
  const amounts = slots.map((d) => Math.max(0, ...d.map((s) => s.amount)));
  const top = Math.max(...amounts);
  // Show the amount only when it changes between these days, as in a taper.
  const varies = isCounted(med) && amounts.some((a) => a > 0 && a !== top);
  const cells = days.map((day, i): DayCell => {
    const uses = store.extras(med.id, day).length;
    const dot = dotOf(slots[i]);
    const amount = varies ? amounts[i] : 0;
    const parts = planned ? [dot === 'open' && day < today ? 'not logged' : DOT_TEXT[dot]] : [];
    if (amount) parts.push(amountText(med, amount));
    if (uses || !planned) parts.push(`${uses} extra ${uses === 1 ? 'use' : 'uses'}`);
    return {
      day,
      dot,
      uses,
      size: amount ? 20 + 10 * (amount / top) : 26,
      text: dot === 'skipped' ? '−' : amount ? num(amount) : '',
      // An empty day has nothing to show, and days to come can't be logged.
      tappable: slots[i].length > 0 || (day <= today && (uses > 0 || med.extra)),
      label: `${callName(med)}, ${longDay(day)}: ${parts.join(', ')}`,
    };
  });
  return { planned, cells };
}
