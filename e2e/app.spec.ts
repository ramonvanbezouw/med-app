import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { NOW, openSeeded } from './seed';

test('adds a medicine step by step and logs it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Add a medicine' }).click();

  await page.getByRole('button', { name: /^Next/ }).click();
  await expect(page.getByRole('alert')).toHaveText('Give it a name first.');
  await page.getByLabel('Name').fill('Vitamin D3');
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
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
  await expect(page.getByText('0 of 2 taken')).toBeVisible();
  await page.getByRole('button', { name: 'Vitamin D3 1.5 capsules' }).click();
  await expect(page.getByText('1 of 2 taken')).toBeVisible();

  await page.reload();
  await expect(page.getByText('1 of 2 taken')).toBeVisible();
  await page.getByRole('link', { name: 'Medicines' }).click();
  await page.getByRole('button', { name: 'Packages' }).click();
  await expect(page.getByRole('button', { name: /Vitamin D3 Work bag Mar/ })).toBeVisible();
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
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(page.getByText('1× today')).toBeVisible();
});

test('corrects a missed dose in the week view', async ({ page }) => {
  await openSeeded(page);
  await page.getByRole('link', { name: 'Week' }).click();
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
});

test('marks an unlogged dose as missed when the day is over', async ({ page }) => {
  await openSeeded(page);
  await page.clock.setFixedTime(new Date(NOW.getTime() + 24 * 3600 * 1000));
  await page.reload();
  await expect(page.getByText('Saturday 26 December')).toBeVisible();
  await page.getByRole('link', { name: 'Week' }).click();
  await expect(
    page.getByRole('button', { name: 'Omega 3, Friday 25 December, any time: missed' }),
  ).toBeVisible();
});

test('marks a package as trashed and lists it apart', async ({ page }) => {
  await openSeeded(page);
  await page.getByRole('link', { name: 'Medicines' }).click();
  await page.getByRole('button', { name: 'Packages' }).click();
  await page.getByRole('button', { name: /^Cough syrup/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Cough syrup package' });
  await expect(sheet.getByText('Use by 5 January 2027')).toBeVisible();
  await sheet.getByRole('button', { name: 'Mark as trashed' }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Show 2 trashed packages' }).click();
  await expect(page.getByRole('button', { name: /Cough syrup.*Trashed Today/ })).toBeVisible();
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
  await expect(page.getByRole('button', { name: /Iron drops, Tue.*dinner: missed/ })).toBeVisible();
  await expect(page.getByLabel(/Iron drops, Fri.*dinner/)).toHaveCount(0);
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

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no accessibility problems, ${colorScheme}`, async ({ page }) => {
    test.slow();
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
    await page.getByRole('button', { name: 'Log Ointment' }).click();
    await page.getByRole('button', { name: 'Belly' }).click();
    await check('spots');
    await page.keyboard.press('Escape');
    for (const path of [
      'week',
      'medicines',
      'medicines?view=packages',
      'medicines/pr',
      'medicines/cr',
      'medicines/new',
      'settings',
    ]) {
      await page.goto(`/#/${path}`);
      await page.locator('h1').first().waitFor();
      await check(path);
      if (path === 'week') {
        await page.getByRole('button', { name: 'By medicine' }).click();
        await check('week by medicine');
        await page.getByRole('button', { name: /^Ointment, Thu/ }).click();
        await check('day sheet');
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
