import type { Page } from '@playwright/test';

/** Friday 25 December 2026, in the afternoon. */
export const NOW = new Date(2026, 11, 25, 15, 0);

const plan = (p: object) => ({
  from: '2026-12-14',
  start: '2026-12-14',
  kind: 'daily',
  doses: {},
  weekdays: [],
  steps: [],
  keepLast: false,
  ...p,
});
const med = (id: string, name: string, look: [string, string, string, string?], m: object) => ({
  id,
  name,
  type: 'pill',
  strength: '',
  notes: '',
  unit: 'ml',
  extra: false,
  extraAmount: 1,
  stopped: null,
  look: { shape: look[0], a: look[1], b: look[2], text: look[3] ?? '' },
  ...m,
});
const every2 = [
  { amount: 1, days: 1 },
  { amount: 0, days: 1 },
];
/** Made-up medicines, one of every kind. */
const meds = [
  med('d3', 'Vitamin D3', ['round', '#F2C230', '#E8862E', 'D3'], {
    strength: '25 µg',
    plans: [plan({ doses: { morning: 1 } })],
  }),
  med('pr', 'Prednisolone', ['oval', '#FFFFFF', '#4C8FE0'], {
    strength: '5 mg',
    notes: 'Take with food',
    plans: [
      plan({
        kind: 'taper',
        start: '2026-12-20',
        from: '2026-12-20',
        doses: { morning: 0 },
        steps: [3, 2, 1].map((amount) => ({ amount, days: 3 })),
      }),
    ],
  }),
  med('ir', 'Iron drops', ['drops', '#2A9D8F', '#8FDACD'], {
    type: 'liquid',
    unit: 'drops',
    strength: '20 mg/ml',
    plans: [plan({ doses: { lunch: 20, dinner: 20 } })],
  }),
  med('om', 'Omega 3', ['capsule', '#D9483B', '#F2C230'], {
    strength: '1000 mg',
    plans: [plan({ doses: { any: 1 } })],
  }),
  med('mg', 'Magnesium', ['caplet', '#A5CDF7', '#8E63CE', 'Mg'], {
    strength: '200 mg',
    plans: [
      plan({ kind: 'alternating', start: '2026-12-21', doses: { bedtime: 1 }, steps: every2 }),
    ],
  }),
  med('cr', 'Ointment', ['tube', '#8E63CE', '#E07AA8'], {
    type: 'topical',
    strength: '1%',
    extra: true,
    plans: [plan({ doses: { morning: 1, bedtime: 1 } })],
  }),
  med('sy', 'Cough syrup', ['bottle', '#A8642A', '#7E8A97', 'C'], {
    type: 'liquid',
    extra: true,
    extraAmount: 10,
    plans: [plan({ kind: 'needed' })],
  }),
];

const pack = (id: string, medId: string, p: object) => ({
  id,
  medId,
  place: 'Home',
  brand: 'Generic',
  expires: null,
  opened: null,
  within: null,
  level: 2,
  trashed: null,
  ...p,
});
const packs = [
  pack('p1', 'sy', {
    expires: '2027-09',
    opened: '2026-12-08',
    within: { n: 4, unit: 'weeks' },
    level: 0,
  }),
  pack('p2', 'pr', { expires: '2027-08', level: 1 }),
  pack('p3', 'pr', { expires: '2027-03', place: 'Work bag', brand: 'House brand' }),
  pack('p4', 'cr', { expires: '2026-11', trashed: '2026-11-20' }),
];

const logs: object[] = [];
const log = (medId: string, day: string, moment: string | null, o: object = {}) =>
  logs.push({
    id: moment ? `${medId}|${day}|${moment}` : `${medId}${day}${logs.length}`,
    medId,
    day,
    moment,
    status: 'taken',
    amount: 1,
    spots: [],
    at: `${day}T09:00:00.000Z`,
    ...o,
  });
for (let d = 14; d <= 24; d++) {
  const day = `2026-12-${d}`;
  log('d3', day, 'morning');
  log('om', day, 'any');
  if (d >= 20) log('pr', day, 'morning', { amount: d < 23 ? 3 : 2 });
  log('ir', day, 'lunch', { amount: 20 });
  if (d !== 22) log('ir', day, 'dinner', { amount: 20 });
  if (d === 21) log('mg', day, 'bedtime');
  if (d === 23) log('mg', day, 'bedtime', { status: 'skipped' });
  log('cr', day, 'morning', { spots: ['Left elbow', 'Right elbow'] });
  if (d !== 24) log('cr', day, 'bedtime', { spots: ['Left elbow', 'Upper back'] });
}
log('d3', '2026-12-25', 'morning');
log('cr', '2026-12-25', null, { spots: ['Right hand', 'Left ankle'] });
log('sy', '2026-12-23', null, { amount: 10 });

/** Fills the app's own database, then opens the app on it. */
export async function openSeeded(page: Page): Promise<void> {
  await page.clock.setFixedTime(NOW);
  await page.goto('/');
  await page.getByRole('heading', { name: 'Your box is still empty' }).waitFor();
  await page.evaluate(
    (tables) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('doosje');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction(Object.keys(tables), 'readwrite');
          for (const [name, rows] of Object.entries(tables))
            for (const row of rows) tx.objectStore(name).put(row);
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onabort = () => reject(tx.error);
        };
      }),
    { meds, packs, logs },
  );
  await page.reload();
  await page.getByText('of 6 taken').waitFor();
}
