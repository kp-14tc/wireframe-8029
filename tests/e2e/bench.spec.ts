import { expect, test } from '@playwright/test'

test('workbench side panels fill the canvas row while long lists scroll independently', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/simulators/wiring?view=realistic')
  const grid = page.locator('.sim-workbench-grid')
  const library = grid.locator('.sim-library')
  await expect(library).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  const panelHeights = () =>
    grid
      .locator('.sim-side')
      .evaluateAll((panels) =>
        panels.map((panel) => panel.clientHeight - panel.parentElement!.clientHeight),
      )
  await expect.poll(panelHeights).toEqual([0, 0])
  const height = await grid.evaluate((el) => el.clientHeight)
  await library.locator('summary').click()
  await library.locator('details button').last().scrollIntoViewIfNeeded()
  expect(await library.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  expect(await grid.evaluate((el) => el.clientHeight)).toBe(height)
  await page.setViewportSize({ width: 1280, height: 1000 })
  await expect.poll(panelHeights).toEqual([0, 0])
  await page.getByRole('button', { name: 'Expand canvas' }).click()
  await expect(library).toBeVisible()
  await page.getByRole('button', { name: 'Restore layout' }).click()
  await expect.poll(panelHeights).toEqual([0, 0])
  await page.setViewportSize({ width: 375, height: 812 })
  await expect(library).toBeVisible()
  expect(await library.evaluate((el) => el.clientHeight)).toBeLessThanOrEqual(284)
})

test('saves and reloads a wiring project, exports it and reverses an edit', async ({ page }) => {
  await page.goto('/simulators/wiring')
  await expect(page.getByRole('heading', { name: 'Wiring workbench' })).toBeVisible()
  const name = page.getByRole('textbox', { name: 'Project name' })
  await name.fill('Pit reference')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByText('Saved “Pit reference” in this browser.')).toBeVisible()
  await name.fill('Temporary revision')
  await page.getByRole('button', { name: 'Undo change' }).click()
  await expect(name).toHaveValue('Pit reference')
  await page.getByRole('button', { name: 'Redo change' }).click()
  await expect(name).toHaveValue('Temporary revision')
  await page.getByText('Project actions', { exact: true }).click()
  await page.getByRole('button', { name: 'Load saved' }).click()
  await expect(name).toHaveValue('Pit reference')
  await expect(page.getByText('Loaded saved project.')).toBeVisible()
  if (!(await page.getByRole('button', { name: 'Export project JSON' }).isVisible())) {
    await page.getByText('Project actions', { exact: true }).click()
  }
  const downloaded = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export project JSON' }).click()
  expect((await downloaded).suggestedFilename()).toBe('pit-reference.json')
  await page.reload()
  await expect(name).toHaveValue('Pit reference')
  await name.fill('Pit spare')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.getByText('Project actions', { exact: true }).click()
  await page.getByText('Saved project snapshots', { exact: true }).click()
  await page.getByRole('button', { name: 'Pit reference', exact: true }).click()
  await expect(name).toHaveValue('Pit reference')
  await page.getByRole('button', { name: 'Load saved', exact: true }).click()
  await expect(name).toHaveValue('Pit spare')
})

test('meter follows topology and disallows energized resistance', async ({ page }) => {
  await page.goto('/simulators/meter')
  await page.getByText('Project actions', { exact: true }).click()
  await page.getByRole('button', { name: 'Load reference robot', exact: true }).click()
  const reading = page.getByTestId('meter-reading')
  await expect(reading).toHaveText(/^12\.\d{3} V$/)
  await page.getByRole('button', { name: 'Ω', exact: true }).click()
  await expect(
    page.getByText('De-energize the project before testing resistance or continuity.'),
  ).toBeVisible()
  await page.getByRole('button', { name: 'De-energize', exact: true }).click()
  await page.getByLabel('Red probe', { exact: true }).selectOption('controller:can1-high')
  await page.getByLabel('Black probe', { exact: true }).selectOption('controller:can1-low')
  await expect(reading).toHaveText(/^60\.\d{3} Ω$/)
  await page.getByText('Project wires (17)', { exact: true }).click()
  await page
    .getByRole('button', { name: 'REV PDH · CAN H → 120 Ω terminator · CAN H', exact: true })
    .click()
  await page.getByRole('button', { name: 'Disconnect wire', exact: true }).click()
  await expect(reading).toHaveText('120.000 Ω')
  await page.getByRole('button', { name: 'Undo change' }).click()
  await expect(reading).toHaveText(/^60\.\d{3} Ω$/)
  await page.getByRole('button', { name: 'Energize', exact: true }).click()
  await page.getByLabel('Red probe', { exact: true }).selectOption('battery:pos')
  await page.getByLabel('Black probe', { exact: true }).selectOption('battery:neg')
  await page.getByRole('button', { name: 'DC A', exact: true }).click()
  await expect(page.getByText(/^Unsafe connection\. Current mode across a supply/)).toBeVisible()
  await page.getByLabel('Current meter connection').selectOption('series')
  await page.getByLabel('Series conductor').selectOption('battery-feed')
  await expect(reading).toHaveText(/^[1-9]\d+\.\d{3} A$/)
})

test('records evidence, repairs an open breaker and verifies the case', async ({ page }) => {
  await page.goto('/troubleshooting')
  await expect(page.getByRole('heading', { name: 'Dead at inspection' })).toBeVisible()
  await page.getByRole('button', { name: 'De-energize', exact: true }).click()
  await page.getByRole('button', { name: 'Continuity', exact: true }).click()
  await page.getByLabel('Red probe', { exact: true }).selectOption('breaker:in')
  await page.getByLabel('Black probe', { exact: true }).selectOption('breaker:out')
  await expect(page.getByText('Open circuit at these probe locations.')).toBeVisible()
  await page.getByRole('button', { name: 'Record measurement' }).click()
  await page
    .locator('.sim-project-list')
    .getByRole('button', { name: 'Main breaker', exact: true })
    .click()
  await page.getByLabel('Main breaker open', { exact: true }).uncheck()
  await page.getByRole('button', { name: 'Energize', exact: true }).click()
  await page.getByLabel('Root cause', { exact: true }).selectOption('breaker')
  await page
    .getByLabel('Before a resistance or continuity check', { exact: true })
    .selectOption('isolate')
  await page.getByRole('button', { name: 'Submit diagnosis and repair' }).click()
  await expect(page.getByRole('heading', { name: 'Repair verified' })).toBeVisible()
})

test('capstone draft remains isolated and exposes the full PDH in the inspector', async ({ page }) => {
  await page.goto('/simulators/wiring')
  const name = page.getByRole('textbox', { name: 'Project name' })
  await name.fill('Training robot draft')
  await page.goto('/simulators/capstone')
  await page.getByRole('button', { name: /Open assessment bench/ }).click()
  await expect(page).toHaveURL(/\/simulators\/wiring\?project=capstone/)
  await expect(name).toHaveValue('Competition robot · integration assessment')
  await expect(page.getByRole('heading', { name: 'Validation', exact: true })).toHaveCount(0)
  await page.locator('.sim-project-list').getByRole('button', { name: 'REV PDH', exact: true }).click()
  await expect(page.getByLabel('Show all 24 PDH channels')).toBeChecked()
  await page.getByText('Branch protection', { exact: true }).click()
  await expect(page.getByText(/^PDH channel 23 · /)).toBeVisible()
  await name.fill('Capstone handoff')
  await page.getByRole('link', { name: 'Return to competition assessment' }).click()
  await page.getByRole('button', { name: /Resume assessment bench/ }).click()
  await expect(name).toHaveValue('Capstone handoff')
  await page.goto('/simulators/wiring')
  await expect(name).toHaveValue('Training robot draft')
})

test('legacy conversion edits only the migration draft and retains its tool navigation', async ({
  page,
}) => {
  await page.goto('/simulators/wiring')
  const name = page.getByRole('textbox', { name: 'Project name' })
  const architecture = page.getByLabel('Architecture', { exact: true })
  await name.fill('Shared bench')
  await page.goto('/simulators/wiring?project=migration')
  await expect(architecture).toHaveValue('rio2')
  await name.fill('Legacy conversion')
  await architecture.selectOption('systemcore')
  await expect(page.getByRole('button', { name: 'Energize', exact: true })).toBeVisible()
  await page
    .getByRole('navigation', { name: 'Circuit workspace tools' })
    .getByRole('link', { name: 'CAN network' })
    .click()
  await expect(page).toHaveURL(/\/simulators\/can\?project=migration/)
  await expect(name).toHaveValue('Legacy conversion')
  await expect(architecture).toHaveValue('systemcore')
  await expect(page.getByRole('link', { name: 'Return to controller migration' })).toHaveAttribute(
    'href',
    '/simulators/migration',
  )
  await page.goto('/simulators/wiring')
  await expect(name).toHaveValue('Shared bench')
})

test('harness illustration exercise grades a defect based on its drawing', async ({ page }) => {
  await page.goto('/simulators/harness')
  await page.getByText('Identify a workmanship defect', { exact: true }).click()
  await expect(page.getByRole('img', { name: /center terminal sits farther/ })).toBeVisible()
  await page.getByLabel('Which defect is shown?').selectOption('Backed out')
  await page.getByRole('button', { name: 'Submit identification' }).click()
  await expect(page.getByText(/^Correct\. The center terminal sits farther/)).toBeVisible()
  await page.getByRole('button', { name: 'Next image' }).click()
  await expect(page.getByRole('img', { name: /retention feature faces down/ })).toBeVisible()
})

test('schematic node drag persists and the selectable terminal form adds a wire', async ({ page }) => {
  await page.goto('/simulators/wiring')
  const heading = page.locator('.react-flow__node[data-id="battery"] .sim-node-heading')
  await heading.scrollIntoViewIfNeeded()
  const bounds = await heading.boundingBox()
  expect(bounds).not.toBeNull()
  if (!bounds) throw new Error('Battery node has no geometry')
  const x = bounds.x + bounds.width / 2
  const y = bounds.y + bounds.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 42, y + 25, { steps: 8 })
  await page.mouse.up()
  await expect
    .poll(() =>
      page.evaluate(() => {
        const saved = JSON.parse(
          localStorage.getItem('wireframe8029.v1.workbench-draft') ?? '{"devices":[]}',
        )
        return saved.devices.find((device: { id: string }) => device.id === 'battery')?.x
      }),
    )
    .toBeGreaterThan(440)
  await page.getByLabel('Start terminal', { exact: true }).selectOption('controller:can2-high')
  await page.getByLabel('End terminal', { exact: true }).selectOption('end-2:can1-high')
  await page.getByRole('button', { name: 'Add wire', exact: true }).click()
  await expect(page.getByText('68 connections', { exact: false }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Disconnect wire', exact: true })).toBeVisible()
})

test('uses rest and jolt observations to identify and verify damaged CAN wiring', async ({ page }) => {
  await page.goto('/troubleshooting')
  await page.getByLabel('Case', { exact: true }).selectOption('impact')
  await expect(page.getByRole('heading', { name: 'Communications drop after a jolt' })).toBeVisible()
  await page.getByRole('button', { name: 'Record discovery snapshot', exact: true }).click()
  await expect(page.getByText('Rest capture 1 · 3 device(s) discovered')).toBeVisible()
  await page.getByRole('button', { name: 'Apply simulated jolt', exact: true }).click()
  await page.getByRole('button', { name: 'Record discovery snapshot', exact: true }).click()
  await expect(page.getByText('Jolt capture 2 · 1 device(s) discovered')).toBeVisible()
  await page.getByRole('button', { name: 'Return to rest condition', exact: true }).click()
  await page.getByText('Project wires (17)', { exact: true }).click()
  await page.getByRole('button', { name: /SPARK MAX · CAN L → Kraken X60 \/ Talon FX · CAN L/ }).click()
  await page.getByRole('button', { name: 'Disconnect wire', exact: true }).click()
  await page.getByLabel('Start terminal', { exact: true }).selectOption('spark:can1-low')
  await page.getByLabel('End terminal', { exact: true }).selectOption('talon:can1-low')
  await page.getByRole('button', { name: 'Add wire', exact: true }).click()
  await page.getByRole('button', { name: 'Apply simulated jolt', exact: true }).click()
  await page.getByRole('button', { name: 'Record discovery snapshot', exact: true }).click()
  await expect(page.getByText('Jolt capture 3 · 3 device(s) discovered')).toBeVisible()
  await page.getByLabel('Root cause', { exact: true }).selectOption('impact')
  await page
    .getByLabel('Before a resistance or continuity check', { exact: true })
    .selectOption('isolate')
  await page.getByRole('button', { name: 'Submit diagnosis and repair' }).click()
  await expect(page.getByRole('heading', { name: 'Repair verified' })).toBeVisible()
})

test('motor bench exposes the two REV SPARK MAX profiles with distinct operating points', async ({
  page,
}) => {
  await page.goto('/simulators/motor')
  await page.getByLabel('Mechanical load (N·m)', { exact: true }).fill('0')
  await page.getByLabel('Duty command (%)', { exact: true }).fill('100')
  await page.getByLabel('Motor and controller', { exact: true }).selectOption('neo11')
  await expect(page.getByTestId('shaft-speed')).toHaveText('5676 rpm')
  await page.getByLabel('Motor and controller', { exact: true }).selectOption('neo550')
  await expect(page.getByTestId('shaft-speed')).toHaveText('11000 rpm')
  await expect(
    page.getByRole('link', { name: 'REV SPARK MAX motor and sensor compatibility' }),
  ).toBeVisible()
})
