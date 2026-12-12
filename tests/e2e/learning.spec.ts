import { expect, test } from '@playwright/test'

test('lesson completion persists and course references can be searched', async ({ page }) => {
  await page.goto('/learn/systemcore-robot-architecture')
  await expect(page.getByRole('heading', { name: 'Systemcore robot architecture' })).toBeVisible()
  await expect(
    page.getByRole('img', { name: 'Systemcore robot power and communication overview' }),
  ).toBeVisible()
  await page.getByRole('radio', { name: 'From its protected power distribution branch' }).check()
  await page.getByRole('button', { name: 'Check answer' }).click()
  await expect(page.getByText('Familiar', { exact: false })).toBeVisible()
  await page.reload()
  await expect(page.locator('.lesson-meta').getByText('Completed', { exact: true })).toBeVisible()
  await page.goto('/reference')
  await page.getByRole('button', { name: 'Official docs', exact: true }).click()
  await page.getByRole('searchbox', { name: 'Search learning resources' }).fill('Molex')
  await page.getByLabel('Organization', { exact: true }).selectOption('Molex')
  await expect(page.getByRole('status')).toHaveText('1 reference')
  await expect(page.getByRole('link', { name: 'Hand Crimp Tool for SL Crimp Terminals' })).toBeVisible()
})

test('placement and a unit assessment grade real answers and export persisted evidence', async ({
  page,
}) => {
  await page.goto('/practice?mode=placement')
  await page.getByRole('checkbox', { name: 'Verify the harness is isolated' }).check()
  await page.getByRole('checkbox', { name: 'Confirm probe points' }).check()
  await page.getByRole('radio', { name: '−12.6 V', exact: true }).check()
  await page.getByRole('textbox', { name: 'Answer (A)' }).fill('40000 mA')
  await page.getByRole('textbox', { name: 'Answer (V)' }).fill('600 mV')
  await page.getByRole('button', { name: 'Submit answers' }).click()
  await expect(page.getByRole('status')).toContainText('4 of 4 correct')
  await expect(page.getByRole('status')).toContainText('Foundations placement cleared')
  await page.goto('/practice?mode=unit&unit=0')
  await page.getByRole('checkbox', { name: 'Remove power and verify' }).check()
  await page.getByRole('checkbox', { name: 'Confirm which parallel paths' }).check()
  await page.getByRole('textbox', { name: 'Answer (W)' }).fill('10')
  await page.getByRole('button', { name: 'Submit answers' }).click()
  await expect(page.getByRole('status')).toContainText('1 of 2 correct')
  await page.getByRole('link', { name: 'Review progress' }).click()
  await expect(page.getByText('Foundations placement · Cleared')).toBeVisible()
  await expect(
    page
      .getByRole('heading', { name: 'Recommended review' })
      .locator('..')
      .getByRole('link', { name: 'Analyze a branch circuit' }),
  ).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export progress' }).click()
  const file = await (await download).path()
  await page.getByRole('button', { name: 'Reset progress' }).click()
  await page.getByRole('button', { name: 'Clear assessment record' }).click()
  await expect(page.getByText('Foundations placement · Available')).toBeVisible()
  await page.getByLabel('Progress file').setInputFiles(file!)
  await expect(page.getByText('Imported 6 additional attempts.')).toBeVisible()
  await expect(page.getByText('Foundations placement · Cleared')).toBeVisible()
})

test('distinct independent cases establish mastery while later disagreement prompts review', async ({
  page,
}) => {
  await page.goto('/practice?lesson=systemcore-robot-architecture')
  await page.getByRole('checkbox', { name: 'Check the intake enable/interlock logic.' }).check()
  await page.getByRole('checkbox', { name: 'Inspect the intake motor and feedback wiring.' }).check()
  await page.getByRole('button', { name: 'Submit answers' }).click()
  await expect(page.getByRole('status')).toContainText('1 of 1 correct')
  await page.getByRole('button', { name: 'Mixed practice' }).click()
  await page
    .getByRole('checkbox', { name: 'Check radio input voltage under the failed condition.' })
    .check()
  await page
    .getByRole('checkbox', { name: 'Check the physical Ethernet link from radio to Systemcore.' })
    .check()
  await page.getByRole('textbox', { name: 'Answer (V)' }).fill('11.02')
  await page
    .getByRole('checkbox', { name: 'The equivalent resistance matches two reachable 120 Ω resistors.' })
    .check()
  await page
    .getByRole('checkbox', {
      name: 'The remote end lacks an end termination despite the resistance reading.',
    })
    .check()
  for (const name of [
    'Record the symptom',
    'Measure local branch supply',
    'Inspect and repair',
    'Use a controlled repeat check',
  ]) {
    await page.getByRole('button', { name: new RegExp(name) }).click()
  }
  await page.getByRole('button', { name: 'Submit answers' }).click()
  await expect(page.getByRole('status')).toContainText('4 of 4 correct')
  await page.goto('/progress')
  await expect(page.getByRole('row').filter({ hasText: 'Systemcore robot architecture' })).toContainText(
    'Mastered',
  )
  await expect(page.getByText('0 of', { exact: false }).first()).toBeVisible()
  await page.goto('/practice?lesson=systemcore-robot-architecture')
  await page.getByRole('checkbox', { name: 'Change the radio team number.' }).check()
  await page.getByRole('button', { name: 'Submit answers' }).click()
  await page.getByRole('link', { name: 'Review progress' }).click()
  await expect(page.getByRole('heading', { name: 'Recommended review' }).locator('..')).toContainText(
    'Systemcore robot architecture',
  )
})

test('an earlier miss leaves two independent verification forms for the same skill', async ({
  page,
}) => {
  await page.goto('/practice?lesson=production-controller')
  await page
    .getByRole('checkbox', { name: 'An unlabelled screenshot copied from an alpha presentation' })
    .check()
  await page.getByRole('button', { name: 'Submit answers' }).click()
  await expect(page.getByRole('status')).toContainText('0 of 1 correct')
  await page.getByRole('button', { name: 'Try a different case' }).click()
  await page
    .getByRole('radio', {
      name: 'The production unit, supplied cable, and matching keyed connector documentation agree.',
    })
    .check()
  await page.getByRole('button', { name: 'Submit answers' }).click()
  await expect(page.getByRole('status')).toContainText('1 of 1 correct')
  await page.getByRole('button', { name: 'Try a different case' }).click()
  await page
    .getByRole('radio', {
      name: 'Record controller revision, installed image, and harness drawing revision for each spare.',
    })
    .check()
  await page.getByRole('button', { name: 'Submit answers' }).click()
  await page.getByRole('link', { name: 'Review progress' }).click()
  await expect(
    page.getByRole('row').filter({ hasText: 'Recognize production Systemcore' }),
  ).toContainText('Mastered')
})

test('shares a bookmark and note between the recommended and canonical lesson', async ({ page }) => {
  await page.goto('/learn')
  await page.getByRole('button', { name: 'Bookmark lesson' }).click()
  await page.getByRole('button', { name: 'Study note' }).click()
  await page.getByLabel('Your technical notes').fill('Measure both supply pins.')
  await page.goto('/learn/systemcore-robot-architecture')
  await expect(page.getByRole('button', { name: 'Bookmarked' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Study note' }).click()
  await expect(page.getByLabel('Your technical notes')).toHaveValue('Measure both supply pins.')
})

test('the phone curriculum opens on demand and closes when a lesson is chosen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/learn/systemcore-robot-architecture')
  const toggle = page.getByRole('button', { name: 'Course units' })
  const units = page.getByRole('navigation', { name: 'Course units' })
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(units).toBeHidden()
  await toggle.press('Enter')
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await units.getByRole('link', { name: 'Build a minimal control system' }).click()
  await expect(page.getByRole('heading', { name: 'Build a minimal control system' })).toBeInViewport()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await page.setViewportSize({ width: 1366, height: 768 })
  await expect(toggle).toBeHidden()
  await expect(units).toBeVisible()
  await expect(units.locator('[aria-current="page"]')).toHaveText('Build a minimal control system')
})

test('progress keeps all skill metrics together on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/progress')
  const table = page.getByRole('table')
  await expect(table.getByRole('columnheader')).toHaveCount(5)
  const row = table.getByRole('row').nth(1)
  await row.scrollIntoViewIfNeeded()
  for (const cell of await row.getByRole('cell').all()) {
    await expect(cell).toBeInViewport({ ratio: 1 })
  }
  expect(await table.evaluate((t) => t.scrollWidth <= t.clientWidth)).toBe(true)
  await row.getByRole('link').click()
  await expect(page).toHaveURL(/\/learn\//)
})

test('practice modes form complete rows from laptop to phone', async ({ page }) => {
  await page.goto('/practice')
  const modes = page.locator('[aria-label="Practice options"] button')
  await expect(modes).toHaveCount(6)
  await page.evaluate(() => document.fonts.ready)
  for (const [width, columns] of [
    [1366, 6],
    [1024, 3],
    [768, 3],
    [375, 2],
  ]) {
    await page.setViewportSize({ width, height: 768 })
    const rows = await modes.evaluateAll((buttons) => {
      const counts = new Map<number, number>()
      for (const button of buttons) {
        const y = button.getBoundingClientRect().top
        counts.set(y, (counts.get(y) ?? 0) + 1)
      }
      return [...counts.values()]
    })
    expect(rows, 'Practice options at ' + width).toEqual(Array(6 / columns).fill(columns))
  }
})
