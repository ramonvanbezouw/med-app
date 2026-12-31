import AxeBuilder from '@axe-core/playwright';
import { Locator, Page, expect, test } from '@playwright/test';
import { NOW, openSeeded } from './seed';

test('adds a medicine step by step and logs it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Add a medicine' }).click();
  await page.getByRole('button', { name: 'Pill', exact: true }).click();

  await page.getByRole('button', { name: /^Next/ }).click();
  await expect(page.getByRole('alert')).toHaveText('Give it a name first.');
  await page.getByLabel('Name', { exact: true }).fill('Vitamin D3');
  await page.getByLabel('Strength').fill('25 µg');
  await page.getByRole('button', { name: 'Add a package' }).click();
  const sheet = page.getByRole('dialog', { name: 'Package details' });
  await sheet.getByRole('button', { name: 'Work bag' }).click();
  await sheet.getByLabel('Month').selectOption('March');
  await sheet.getByRole('button', { name: 'Save package' }).click();
  await expect(sheet.getByRole('alert')).toContainText('Pick a month and a year');
  await sheet.getByLabel('Year').selectOption({ index: 5 });
  await sheet.getByRole('button', { name: 'Save package' }).click();
  await page.getByRole('button', { name: /^Next/ }).click();

  await page.getByRole('button', { name: 'Capsule' }).click();
  await page.getByLabel('Letters on it').fill('D3');
  await page.getByRole('button', { name: /^Next/ }).click();

  // The browser's own back goes back one step and keeps what was filled in.
  await page.goBack();
  await expect(page.getByLabel('Letters on it')).toHaveValue('D3');
  await page.getByRole('button', { name: /^Next/ }).click();

  await page.getByRole('button', { name: 'Bedtime' }).click();
  await page.getByLabel('Bedtime, amount', { exact: true }).fill('1,5');
  await page.getByRole('button', { name: 'Save medicine' }).click();

  // Back where it started, with both doses on the list.
  await expect(page.getByRole('heading', { name: 'Today', exact: true })).toBeVisible();
  await expect(page.getByText('0 of 2 done')).toBeVisible();
  await page.getByRole('button', { name: 'Vitamin D3 1.5 capsules' }).click();
  await expect(page.getByText('1 of 2 done')).toBeVisible();

  await page.reload();
  await expect(page.getByText('1 of 2 done')).toBeVisible();
  await page.getByRole('link', { name: 'Inventory' }).click();
  await expect(page.getByRole('link', { name: /Vitamin D3.*Work bag.*Exp Mar/ })).toBeVisible();
});

test('starts with a topical when adding a medicine', async ({ page }) => {
  await page.goto('/#/medicines/new');
  const first = page.locator('.types button').first();
  await expect(first).toHaveText('Topical');
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  const toSchedule = async () => {
    await page.getByLabel('Name', { exact: true }).fill('Test');
    await page.getByRole('button', { name: /^Next/ }).click();
    await page.getByRole('button', { name: /^Next/ }).click();
  };
  const extra = page.getByRole('switch', { name: 'Also use whenever you like' });
  await toSchedule();
  await expect(extra).toBeChecked();

  // Another type has its own usual settings, as if it was there from the start.
  await page.goBack();
  await page.goBack();
  await page.getByRole('button', { name: 'Pill', exact: true }).click();
  await toSchedule();
  await expect(extra).not.toBeChecked();
  await expect(page.getByLabel('Morning, amount', { exact: true })).toHaveValue('1');
});

test('adds a nasal spray, counted in sprays', async ({ page }) => {
  await page.goto('/#/medicines/new');
  await page.getByRole('button', { name: 'Nasal spray' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Xylometazoline');
  await page.getByRole('button', { name: /^Next/ }).click();
  await expect(page.getByRole('heading', { name: 'First color' })).toBeVisible();
  // There is only one shape, so nothing to choose.
  await expect(page.getByRole('heading', { name: 'Shape' })).toHaveCount(0);
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByLabel('Morning, amount', { exact: true }).fill('2');
  await page.getByRole('button', { name: 'Save medicine' }).click();
  await expect(page.getByText('Morning, every day')).toBeVisible();
  await page.getByRole('link', { name: 'Today' }).click();
  await page.getByRole('button', { name: 'Xylometazoline 2 sprays' }).click();
  await expect(page.getByText('1 of 1 done')).toBeVisible();
  await page.reload();
  await expect(page.getByText('1 of 1 done')).toBeVisible();
});

test('asks which eye drops were for, and starts with the same side next time', async ({ page }) => {
  await page.goto('/#/medicines/new');
  await page.getByRole('button', { name: 'Eye drops' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Tears');
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByRole('button', { name: /^Next/ }).click();
  await expect(page.getByRole('heading', { name: 'How much per eye?' })).toBeVisible();
  await page.getByRole('button', { name: 'Bedtime' }).click();
  await page.getByRole('button', { name: 'Save medicine' }).click();
  await expect(page.getByText('Morning and bedtime, every day')).toBeVisible();
  await page.getByRole('link', { name: 'Today' }).click();
  await page.getByRole('button', { name: 'Tears 1 drop' }).first().click();
  const sheet = page.getByRole('dialog', { name: 'Which eye?' });
  await expect(sheet.getByRole('button', { name: 'Save' })).toBeDisabled();
  await sheet.getByRole('button', { name: 'Both' }).click();
  await sheet.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('button', { name: 'Morning Used' }).click();
  await expect(page.getByRole('button', { name: 'Tears 1 drop, both eyes' })).toBeVisible();

  await page.getByRole('button', { name: 'Tears 1 drop', exact: true }).click();
  await expect(sheet.getByRole('button', { name: 'Both' })).toHaveAttribute('aria-pressed', 'true');
  await sheet.getByRole('button', { name: 'Left' }).click();
  await sheet.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('button', { name: 'Bedtime Used' }).click();
  await expect(page.getByRole('button', { name: 'Tears 1 drop, left eye' })).toBeVisible();
});

test('adds an interdental pick under body care', async ({ page }) => {
  await page.goto('/#/medicines/new');
  await page.getByRole('button', { name: 'Teeth' }).click();
  await expect(page.getByRole('button', { name: 'Body care' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByLabel('Name', { exact: true }).fill('Soft picks');
  await page.getByLabel('Size (optional)').fill('0.4 mm');
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByRole('button', { name: 'Interdental' }).click();
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByRole('button', { name: 'Save medicine' }).click();
  await page.getByRole('link', { name: 'Today' }).click();
  await page.getByRole('button', { name: 'Soft picks 1 use' }).click();
  await expect(page.getByText('1 of 1 done')).toBeVisible();
});

test('keeps a patch in one place, and shows where the last one was', async ({ page }) => {
  await page.goto('/#/medicines/new');
  await page.getByRole('button', { name: 'Patch', exact: true }).click();
  await page.getByLabel('Name', { exact: true }).fill('Plaster');
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByRole('switch', { name: /^Also use whenever/ }).check();
  await page.getByRole('button', { name: 'Save medicine' }).click();
  await expect(page.getByText('Morning, every day')).toBeVisible();
  await page.getByRole('link', { name: 'Today' }).click();
  await page.getByRole('button', { name: 'Plaster 1 patch' }).click();
  const sheet = page.getByRole('dialog', { name: 'Where did you use it?' });
  await sheet.getByRole('button', { name: 'Belly' }).click();
  await sheet.getByRole('button', { name: 'Left thigh' }).click();
  await expect(sheet.getByRole('button', { name: 'Belly' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await sheet.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('button', { name: 'Morning Used' }).click();
  await expect(page.getByRole('button', { name: 'Plaster Left thigh' })).toBeVisible();
  await page.getByRole('button', { name: 'Log Plaster' }).click();
  await expect(sheet.getByText('Last time: left thigh.')).toBeVisible();
});

test('asks where an ointment was used, and an undo removes the use', async ({ page }) => {
  await openSeeded(page);
  await page.getByRole('button', { name: 'Log Ointment' }).click();
  const sheet = page.getByRole('dialog', { name: 'Where did you use it?' });
  await expect(sheet.getByRole('button', { name: 'Save' })).toBeDisabled();
  await sheet.getByRole('button', { name: 'Left ankle' }).click();
  await sheet.getByRole('button', { name: 'Lower back' }).click();
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('2× today')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('1× today')).toBeVisible();

  // Closing without saving logs nothing.
  await page.getByRole('button', { name: 'Log Ointment' }).click();
  await expect(sheet).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(page.getByText('1× today')).toBeVisible();
});

test('shows the uses of a "whenever you like" medicine on Today', async ({ page }) => {
  await openSeeded(page);
  const row = (uses: string) => page.getByRole('button', { name: `Cough syrup ${uses}× today` });
  // Nothing to look at yet, so this logs the first one.
  await row('0').click();
  await expect(row('1')).toBeVisible();
  // One use opens right away, and nothing is added.
  await row('1').click();
  const use = page.getByRole('dialog', { name: 'Change this use' });
  await expect(use.getByLabel('When did you use it?')).toHaveValue('15:00');
  await page.keyboard.press('Escape');
  await expect(use).toBeHidden();
  await expect(row('1')).toBeVisible();
  // More of them are listed first.
  await page.getByRole('button', { name: 'Log Cough syrup' }).click();
  await row('2').click();
  const list = page.getByRole('dialog', { name: 'Cough syrup' });
  await expect(list.getByRole('button', { name: /^Change .*15:00/ })).toHaveCount(2);
  await list.getByRole('button', { name: 'Remove' }).first().click();
  await list.getByRole('button', { name: 'Close' }).click();
  await expect(row('1')).toBeVisible();
});

test('shows on one body where everything was used that day', async ({ page }) => {
  await openSeeded(page);
  const figure = page.locator('app-together-figure');
  await expect(figure.getByRole('listitem')).toHaveText(/Ointment\s*Right hand, left ankle/);
  await expect(figure.locator('.area.on')).toHaveCount(2);
  await expect(figure.locator('pattern')).toHaveCount(0);
  // Another topical on both hands shares the right one with the ointment.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const req = indexedDB.open('doosje');
        req.onsuccess = () => {
          const tx = req.result.transaction(['meds', 'logs'], 'readwrite');
          const [meds, logs] = [tx.objectStore('meds'), tx.objectStore('logs')];
          const med = meds.get('cr');
          med.onsuccess = () => {
            const look = { ...med.result.look, b: '#4C8FE0' };
            meds.put({ ...med.result, id: 'hc', name: 'Hand cream', look });
            logs.put({
              id: 'hc1',
              medId: 'hc',
              day: '2026-12-25',
              moment: null,
              status: 'taken',
              amount: 1,
              spots: ['Left hand', 'Right hand'],
              at: '2026-12-25T09:00:00.000Z',
            });
          };
          tx.oncomplete = () => {
            req.result.close();
            resolve();
          };
        };
      }),
  );
  await page.reload();
  await expect(figure.getByRole('listitem')).toHaveCount(2);
  await expect(figure.locator('.area.on')).toHaveCount(3);
  await expect(figure.locator('pattern')).toHaveCount(1);
  await expect(figure.locator('pattern rect')).toHaveCount(2);
  const widths = () =>
    figure.locator('pattern rect').evaluateAll((l) => l.map((e) => +e.getAttribute('width')!));
  let [one, other] = await widths();
  expect(one).toBeCloseTo(other);

  // A second use of the hand cream makes its stripes wider, and is counted.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const req = indexedDB.open('doosje');
        req.onsuccess = () => {
          const tx = req.result.transaction('logs', 'readwrite');
          const logs = tx.objectStore('logs');
          const first = logs.get('hc1');
          first.onsuccess = () => logs.put({ ...first.result, id: 'hc2', spots: ['Right hand'] });
          tx.oncomplete = () => {
            req.result.close();
            resolve();
          };
        };
      }),
  );
  await page.reload();
  await expect(figure.getByRole('listitem').filter({ hasText: 'Hand cream' })).toHaveText(
    /2× right hand\s*1× left hand/,
  );
  [one, other] = (await widths()).sort((a, b) => b - a);
  expect(one).toBeGreaterThan(other * 1.5);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('explains only the circles that are used in the week by medicine', async ({ page }) => {
  await openSeeded(page);
  await page.getByRole('link', { name: 'Week' }).click();
  const legend = page.locator('.legend');
  await expect(legend).toContainText('Partly done');
  await expect(legend).toContainText('Optional');
  await page.getByRole('button', { name: 'Next week' }).click();
  await expect(legend).toContainText('Not logged yet');
  await expect(legend).not.toContainText('Partly done');
});

test('corrects a missed dose in the week view', async ({ page }) => {
  await openSeeded(page);
  await page.getByRole('link', { name: 'Week' }).click();
  await page.getByRole('button', { name: 'By time of day' }).click();
  const missed = page.locator('.cell .mark.missed');
  await expect(missed).toHaveCount(1);
  await page
    .getByRole('button', { name: 'Iron drops, Tuesday 22 December, dinner: missed' })
    .click();
  const sheet = page.getByRole('dialog', { name: 'Iron drops' });
  await expect(sheet.getByText('Marked as missed')).toBeVisible();
  await sheet.getByRole('button', { name: 'Took it' }).click();
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(
    page.getByRole('button', { name: 'Iron drops, Tuesday 22 December, dinner: taken' }),
  ).toBeVisible();
  await expect(missed).toHaveCount(0);
});

test('marks an unlogged dose as missed when the day is over', async ({ page }) => {
  await openSeeded(page);
  await page.clock.setFixedTime(new Date(NOW.getTime() + 24 * 3600 * 1000));
  await page.reload();
  await expect(page.getByText('Saturday 26 December')).toBeVisible();
  await page.getByRole('link', { name: 'Week' }).click();
  await page.getByRole('button', { name: 'By time of day' }).click();
  await expect(
    page.getByRole('button', { name: 'Omega 3, Friday 25 December, any time: missed' }),
  ).toBeVisible();
});

test('marks a package as trashed and lists it apart', async ({ page }) => {
  await openSeeded(page);
  await page.getByRole('link', { name: 'Medicines', exact: true }).click();
  await expect(page.getByRole('link', { name: /^Cough syrup/ })).toContainText('1 package');
  await page.getByRole('link', { name: 'Inventory' }).click();
  await page.getByRole('link', { name: /^Cough syrup/ }).click();
  await page.getByRole('button', { name: /^Home.*Generic/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Cough syrup package' });
  await expect(sheet.getByText('Use by 5 January 2027')).toBeVisible();
  await sheet.getByRole('button', { name: 'Mark as trashed' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByText('No packages left')).toBeVisible();
  await page.getByRole('link', { name: 'Medicines', exact: true }).click();
  await expect(page.getByRole('link', { name: /^Cough syrup/ })).not.toContainText('package');
  await page.getByRole('link', { name: 'Inventory' }).click();
  await page.getByRole('link', { name: /^Prednisolone/ }).click();
  await page.getByRole('link', { name: 'Back to inventory' }).click();
  await page.getByRole('button', { name: 'Show 2 trashed packages' }).click();
  await expect(page.getByRole('button', { name: /Cough syrup.*Trashed Today/ })).toBeVisible();
});

test('lists all packages of a medicine in one item, soonest first', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/inventory');
  const item = page.getByRole('link', { name: /^Prednisolone/ });
  await expect(item.getByRole('listitem')).toHaveText([/Work bag.*Mar 2027/, /Home.*Aug 2027/]);
  await item.click();
  await expect(page.getByRole('heading', { name: 'Prednisolone' })).toBeVisible();
  const packs = page.getByRole('listitem').getByRole('button');
  await expect(packs).toHaveText([/Work bag.*Mar 2027/, /Home.*Aug 2027/]);
  for (const p of await packs.all())
    expect((await p.boundingBox())!.height).toBeGreaterThanOrEqual(80);
  await packs.nth(1).click();
  const sheet = page.getByRole('dialog', { name: 'Prednisolone package' });
  await expect(sheet.getByText('Use by August 2027')).toBeVisible();
});

test('keeps a brand together in the inventory, and leaves out a missing date', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/medicines/pr');
  await page.getByRole('button', { name: /^Work bag/ }).click();
  await page.getByRole('button', { name: 'Add another like this' }).click();
  await page.getByRole('button', { name: 'Save package' }).click();
  await expect(page.getByRole('button', { name: /^Work bag House brand/ })).toHaveCount(2);
  await page.getByRole('link', { name: 'Inventory' }).click();
  const rows = page.getByRole('link', { name: /^Prednisolone/ }).getByRole('listitem');
  await expect(rows).toHaveText([
    /House brand.*Exp Mar 2027/,
    /House brand\s*Full/,
    /Generic.*Aug 2027/,
  ]);
  await expect(page.getByText('No date')).toHaveCount(0);
  // Each level is on the line of its own package, also below the medicine's name.
  for (const row of await rows.all()) {
    const place = (await row.getByText(/^(Work bag|Home), /).boundingBox())!;
    const level = (await row.locator('app-level').boundingBox())!;
    expect(Math.abs(place.y + place.height / 2 - level.y - level.height / 2)).toBeLessThan(4);
  }
});

test('shows identical packages as one, until one is opened', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/inventory/pr');
  await page.getByRole('button', { name: /^Work bag/ }).click();
  await page.getByRole('button', { name: 'Add another like this' }).click();
  await page.getByLabel('Month').selectOption('March');
  await page.getByLabel('Year').selectOption('2027');
  await page.getByRole('button', { name: 'More, Number of packages' }).click();
  await page.getByRole('button', { name: 'Save 2 packages' }).click();
  const packs = page.getByRole('listitem').getByRole('button');
  await expect(page.getByText('4 packages')).toBeVisible();
  await expect(packs).toHaveText([/Work bag.*×3/, /Home/]);

  await packs.first().click();
  const sheet = page.getByRole('dialog', { name: 'Prednisolone package' });
  await expect(sheet.getByText('You have 3 of these')).toBeVisible();
  await sheet.getByRole('button', { name: 'Mark as opened today' }).click();
  await expect(sheet.getByText('You have 3 of these')).toHaveCount(0);
  await expect(sheet.getByRole('button', { name: 'Mark as opened today' })).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Half' }).click();
  await page.keyboard.press('Escape');
  await expect(packs).toHaveText([/Work bag.*Half.*Opened 25 Dec/, /Work bag.*×2/, /Home/]);

  await page.getByRole('link', { name: 'Back to inventory' }).click();
  const rows = page.getByRole('link', { name: /^Prednisolone/ }).getByRole('listitem');
  await expect(rows).toHaveText([/Work bag.*Half.*Opened 25 Dec.*Mar 2027/, /×2/, /Home/]);
});

test('adds the next packages of the same brand with only a date to fill in', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/medicines/pr');
  await page.getByRole('button', { name: /^Work bag/ }).click();
  await page.getByRole('button', { name: 'Add another like this' }).click();
  const sheet = page.getByRole('dialog', { name: 'Package details' });
  await expect(sheet.getByRole('button', { name: 'Work bag' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  const brand = sheet.getByLabel('Brand (optional)');
  await expect(brand).toHaveValue('House brand');
  await sheet.getByLabel('Month').selectOption('May');
  await sheet.getByLabel('Year').selectOption('2028');
  await sheet.getByRole('button', { name: 'More, Number of packages' }).click();
  await sheet.getByRole('button', { name: 'Save 2 packages' }).click();
  await expect(
    page.getByRole('button', { name: /^Work bag.*2 of these.*House brand.*May 2028/ }),
  ).toHaveCount(1);

  // The plain button starts from the one added last.
  await page.getByRole('button', { name: 'Add a package' }).click();
  await expect(brand).toHaveValue('House brand');
  await brand.fill('New brand');
  await sheet.getByRole('button', { name: 'Save package' }).click();
  await expect(page.getByRole('button', { name: /^Work bag New brand/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: /^Work bag New brand/ })).toBeVisible();
});

test('opens the date picker for an opened package, and asks for a day only when needed', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const w = window as unknown as { picked: number };
    w.picked = 0;
    HTMLInputElement.prototype.showPicker = () => void w.picked++;
  });
  const picked = () => page.evaluate(() => (window as unknown as { picked: number }).picked);
  await openSeeded(page);
  await page.goto('/#/medicines/om');
  await page.getByRole('button', { name: 'Add a package' }).click();
  const sheet = page.getByRole('dialog', { name: 'Package details' });
  await sheet.getByRole('button', { name: 'Earlier' }).click();
  await expect.poll(picked).toBe(1);
  await sheet.getByLabel('Opened on').click();
  await expect.poll(picked).toBe(2);
  await sheet.getByLabel('Opened on').fill('2026-12-20');

  await sheet.getByLabel('Month').selectOption('March');
  await sheet.getByLabel('Year').selectOption('2027');
  await expect(sheet.getByLabel('Day, if printed')).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Add a day' }).click();
  await sheet.getByLabel('Day, if printed').selectOption('15');
  await sheet.getByRole('button', { name: 'Save package' }).click();
  await page.getByRole('button', { name: /^Home.*15 Mar/ }).click();
  const saved = page.getByRole('dialog', { name: 'Omega 3 package' });
  await expect(saved.getByText('20 December 2026')).toBeVisible();
});

test('shows the friendly name everywhere, and the full name on its own page', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/medicines/pr/edit');
  await page.getByLabel('Friendly name').fill('Pred');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pred 2 tablets' })).toBeVisible();
  await page.getByRole('link', { name: 'Week' }).click();
  await expect(page.getByRole('button', { name: /^Pred, Fri/ })).toBeVisible();
  await page.goto('/#/medicines');
  await expect(page.getByText('Prednisolone')).toHaveCount(0);
  await page.getByRole('link', { name: /^Pred/ }).click();
  await expect(page.getByRole('heading', { name: 'Pred', exact: true })).toBeVisible();
  await expect(page.getByText('Prednisolone', { exact: true })).toBeVisible();

  // Without a friendly name the full one is back.
  await page.getByRole('link', { name: 'Edit' }).click();
  await page.getByLabel('Friendly name').fill('');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Prednisolone' })).toBeVisible();
});

test('plans an ointment in steps with their own days', async ({ page }) => {
  await openSeeded(page);
  await page.getByRole('link', { name: 'Medicines' }).click();
  await page.getByRole('link', { name: /^Ointment/ }).click();
  await page.getByRole('link', { name: 'Edit' }).click();
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByRole('button', { name: 'In steps', exact: true }).click();
  const [one, two, three] = [1, 2, 3].map((n) =>
    page.getByRole('group', { name: `Step ${n}`, exact: true }),
  );
  await one.getByRole('button', { name: 'Morning', exact: true }).click();
  await two.getByRole('button', { name: /^2 Every day/ }).click();
  await two.getByRole('button', { name: 'Morning', exact: true }).click();
  await two.getByRole('button', { name: 'Every other day', exact: true }).click();
  // Counting on by the day doesn't turn into weeks at 7.
  await two.getByRole('button', { name: 'Days', exact: true }).click();
  await two.getByLabel('Length', { exact: true }).fill('7');
  await two.getByRole('button', { name: 'More, Length' }).click();
  await expect(two.getByRole('button', { name: /Bedtime 8 days/ })).toBeVisible();
  await page.getByRole('button', { name: 'Add a step' }).click();
  await three.getByRole('button', { name: 'Certain days' }).click();
  await three.getByRole('button', { name: 'Weeks', exact: true }).click();
  await expect(three.getByRole('button', { name: /^3 Mon and Thu Bedtime 8 weeks/ })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
  await page.getByRole('switch', { name: /^Schedule is optional/ }).uncheck();
  await page.getByRole('button', { name: 'Save medicine' }).click();

  await expect(page.getByText('Step 1 of 3, every day')).toBeVisible();
  await expect(page.getByText('1 Jan to 8 Jan')).toBeVisible();
  await page.getByRole('link', { name: 'Today' }).click();
  await expect(page.getByRole('button', { name: /^Ointment Routine, step 1 of 3/ })).toBeVisible();
  // The step changes on Friday: every other day from then on.
  await page.getByRole('link', { name: 'Week' }).click();
  await page.getByRole('button', { name: 'Next week' }).click();
  await expect(
    page.getByRole('button', { name: /^Ointment, Friday 1.*still to come/ }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: /^Ointment, Saturday 2.*nothing planned/ }),
  ).toBeVisible();
});

test('changing a schedule leaves the past alone', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/medicines/ir');
  await page.getByRole('link', { name: 'Edit' }).click();
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByRole('button', { name: 'Dinner', exact: true }).click();
  await page.getByRole('button', { name: 'Save medicine' }).click();
  await expect(page.getByText('Lunchtime, every day')).toBeVisible();
  await page.getByRole('link', { name: 'Week' }).click();
  await page.getByRole('button', { name: 'By time of day' }).click();
  await expect(page.getByRole('button', { name: /Iron drops, Tue.*dinner: missed/ })).toBeVisible();
  await expect(page.getByLabel(/Iron drops, Fri.*dinner/)).toHaveCount(0);
});

test('keeps scheduled doses optional until the schedule is made required', async ({ page }) => {
  await openSeeded(page);
  // The ointment's schedule is optional, so its two doses are listed but not counted.
  await expect(page.getByText('1 of 6 done')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ointment Routine, optional' })).toHaveCount(2);
  await page.goto('/#/week');
  await page.getByRole('button', { name: 'By time of day' }).click();
  await expect(
    page.getByRole('button', { name: /Ointment, Thu.*bedtime: optional/ }),
  ).toBeVisible();

  await page.goto('/#/medicines/cr/edit');
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByRole('switch', { name: /^Schedule is optional/ }).uncheck();
  await page.getByRole('button', { name: 'Save medicine' }).click();
  await expect(page.getByText('Morning and bedtime, every day, plus extra')).toBeVisible();
  await page.goto('/#/today');
  await expect(page.getByText('1 of 8 done')).toBeVisible();
  // Yesterday keeps the schedule it had.
  await page.goto('/#/week');
  await page.getByRole('button', { name: 'By time of day' }).click();
  await expect(
    page.getByRole('button', { name: /Ointment, Thu.*bedtime: optional/ }),
  ).toBeVisible();
});

test('goes back a day on Today to log what was missed', async ({ page }) => {
  await openSeeded(page);
  await expect(page.getByRole('button', { name: 'Next day' })).toBeDisabled();
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Previous day' }).click();
  await expect(page.getByRole('heading', { name: 'Tuesday', exact: true })).toBeVisible();
  await expect(page.getByText('Tuesday 22 December')).toBeVisible();
  const missed = page.getByRole('button', { name: 'Iron drops 20 drops, missed' });
  await missed.click();
  await expect(missed).toHaveCount(0);
  await page.getByRole('button', { name: 'Log Cough syrup' }).click();
  await expect(page.getByText('1× that day')).toBeVisible();
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Next day' }).click();
  await expect(page.getByRole('heading', { name: 'Today', exact: true })).toBeVisible();
  await expect(page.getByText('1 of 6 done')).toBeVisible();

  await page.getByRole('link', { name: 'Week' }).click();
  await page.getByRole('button', { name: 'By time of day' }).click();
  await expect(
    page.getByRole('button', { name: 'Iron drops, Tuesday 22 December, dinner: taken' }),
  ).toBeVisible();
});

test('opens the list of a day from its date in the week view', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/week');
  for (const view of ['By medicine', 'By time of day']) {
    await page.getByRole('button', { name: view }).click();
    await expect(page.getByRole('link', { name: /^All of/ })).toHaveCount(5);
    await page.getByRole('link', { name: 'All of Tuesday 22 December' }).click();
    await expect(page.getByRole('heading', { name: 'Tuesday', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Iron drops 20 drops, missed' })).toBeVisible();
    await page.getByRole('button', { name: 'Previous day' }).click();
    await expect(page.getByRole('heading', { name: 'Monday', exact: true })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'This week', exact: true })).toBeVisible();
  }
  await page.getByRole('link', { name: 'All of Tuesday 22 December' }).click();
  await page.getByRole('link', { name: 'Today' }).click();
  await expect(page.getByRole('heading', { name: 'Today', exact: true })).toBeVisible();
});

/** Swipes with a finger, starting in the middle of something that a tap would act on. */
async function swipe(page: Page, start: Locator, dx: number, dy = 0): Promise<void> {
  // An earlier swipe can leave the page rolling, which would carry the start off the screen.
  await start.first().scrollIntoViewIfNeeded();
  const box = (await start.first().boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const at = (n: number) => [{ x: x + (dx * n) / 5, y: y + (dy * n) / 5 }];
  const touch = await page.context().newCDPSession(page);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
  for (let n = 1; n <= 5; n++)
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(n) });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

test('folds a moment once everything in it is logged', async ({ page }) => {
  await openSeeded(page);
  await page.getByRole('button', { name: 'Previous day' }).click();
  const morning = page.getByRole('button', { name: 'Morning All 3 done' });
  await expect(morning).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('button', { name: /^Prednisolone/ })).toHaveCount(0);
  // An optional dose that is still open keeps its moment as it was.
  await expect(page.getByRole('button', { name: 'Ointment Routine, optional' })).toBeVisible();
  await morning.click();
  await expect(morning).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('button', { name: /^Prednisolone/ })).toBeVisible();
  // It starts folded again after looking at another day.
  await page.getByRole('button', { name: 'Previous day' }).click();
  await page.getByRole('button', { name: 'Next day' }).click();
  await expect(morning).toHaveAttribute('aria-expanded', 'false');

  await page.getByRole('button', { name: 'Next day' }).click();
  await page.getByRole('button', { name: 'Omega 3 1 capsule' }).click();
  await expect(page.getByRole('button', { name: 'Any time Taken' })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: 'Omega 3 1 capsule', exact: true })).toBeVisible();
});

test('swipes between days on Today', async ({ page }) => {
  await openSeeded(page);
  // On earlier days it's taken, so its moment is folded.
  const dose = page.getByRole('button', { name: /^(Omega 3|Any time)/ });
  const title = page.getByRole('heading', { level: 1 });
  await swipe(page, dose, -120);
  await expect(title).toHaveText('Today');
  await swipe(page, dose, 120);
  await expect(title).toHaveText('Yesterday');
  await swipe(page, dose, 120);
  await expect(title).toHaveText('Wednesday');
  await swipe(page, dose, 60, -120);
  await expect(title).toHaveText('Wednesday');
  await swipe(page, dose, -120);
  await expect(title).toHaveText('Yesterday');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await swipe(page, dose, -120);
  await expect(title).toHaveText('Today');
  await expect(page.getByText('1 of 6 done')).toBeVisible();
  const back = page.getByRole('button', { name: 'Today', exact: true });
  await expect(back).toHaveCount(0);
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Previous day' }).click();
  await back.click();
  await expect(title).toHaveText('Today');
  await expect(back).toHaveCount(0);
});

test('swipes between weeks', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/week');
  const title = page.getByRole('heading', { level: 1 });
  const day = page.getByRole('button', { name: /^Omega 3, Wed/ });
  await swipe(page, day, 120);
  await expect(title).toHaveText('Last week');
  await swipe(page, day, -120);
  await expect(title).toHaveText('This week');
  await swipe(page, day, -120);
  await expect(title).toHaveText('Next week');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Next week' }).click();
  await page.getByRole('button', { name: 'This week' }).click();
  await expect(title).toHaveText('This week');
  await expect(page.getByRole('button', { name: 'This week' })).toHaveCount(0);
  // Not from a sheet on top of it.
  await day.click();
  await swipe(page, page.getByRole('dialog').getByRole('heading'), 120);
  await page.keyboard.press('Escape');
  await expect(title).toHaveText('This week');
});

test('logs days from before a medicine was added, with an earlier start', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/medicines/new');
  await page.getByRole('button', { name: 'Pill', exact: true }).click();
  await page.getByLabel('Name', { exact: true }).fill('Zinc');
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByRole('button', { name: /^Next/ }).click();
  const past = page.getByRole('switch', { name: /^Also for days that passed/ });
  await expect(past).toHaveCount(0);
  await page.getByLabel('Starts').fill('2026-12-23');
  await expect(past).toBeChecked();
  await page.getByRole('button', { name: 'Save medicine' }).click();

  await page.getByRole('link', { name: 'Today' }).click();
  await page.getByRole('button', { name: 'Previous day' }).click();
  await expect(page.getByRole('heading', { name: 'Yesterday', exact: true })).toBeVisible();
  // Not called missed: the app didn't know about it yet.
  await page.getByRole('button', { name: 'Zinc 1 tablet', exact: true }).click();
  await page.getByRole('button', { name: 'Morning All 4 done' }).click();
  await expect(page.getByRole('button', { name: /^Zinc 1 tablet.*taken/ })).toBeVisible();
  await page.getByRole('link', { name: 'Week' }).click();
  await expect(page.getByRole('button', { name: /^Zinc, Thursday.*: taken/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Zinc, Wednesday.*: not logged/ })).toBeEnabled();
  await expect(page.getByRole('button', { name: /^Zinc, Tuesday/ })).toBeDisabled();
});

test('shows the history of a medicine by week, to correct from its page', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/medicines/ir');
  // As many weeks as there is something to show for.
  await expect(page.getByRole('group', { name: /^Week of/ })).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Show earlier weeks' })).toHaveCount(0);
  await page.getByRole('button', { name: /^Iron drops, Tuesday 22 .*: partly taken/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Iron drops' });
  await sheet.getByRole('button', { name: 'Took it' }).last().click();
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(
    page.getByRole('button', { name: 'Iron drops, Tuesday 22 December: taken' }),
  ).toBeVisible();

  // Five weeks back, with a start in the past.
  await page.goto('/#/medicines/ir/edit');
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByLabel('Starts').fill('2026-11-25');
  await page.getByRole('button', { name: 'Save medicine' }).click();
  await expect(page.getByRole('heading', { name: 'Iron drops' })).toBeVisible();
  await page.goto('/#/medicines/ir');
  await expect(page.getByRole('group', { name: /^Week of/ })).toHaveCount(4);
  await page.getByRole('button', { name: 'Show earlier weeks' }).click();
  await expect(page.getByRole('group', { name: 'Week of 23 Nov' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Show earlier weeks' })).toHaveCount(0);
});

/** Changes the category on the edit page, from the list of medicines and back to it. */
async function categorize(page: Page, name: string, category: string): Promise<void> {
  await page.getByRole('link', { name: new RegExp(`^${name}`) }).click();
  await page.getByRole('link', { name: 'Edit' }).click();
  await page.getByRole('button', { name: category }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('link', { name: 'Back to medicines' }).click();
  await expect(page.getByRole('heading', { name: 'Medicines', level: 1 })).toBeVisible();
}

test('groups medicines by category and keeps the order they are dragged into', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/medicines');
  await expect(page.getByRole('heading', { level: 2 })).toHaveCount(0);
  for (const name of ['Iron drops', 'Magnesium', 'Omega 3', 'Vitamin D3'])
    await categorize(page, name, 'Supplement');
  await categorize(page, 'Ointment', 'Body care');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'Medicines',
    'Supplements',
    'Body care',
  ]);

  await page.getByRole('button', { name: 'Change the order' }).click();
  const handles = page.getByRole('button', { name: /^Move / });
  const order = async () =>
    (await handles.evaluateAll((l) => l.map((h) => h.getAttribute('aria-label')!.slice(5)))).join();
  await expect
    .poll(order)
    .toBe('Cough syrup,Prednisolone,Iron drops,Magnesium,Omega 3,Vitamin D3,Ointment');
  // With a finger: the last supplement to the top, far past the end of its own list.
  const box = (await page.getByRole('button', { name: 'Move Vitamin D3' }).boundingBox())!;
  const touch = await page.context().newCDPSession(page);
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (const dy of [-20, -80, -160, -260])
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x, y: y + dy }],
    });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect
    .poll(order)
    .toBe('Cough syrup,Prednisolone,Vitamin D3,Iron drops,Magnesium,Omega 3,Ointment');
  // With the keyboard, which stays on the same medicine, also while storing it takes long.
  await page.evaluate(
    () =>
      new Promise<void>((started) => {
        const req = indexedDB.open('doosje');
        req.onsuccess = () => {
          const store = req.result.transaction('meds', 'readwrite').objectStore('meds');
          const until = performance.now() + 1000;
          const hold = () => {
            if (performance.now() < until) store.count().onsuccess = hold;
            else req.result.close();
          };
          store.count().onsuccess = () => {
            started();
            hold();
          };
        };
      }),
  );
  await page.getByRole('button', { name: 'Move Prednisolone' }).press('ArrowUp');
  // Before it's stored, so well within the second that takes.
  await expect.poll(order, { timeout: 500 }).toMatch(/^Prednisolone,Cough syrup,/);
  await expect(page.getByRole('button', { name: 'Move Prednisolone' })).toBeFocused();
  await page.getByRole('button', { name: 'Done' }).click();

  const links = page.locator('main .rows a b');
  const sorted = [
    'Prednisolone',
    'Cough syrup',
    'Vitamin D3',
    'Iron drops',
    'Magnesium',
    'Omega 3',
    'Ointment',
  ];
  // The list shows what is stored, so it's safe to reload after this.
  await expect(links).toHaveText(sorted);
  await page.reload();
  await expect(links).toHaveText(sorted);
  await page.getByRole('link', { name: 'Inventory' }).click();
  await expect(links).toHaveText(['Prednisolone', 'Cough syrup']);
  await page.getByRole('link', { name: 'Today' }).click();
  await expect(page.locator('section', { hasText: 'Morning' }).locator('b')).toHaveText([
    'Prednisolone',
    'Vitamin D3',
    'Ointment',
  ]);
});

test('makes a schedule optional without allowing extra uses', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/medicines/om/edit');
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByRole('switch', { name: /^Schedule is optional/ }).check();
  await expect(page.getByRole('switch', { name: /^Also use whenever/ })).not.toBeChecked();
  await page.getByRole('button', { name: 'Save medicine' }).click();
  await expect(page.getByText('1 of 5 done')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Omega 3 1 capsule, optional' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Log Omega 3' })).toHaveCount(0);
});

test('keeps a medicine without a schedule, off Today', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/medicines/cr');
  await page.getByRole('link', { name: 'Edit' }).click();
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByRole('button', { name: 'No schedule yet' }).click();
  await expect(page.getByRole('switch')).toHaveCount(0);
  await page.getByRole('button', { name: 'Save medicine' }).click();
  await expect(page.getByRole('heading', { name: 'Ointment' })).toBeVisible();
  await expect(page.getByText('No schedule yet')).toBeVisible();
  // What was logged before stays.
  await expect(page.getByRole('button', { name: /^Change / }).first()).toBeVisible();
  await page.getByRole('link', { name: 'Back to medicines' }).click();
  await expect(page.getByRole('link', { name: /^Ointment.*No schedule yet/ })).toBeVisible();
  await page.getByRole('link', { name: 'Today' }).click();
  await expect(page.getByText('1 of 6 done')).toBeVisible();
  await expect(page.getByRole('button', { name: /Ointment/ })).toHaveCount(0);
  // Days before today keep the doses they had.
  await page.getByRole('link', { name: 'Week' }).click();
  await page.getByRole('button', { name: 'By time of day' }).click();
  await expect(page.getByRole('button', { name: /Ointment, Thu/ }).first()).toBeVisible();
  await expect(page.getByLabel(/Ointment, Fri/)).toHaveCount(0);
});

test('shows where an ointment was used in the week, stronger where it was used more', async ({
  page,
}) => {
  await openSeeded(page);
  await page.getByRole('link', { name: 'Week' }).click();
  const card = page.locator('.where');
  await expect(card.getByRole('heading')).toHaveText(/Ointment Where, this week/);
  await expect(card.getByText(/Left elbow: 7 times/)).toBeAttached();
  const heat = await card
    .locator('.area.on')
    .evaluateAll((l) => l.map((e) => parseInt((e as SVGElement).style.getPropertyValue('--heat'))));
  expect(Math.max(...heat)).toBe(100);
  expect(Math.min(...heat)).toBeLessThan(60);
  await page.getByRole('button', { name: 'Next week' }).click();
  await expect(card).toHaveCount(0);
});

test('shows what is planned on a later day, without a way to log it', async ({ page }) => {
  await openSeeded(page);
  await page.getByRole('link', { name: 'Week' }).click();
  await page.getByRole('button', { name: /^Ointment, Saturday 26 December/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Ointment' });
  await expect(sheet.getByRole('heading', { name: /^(Morning|Bedtime),/ })).toHaveCount(2);
  await expect(sheet.getByText('You can log it on the day itself')).toBeVisible();
  await expect(sheet.getByRole('button')).toHaveText(['']);
  await sheet.getByRole('button', { name: 'Close' }).click();

  await page.getByRole('button', { name: 'By time of day' }).click();
  await page.getByRole('button', { name: /^Iron drops, Saturday 26 December, dinner/ }).click();
  const iron = page.getByRole('dialog', { name: 'Iron drops' });
  await expect(iron.getByRole('heading', { name: 'Dinner, 20 drops' })).toBeVisible();
  await expect(iron.getByRole('button')).toHaveText(['']);
});

test('highlights the column of today, only in this week', async ({ page }) => {
  await openSeeded(page);
  await page.getByRole('link', { name: 'Week' }).click();
  for (const view of ['By medicine', 'By time of day']) {
    await page.getByRole('button', { name: view }).click();
    await expect(
      page.locator(view === 'By medicine' ? '.list .column i' : '.box .column i'),
    ).toBeVisible();
    const date = (await page.locator('.day.today').boundingBox())!;
    const column = (await page.locator('.column i').boundingBox())!;
    expect(Math.abs(column.x + column.width / 2 - date.x - date.width / 2)).toBeLessThan(1);
    expect(column.height).toBeGreaterThan(200);
    await page.getByRole('button', { name: 'Next week' }).click();
    await expect(page.locator('.column')).toHaveCount(0);
    await page.getByRole('button', { name: 'Previous week' }).click();
  }
});

test('lists uses outside a schedule in the week by time of day', async ({ page }) => {
  await openSeeded(page);
  for (const uses of ['1× today', '2× today']) {
    await page.getByRole('button', { name: 'Log Cough syrup' }).click();
    await expect(page.getByRole('button', { name: `Cough syrup ${uses}` })).toBeVisible();
  }
  await page.getByRole('link', { name: 'Week' }).click();
  await page.getByRole('button', { name: 'By time of day' }).click();
  await expect(page.getByRole('heading', { name: 'Whenever you like' })).toBeVisible();
  const uses = page.getByRole('button', { name: /^Cough syrup, .*whenever you like/ });
  await expect(uses).toHaveText([/Wednesday 23 December.*1 use/, /Friday 25 December.*2 uses/]);
  await uses.last().click();
  const sheet = page.getByRole('dialog', { name: 'Cough syrup' });
  await sheet.getByRole('button', { name: 'Remove' }).first().click();
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(uses.last()).toHaveText(/1 use/);
});

test('sets the time of a dose and of an extra use', async ({ page }) => {
  await openSeeded(page);
  await page.getByRole('button', { name: 'Omega 3 1 capsule' }).click();
  await page.getByRole('button', { name: 'Any time Taken' }).click();
  await page.getByRole('button', { name: 'Change Omega 3, 15:00' }).click();
  const sheet = page.getByRole('dialog', { name: 'Change this use' });
  await sheet.getByLabel('When did you use it?').fill('08:15');
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole('button', { name: 'Change Omega 3, 08:15' })).toBeVisible();

  await page.getByRole('button', { name: 'Log Cough syrup' }).click();
  await page.getByRole('button', { name: 'Change', exact: true }).click();
  await sheet.getByLabel('When did you use it?').fill('11:30');
  await sheet.getByRole('button', { name: 'Save' }).click();

  await page.getByRole('button', { name: 'Log Ointment' }).click();
  const spots = page.getByRole('dialog', { name: 'Where did you use it?' });
  await expect(spots.getByLabel('Time')).toHaveValue('15:00');
  await spots.getByLabel('Time').fill('12:05');
  await spots.getByRole('button', { name: 'Belly' }).click();
  await spots.getByRole('button', { name: 'Save' }).click();
  await expect(spots).toBeHidden();

  await page.reload();
  await page.getByRole('button', { name: 'Any time Taken' }).click();
  await expect(page.getByRole('button', { name: 'Change Omega 3, 08:15' })).toBeVisible();
  await page.goto('/#/medicines/sy');
  await expect(page.getByRole('button', { name: /Today, extra 11:30/ })).toBeVisible();
  await page.goto('/#/medicines/cr');
  await expect(page.getByRole('button', { name: /Today, extra 12:05/ })).toBeVisible();
});

test('logs a part of a dose, and the whole dose again after clearing it', async ({ page }) => {
  await openSeeded(page);
  await page.getByRole('button', { name: 'Prednisolone 2 tablets' }).click();
  await page.getByRole('button', { name: 'Change Prednisolone, 15:00' }).click();
  const sheet = page.getByRole('dialog', { name: 'Change this use' });
  await sheet.getByRole('textbox', { name: 'Amount' }).fill('1');
  await sheet.getByRole('button', { name: 'Save' }).click();
  const dose = page.getByRole('button', { name: /^Prednisolone/ });
  await expect(dose).toHaveText(/1 of 2 tablets/);

  await page.getByRole('link', { name: 'Week' }).click();
  await page.getByRole('button', { name: /^Prednisolone, Fri.*partly taken, 1 tablet/ }).click();
  const day = page.getByRole('dialog', { name: 'Prednisolone' });
  await day.getByRole('button', { name: 'More, Amount' }).click();
  await expect(day.getByText('1.5 of 2 tablets')).toBeVisible();
  await day.getByRole('button', { name: 'Close' }).click();

  await page.getByRole('link', { name: 'Today' }).click();
  await expect(dose).toHaveText(/1.5 of 2 tablets/);
  await dose.click();
  await page.getByRole('button', { name: 'Remove this log' }).click();
  await dose.click();
  await expect(dose).toHaveText(/taken/);
  await expect(dose).not.toHaveText(/ of 2/);
});

test('shows the details of a logged dose on Today, without clearing it', async ({ page }) => {
  await openSeeded(page);
  const dose = page.getByRole('button', { name: /^Ointment/ }).first();
  await dose.click();
  const where = page.getByRole('dialog', { name: 'Where did you use it?' });
  await where.getByRole('button', { name: 'Left knee' }).click();
  await where.getByRole('button', { name: 'Right knee' }).click();
  await where.getByRole('button', { name: 'Save' }).click();
  await expect(dose).toHaveText(/Knees.*used/);

  await dose.click();
  const sheet = page.getByRole('dialog', { name: 'Change this use' });
  await expect(sheet.getByRole('button', { name: 'Left knee' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(dose).toHaveText(/Knees.*used/);

  await dose.click();
  await sheet.getByRole('button', { name: 'Remove this log' }).click();
  await expect(sheet).toBeHidden();
  await expect(dose).not.toHaveText(/used/);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(dose).toHaveText(/Knees.*used/);
});

test('clears a logged dose in the week view, with an undo', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/week');
  await page.getByRole('button', { name: /^Vitamin D3, Thu.*: taken/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Vitamin D3' });
  await sheet.getByRole('button', { name: 'Clear Morning' }).click();
  await expect(sheet.getByText('Marked as missed')).toBeVisible();
  await expect(sheet.getByRole('button', { name: /^Clear/ })).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('button', { name: /^Vitamin D3, Thu.*: missed/ })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: /^Vitamin D3, Thu.*: taken/ })).toBeVisible();
});

test('shows the body parts of an earlier log, and changes them', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/medicines/cr');
  await page.getByRole('button', { name: 'Show more' }).click();
  await page
    .getByRole('button', { name: /^Change Left elbow, upper back.*22 Dec, bedtime/ })
    .click();
  const sheet = page.getByRole('dialog', { name: 'Change this use' });
  await expect(sheet.getByText('Tuesday 22 December, bedtime')).toBeVisible();
  // Filled in with the color of the lid in the icon.
  const lid = await sheet.locator('app-med-icon [fill="#FFB9D8"]').count();
  expect(lid).toBeGreaterThan(0);
  await expect(sheet.locator('.area.on').first()).toHaveCSS('fill', 'rgb(255, 185, 216)');
  const elbow = sheet.getByRole('button', { name: 'Left elbow' });
  await expect(elbow).toHaveAttribute('aria-pressed', 'true');
  await elbow.click();
  await sheet.getByRole('button', { name: 'Upper back' }).click();
  await expect(sheet.getByRole('button', { name: 'Save' })).toBeDisabled();
  await sheet.getByRole('button', { name: 'Right knee' }).click();
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(sheet).toBeHidden();
  await expect(
    page.getByRole('button', { name: /^Change Right knee.*22 Dec, bedtime/ }),
  ).toBeVisible();

  // The same from the week view, on top of the sheet of that day.
  await page.goto('/#/week');
  await page.getByRole('button', { name: /^Ointment, Tuesday 22/ }).click();
  const day = page.getByRole('dialog', { name: 'Ointment' });
  await day.getByRole('button', { name: /Change where you used it, Bedtime/ }).click();
  await sheet.getByRole('button', { name: 'Belly' }).click();
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(day.getByText('Right knee, belly')).toBeVisible();
});

test('turns an earlier dose from skipped into taken', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/medicines/mg');
  await page.getByRole('button', { name: /^Change Skipped/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Change this use' });
  await sheet.getByRole('button', { name: 'Took it' }).click();
  await sheet.getByLabel('When did you use it?').fill('22:30');
  await sheet.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('button', { name: /^Change 1 tablet.*bedtime 22:30/ })).toBeVisible();
});

test('leaves the time of an earlier day open until it is filled in', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/week');
  await page.getByRole('button', { name: 'By time of day' }).click();
  await page.getByRole('button', { name: /Iron drops, Tue.*dinner: missed/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Iron drops' });
  await sheet.getByRole('button', { name: 'Took it' }).click();
  await expect(sheet.getByLabel('Time')).toHaveValue('');
  await sheet.getByLabel('Time').fill('18:40');
  await sheet.getByLabel('Time').blur();
  await sheet.getByRole('button', { name: 'Close' }).click();
  await page.goto('/#/medicines/ir');
  await page.getByRole('button', { name: 'Show more' }).click();
  await expect(page.getByRole('button', { name: /22 Dec, dinner 18:40/ })).toBeVisible();
});

test('restores a backup, and an undo brings the earlier data back', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/settings');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save backup' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('smeerbeer-backup-2026-12-25.json');
  await expect(page.getByText('Last backup: 25 December 2026')).toBeVisible();
  const path = await file.path();

  await page.goto('/#/medicines/om');
  await page.getByRole('button', { name: 'Delete medicine' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByText('6 in use')).toBeVisible();

  await page.goto('/#/settings');
  const input = page.locator('input[type=file]');
  await input.setInputFiles({
    name: 'other.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"app":"doosje"}'),
  });
  await expect(page.getByRole('alert')).toContainText('Nothing was changed');
  await input.setInputFiles(path);
  await expect(page.getByText('It holds 7 medicines.')).toBeVisible();
  await page.getByRole('button', { name: 'Replace' }).click();
  await expect(page.getByText('Backup restored')).toBeVisible();
  await page.goto('/#/medicines');
  await expect(page.getByText('7 in use')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('6 in use')).toBeVisible();
});

test('shows the letters on the icons in the week view', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/week');
  await page.getByRole('button', { name: 'By time of day' }).click();
  const icon = page.getByRole('button', { name: /Magnesium, Monday/ }).locator('text');
  await expect(icon).toHaveText(['M', 'g']);
});

test('chooses the color of the letters, and goes back to automatic', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/medicines/d3/edit');
  await page.getByRole('button', { name: /^Next/ }).click();
  const letter = page.getByRole('img', { name: 'Preview' }).locator('text').first();
  const inks = page.getByRole('group', { name: 'Letter color' });
  await expect(letter).toHaveAttribute('fill', '#141A2E');
  await inks.getByRole('button', { name: 'White' }).click();
  await expect(letter).toHaveAttribute('fill', '#FFFFFF');
  await page.getByRole('button', { name: /^Next/ }).click();
  await page.getByRole('button', { name: 'Save medicine' }).click();
  // Saving goes back to Today by itself; reload only after that.
  await expect(page.getByRole('heading', { name: 'Today', exact: true })).toBeVisible();
  await page.reload();
  const today = page
    .getByRole('button', { name: /^Vitamin D3/ })
    .locator('text')
    .first();
  await expect(today).toHaveAttribute('fill', '#FFFFFF');

  await page.goto('/#/medicines/d3/edit');
  await page.getByRole('button', { name: /^Next/ }).click();
  await inks.getByRole('button', { name: 'Automatic' }).click();
  await expect(letter).toHaveAttribute('fill', '#141A2E');
});

test('a bear celebrates the last dose of the day, and leaves', async ({ page }) => {
  await openSeeded(page);
  const bear = page.locator('app-cheering-bear button');
  const lines = /Beary well done!|Unbearably good!|Bear hug for you!/;
  const open = page.locator('.dose:not(.done) .tap');
  for (const name of ['Prednisolone', 'Magnesium', 'Iron drops', 'Iron drops'])
    await open.filter({ hasText: name }).first().click();
  await expect(page.getByText('5 of 6 done')).toBeVisible();
  await expect(bear).toHaveCount(0);

  await open.filter({ hasText: 'Omega 3' }).click();
  await expect(bear).toHaveText(lines);
  // Undo is not covered, and takes the bear away with the dose.
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(bear).toHaveCount(0);
  await expect(page.getByText('5 of 6 done')).toBeVisible();

  await open.filter({ hasText: 'Omega 3' }).click();
  await bear.click();
  await expect(bear).toHaveCount(0, { timeout: 1500 });
  await page.getByRole('button', { name: 'Undo' }).click();

  await open.filter({ hasText: 'Omega 3' }).click();
  await expect(bear).toBeVisible();
  await expect(bear).toHaveCount(0);
  await expect(page.getByText('6 of 6 done')).toBeVisible();
});

test('the bear stands still with reduced motion, and speaks Dutch', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSeeded(page);
  await page.evaluate(() => localStorage.setItem('smeerbeer-language', 'nl'));
  await page.reload();
  const open = page.locator('.dose:not(.done) .tap');
  for (const name of ['Prednisolone', 'Omega 3', 'Iron drops', 'Iron drops', 'Magnesium'])
    await open.filter({ hasText: name }).first().click();
  const bear = page.locator('app-cheering-bear button');
  await expect(bear).toHaveText(/Beregoed bezig!|Dat liep gesmeerd!|Beretrots op je!/);
  expect(await bear.evaluate((e) => e.getAnimations({ subtree: true }).length)).toBe(0);
  const { violations } = await new AxeBuilder({ page }).include('app-cheering-bear').analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await expect(bear).toHaveCount(0);
});

test('switches to Dutch and back, with the same log', async ({ page }) => {
  await openSeeded(page);
  await page.goto('/#/settings');
  await page.getByRole('button', { name: 'Nederlands' }).click();
  await expect(page.getByRole('heading', { name: 'Instellingen' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'nl');

  // It is remembered.
  await page.goto('/');
  await page.reload();
  await expect(page.getByText('Vrijdag 25 december')).toBeVisible();
  await page.getByRole('button', { name: 'Noteer Ointment' }).click();
  const sheet = page.getByRole('dialog', { name: 'Waar heb je gesmeerd?' });
  await sheet.getByRole('button', { name: 'Linkerknie' }).click();
  await sheet.getByRole('button', { name: 'Opslaan' }).click();
  await expect(page.getByText('Ointment genoteerd')).toBeVisible();
  await expect(page.getByText(/linkerknie/i).first()).toBeVisible();

  // Nothing sticks out in the longer language, also on a narrow phone.
  await page.setViewportSize({ width: 360, height: 780 });
  for (const path of [
    '',
    'week',
    'medicines',
    'inventory',
    'inventory/pr',
    'medicines/pr',
    'medicines/cr',
    'medicines/new',
    'settings',
  ]) {
    await page.goto(`/#/${path}`);
    await page.locator('h1').first().waitFor();
    const wide = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect.soft(wide, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
  }

  await page.getByRole('button', { name: 'English' }).click();
  await page.goto('/#/medicines/cr');
  await expect(page.getByRole('button', { name: /^Change Left knee/ })).toBeVisible();
});

test('starts in the language of the phone', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'nl-NL' });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Hier staat nog niets' })).toBeVisible();
  await context.close();
});

test('works offline once installed', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.register('ngsw-worker.js'));
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const names = await caches.keys();
        const sizes = await Promise.all(
          names.map(async (n) => (await (await caches.open(n)).keys()).length),
        );
        return sizes.reduce((a, b) => a + b, 0);
      }),
    )
    .toBeGreaterThan(15);
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('link', { name: 'Medicines' }).click();
  await expect(page.getByRole('heading', { name: 'No medicines yet' })).toBeVisible();
});

test('changes the theme, and keeps it', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await openSeeded(page);
  const body = page.locator('body');
  await expect(body).toHaveCSS('background-color', 'rgb(248, 239, 243)');
  await page.goto('/#/settings');
  const logo = page.locator('app-mark svg');
  await expect(logo).toHaveCSS('background-color', 'rgb(168, 50, 106)');
  await page.getByRole('button', { name: 'Bluebearry' }).click();
  await expect(body).toHaveCSS('background-color', 'rgb(238, 242, 249)');
  await expect(logo).toHaveCSS('background-color', 'rgb(47, 84, 200)');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Bluebearry' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(body).toHaveCSS('background-color', 'rgb(238, 242, 249)');
  await page.getByRole('button', { name: 'Dark' }).click();
  await expect(body).toHaveCSS('background-color', 'rgb(15, 19, 32)');
  await page.getByRole('button', { name: 'Raspbearry' }).click();
  await expect(body).toHaveCSS('background-color', 'rgb(26, 15, 21)');
  await page.getByRole('button', { name: 'Nederlands' }).click();
  await expect(page.getByRole('button', { name: 'Frambeer' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('button', { name: 'Bosbeer' })).toBeVisible();
});

test('goes back to Raspbearry when the chosen theme no longer exists', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('smeerbeer-palette', 'sulfur'));
  await page.goto('/#/settings');
  await expect(page.getByRole('button', { name: 'Raspbearry' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'raspbearry');
});

for (const [palette, colorScheme] of [
  ['raspbearry', 'light'],
  ['raspbearry', 'dark'],
  ['bluebearry', 'light'],
  ['bluebearry', 'dark'],
] as const) {
  test(`has no accessibility problems, ${palette} ${colorScheme}`, async ({ page }) => {
    test.slow();
    await page.addInitScript((p) => localStorage.setItem('smeerbeer-palette', p), palette);
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await openSeeded(page);
    const check = async (where: string) => {
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect
        .soft(
          violations.map((v) => `${where}: ${v.id} ${v.nodes.map((n) => n.target).join(' | ')}`),
        )
        .toEqual([]);
      const wide = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect.soft(wide, `${where} scrolls sideways`).toBeLessThanOrEqual(0);
    };
    await check('today');
    await page.getByRole('button', { name: 'Previous day' }).click();
    await page.getByRole('button', { name: 'Any time Taken' }).click();
    await check('folded');
    await page.getByRole('button', { name: 'Next day' }).click();
    await page.getByRole('button', { name: /^Change Vitamin D3/ }).click();
    await check('time');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Log Ointment' }).click();
    await page.getByRole('button', { name: 'Belly' }).click();
    await check('spots');
    await page.keyboard.press('Escape');
    for (const path of [
      'week',
      'medicines',
      'inventory',
      'inventory/pr',
      'medicines/pr',
      'medicines/cr',
      'medicines/new',
      'settings',
    ]) {
      await page.goto(`/#/${path}`);
      await page.locator('h1').first().waitFor();
      await check(path);
      if (path === 'medicines') {
        await page.getByRole('button', { name: 'Change the order' }).click();
        await check('order');
      }
      if (path === 'week') {
        await page.getByRole('button', { name: /^Ointment, Thu/ }).click();
        await check('day sheet');
        await page.keyboard.press('Escape');
        await page.getByRole('button', { name: 'By time of day' }).click();
        await check('week box');
      }
    }
    await page.goto('/#/medicines/pr/edit');
    await page.getByRole('button', { name: /^Next/ }).click();
    await check('look');
    await page.getByRole('button', { name: /^Next/ }).click();
    await check('schedule');
    await page.goto('/#/medicines/pr');
    await page.getByRole('button', { name: 'Add a package' }).click();
    await check('add package');
  });
}
