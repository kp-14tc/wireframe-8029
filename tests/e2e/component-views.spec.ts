import { expect, test } from '@playwright/test'

for (const mode of ['Schematic', 'Realistic']) {
  test('keeps devices and wires visible during a drag in ' + mode, async ({ page }) => {
    await page.goto('/simulators/wiring')
    if (mode === 'Realistic') {
      await page.getByRole('button', { name: mode, exact: true }).click()
      await expect(page.locator('.sim-hardware-portrait svg')).toHaveCount(21)
    }
    const battery = page.locator('.react-flow__node[data-id="battery"]')
    const edges = page.locator('.react-flow__edge')
    await expect(edges).toHaveCount(67)
    await battery.scrollIntoViewIfNeeded()
    const heading = await battery.locator('.sim-node-heading').boundingBox()
    if (!heading) throw new Error('Battery heading missing')
    const edgePath = page.locator('.react-flow__edge-path').first()
    const initialPath = await edgePath.getAttribute('d')
    const watchCanvas = await page.evaluateHandle(() => {
      const nodes = [...document.querySelectorAll<HTMLElement>('.react-flow__node')]
      const edges = [...document.querySelectorAll('.react-flow__edge')]
      const missing = new Set<string>()
      function sample() {
        for (const n of nodes) {
          if (!n.isConnected || getComputedStyle(n).visibility === 'hidden') missing.add(n.dataset.id!)
        }
        for (const e of edges) if (!e.isConnected) missing.add(e.getAttribute('data-id')!)
      }
      const observer = new MutationObserver(sample)
      observer.observe(document.querySelector('.react-flow__viewport')!, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['style'],
      })
      return { missing, observer }
    })
    const x = heading.x + heading.width / 2
    const y = heading.y + heading.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 62, y + 22, { steps: 14 })
    await expect(edgePath).not.toHaveAttribute('d', initialPath!)
    await page.mouse.up()
    await expect(edges).toHaveCount(67)
    const missing = await watchCanvas.evaluate(({ missing, observer }) => {
      observer.disconnect()
      return [...missing]
    })
    expect(missing).toEqual([])
    await page.getByRole('button', { name: 'Undo change' }).click()
    await expect(edgePath).toHaveAttribute('d', initialPath!)
    await expect(page.getByRole('button', { name: 'Undo change' })).toBeDisabled()
  })
}

test('switches the same circuit between views and remembers the preference', async ({ page }) => {
  await page.goto('/simulators/wiring')
  const handles = page.locator('.react-flow__handle')
  const addresses = () =>
    handles.evaluateAll((pins) => pins.map((pin) => pin.getAttribute('data-id')).sort())
  const edges = page.locator('.react-flow__edge')
  await expect(edges).toHaveCount(67)
  const before = await addresses()
  const saved = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('wireframe8029.v1.workbench-draft')!))
  const originalProject = await saved()
  await page.getByRole('button', { name: 'Realistic', exact: true }).click()
  const drawings = page.locator('.sim-hardware-portrait > svg')
  await expect(drawings).toHaveCount(21)
  // The only raster layer is the local STEP render. All connectors remain addressable SVG.
  const layers = page.locator('.sim-hardware-portrait image')
  await expect(layers).toHaveCount(1)
  await expect(
    page.locator('.sim-hardware-portrait[data-device-id="controller"] image'),
  ).toHaveAttribute('href', '/assets/systemcore-face.png')
  await expect(page.locator('.sim-hardware-portrait:not(:has([data-socket]))')).toHaveCount(0)
  await expect(page.locator('.sim-wire-jacket')).toHaveCount(67)
  await expect(edges).toHaveCount(67)
  expect(await addresses()).toEqual(before)
  expect(await saved()).toEqual(originalProject)
  await expect(page.getByRole('button', { name: 'Undo change' })).toBeDisabled()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Realistic', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(drawings).toHaveCount(21)
  await page.getByRole('button', { name: 'Schematic', exact: true }).click()
  await expect(drawings).toHaveCount(0)
  expect(await addresses()).toEqual(before)
  expect(await saved()).toEqual(originalProject)
})

test('connects at the drawn contacts after rotation and keeps every full-bank contact aligned', async ({
  page,
}) => {
  await page.goto('/simulators/wiring')
  await page.getByRole('button', { name: 'Realistic', exact: true }).click()
  await page.getByText('Project actions', { exact: true }).click()
  await page.getByRole('button', { name: 'Load reference robot', exact: true }).click()
  await page.getByText('Project actions', { exact: true }).click()
  const components = page.locator('.sim-project-list').first()
  await components.getByRole('button', { name: /REV PDH/ }).click()
  await page.getByRole('checkbox', { name: 'Show all 24 PDH channels' }).check()
  await expect(page.locator('[data-nodeid="pdh"].sim-socket-handle')).toHaveCount(52)
  await components.getByRole('button', { name: /Systemcore/ }).click()
  await page.getByRole('button', { name: /Rotate 90°/ }).click()
  const art = page.locator('.sim-hardware-portrait[data-device-id="controller"]')
  await expect(art).toHaveAttribute('data-rotation', '90')
  await page.locator('.sim-flow').scrollIntoViewIfNeeded()
  const mismatches = await page.locator('.sim-socket-handle').evaluateAll((pins) => {
    return pins
      .filter((pin) => {
        const node = pin.getAttribute('data-nodeid'),
          id = pin.getAttribute('data-handleid')
        const socket = document.querySelector(
          `.sim-hardware-portrait[data-device-id="${node}"] [data-socket="${id}"]`,
        )
        if (!socket) return true
        const box = socket.getBoundingClientRect(),
          x = box.x + box.width / 2,
          y = box.y + box.height / 2
        return !pin.contains(document.elementFromPoint(x, y))
      })
      .map((pin) => pin.getAttribute('data-id'))
  })
  expect(mismatches).toEqual([])
  const target = page.locator(
    '.sim-hardware-portrait[data-device-id="terminator"] [data-socket="can1-high"]',
  )
  const a = await art.locator('[data-socket="can2-high"]').boundingBox()
  const b = await target.boundingBox()
  if (!a || !b) throw new Error('Missing illustrated socket')
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 })
  await page.mouse.up()
  await expect(page.locator('.react-flow__edge')).toHaveCount(18)
  const wires = await page.evaluate(
    () => JSON.parse(localStorage.getItem('wireframe8029.v1.workbench-draft')!).wires,
  )
  expect(wires).toContainEqual(
    expect.objectContaining({ a: 'controller:can2-high', b: 'terminator:can1-high' }),
  )
  await page.locator('[data-nodeid="controller"][data-handleid="can2-low"]').press('Enter')
  await page.locator('[data-nodeid="terminator"][data-handleid="can1-low"]').press('Space')
  await expect(page.locator('.react-flow__edge')).toHaveCount(19)
})

test('adds an MK5i, moves it as one assembly, and restores the separately wired members', async ({
  page,
}) => {
  await page.goto('/simulators/wiring')
  await page.getByText('Project actions', { exact: true }).click()
  await page.getByRole('button', { name: 'New empty project' }).click()
  await page.getByRole('button', { name: 'Realistic', exact: true }).click()
  const library = page.locator('.sim-library-group')
  await library.getByRole('button', { name: 'SDS MK5i swerve module' }).click()
  const handles = page.locator('.sim-socket-handle')
  await expect(handles).toHaveCount(14)
  await expect(page.locator('.sim-module-frame')).toHaveCount(1)
  const draft = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('wireframe8029.v1.workbench-draft')!))
  const initial = await draft()
  const [drive, steer, encoder] = initial.devices
  const port = page.locator(`[data-nodeid="${encoder.id}"][data-handleid="can-thru-high"]`)
  await expect(port).toBeVisible()
  await page.getByLabel('Start terminal', { exact: true }).selectOption(encoder.id + ':can-thru-high')
  await page.getByLabel('End terminal', { exact: true }).selectOption(steer.id + ':can1-high')
  await page.getByRole('button', { name: 'Add wire', exact: true }).click()
  const heading = page.locator(`.react-flow__node[data-id="${drive.id}"] .sim-node-heading`)
  await heading.scrollIntoViewIfNeeded()
  const b = await heading.boundingBox()
  if (!b) throw Error('Missing MK5i drive motor')
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await page.mouse.down()
  await page.mouse.move(b.x + b.width / 2 + 28, b.y + b.height / 2 + 19, { steps: 8 })
  await page.mouse.up()
  await expect.poll(async () => (await draft()).devices[0].x).not.toBe(drive.x)
  const moved = await draft()
  for (let i = 1; i < 3; i++)
    expect(moved.devices[i].x - initial.devices[i].x).toBeCloseTo(moved.devices[0].x - drive.x)
  expect(moved.wires).toHaveLength(1)
  await page.getByRole('button', { name: 'Undo change' }).click()
  expect((await draft()).devices).toEqual(initial.devices)
  await page.reload()
  await expect(handles).toHaveCount(14)
  await expect(page.locator('.react-flow__edge')).toHaveCount(1)
  for (const name of ['REV NEO V1.1', 'REV NEO 550', 'Generic DC camera'])
    await library.getByRole('button', { name, exact: true }).click()
  await expect(page.locator('.sim-hardware-portrait')).toHaveCount(6)
  await expect(handles).toHaveCount(24)
})

test('turns components through four positions and rotates one complete corner independently', async ({
  page,
}) => {
  await page.goto('/simulators/wiring')
  await page.getByRole('button', { name: 'Realistic', exact: true }).click()
  const project = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('wireframe8029.v1.workbench-draft')!))
  const initial = await project()
  const list = page.locator('.sim-project-list').first()
  await list.getByRole('button', { name: /^Front left · Drive Kraken X60$/ }).click()
  const button = page.getByRole('button', { name: /^Rotate 90°/ })
  const art = page.locator('[data-device-id="mk5i-fl-drive"].sim-hardware-portrait')
  for (const n of [0, 90, 180, 270]) {
    await button.click()
    await expect(art).toHaveAttribute('data-rotation', String(n))
    const delta = await page
      .locator('[data-nodeid="mk5i-fl-drive"].sim-socket-handle')
      .evaluateAll((pins) =>
        Math.max(
          ...pins.map((pin) => {
            const r = pin.getBoundingClientRect()
            const q = document
              .querySelector(
                `[data-device-id="mk5i-fl-drive"] [data-socket="${pin.getAttribute('data-handleid')}"]`,
              )!
              .getBoundingClientRect()
            return (
              Math.abs(r.x + r.width / 2 - q.x - q.width / 2) +
              Math.abs(r.y + r.height / 2 - q.y - q.height / 2)
            )
          }),
        ),
      )
    expect(delta).toBeLessThan(1)
  }
  await page.getByRole('button', { name: 'Rotate module 90°' }).click()
  const turned = await project()
  expect(turned.wires).toEqual(initial.wires)
  expect(turned.devices.filter((d: { mk5i?: { id: string } }) => d.mk5i?.id !== 'mk5i-fl')).toEqual(
    initial.devices.filter((d: { mk5i?: { id: string } }) => d.mk5i?.id !== 'mk5i-fl'),
  )
  await page.reload()
  await expect(art).toHaveAttribute('data-rotation', '0')
})

test('moves a fixed-size plate from its own handle and keeps the encoder on the wheel axis', async ({
  page,
}) => {
  await page.goto('/simulators/wiring')
  const frame = page.locator('[data-module-id="mk5i-fl"]')
  const handle = frame.getByRole('button', { name: 'Move Front left · SDS MK5i' })
  const draft = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('wireframe8029.v1.workbench-draft')!))
  const size = () => frame.evaluate((el) => [el.clientWidth, el.clientHeight])
  await expect(handle).toBeVisible()
  await expect.poll(draft).toBeTruthy()
  const initial = await draft(),
    originalSize = await size()
  for (const view of ['Schematic', 'Realistic']) {
    await page.getByRole('button', { name: view, exact: true }).click()
    await handle.scrollIntoViewIfNeeded()
    const before = await draft(),
      b = (await handle.boundingBox())!
    const x = b.x + b.width / 2,
      y = b.y + b.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 16, y + 14, { steps: 8 })
    await page.mouse.up()
    await expect
      .poll(
        async () => (await draft()).devices.find((d: { id: string }) => d.id === 'mk5i-fl-encoder').x,
      )
      .not.toBe(before.devices.find((d: { id: string }) => d.id === 'mk5i-fl-encoder').x)
    expect(await size()).toEqual(originalSize)
  }
  for (let i = 0; i < 4; i++) {
    for (const corner of ['fl', 'fr', 'rl', 'rr']) {
      const wheel = page.locator(`[data-module-id="mk5i-${corner}"] [data-wheel-axis]`)
      const encoder = page.locator(`[data-device-id="mk5i-${corner}-encoder"] [data-encoder-axis]`)
      await expect
        .poll(async () => {
          const w = (await wheel.boundingBox())!,
            e = (await encoder.boundingBox())!
          return Math.hypot(
            w.x + w.width / 2 - e.x - e.width / 2,
            w.y + w.height / 2 - e.y - e.height / 2,
          )
        })
        .toBeLessThan(1)
    }
    await page.getByRole('button', { name: 'Rotate module 90°' }).click()
    expect(await size()).toEqual(originalSize)
  }
  expect((await draft()).wires).toEqual(initial.wires)
  await page.reload()
  expect(await size()).toEqual(originalSize)
})

test('reconnects the default radio through a spare AUX jack and inspects the light harness', async ({
  page,
}) => {
  await page.goto('/simulators/wiring')
  for (const [a, b, name] of [
    ['controller:ethernet', 'radio:aux2', 'Ethernet patch cable'],
    ['controller:rsl', 'rsl:rsl', 'Signal light harness'],
  ]) {
    const edge = page.locator(
      `.react-flow__edge[data-id="${a.endsWith('rsl') ? 'signal-light-harness' : 'radio-ethernet'}"]`,
    )
    await edge.focus()
    await edge.press('Enter')
    await expect(page.locator('.sim-side-header strong').filter({ hasText: name })).toBeVisible()
    await expect(page.getByLabel('Conductor gauge (AWG)')).toHaveCount(0)
    await page.getByRole('button', { name: 'Disconnect wire' }).click()
    await page.getByLabel('Start terminal', { exact: true }).selectOption(a)
    await page.getByLabel('End terminal', { exact: true }).selectOption(b)
    await page.getByRole('button', { name: 'Add wire', exact: true }).click()
    await expect(page.locator('.react-flow__edge')).toHaveCount(67)
  }
})

test('Backspace deletes the selected wire, device or module and Undo restores its wiring', async ({
  page,
}) => {
  await page.goto('/simulators/wiring')
  const draft = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('wireframe8029.v1.workbench-draft')!))
  const frame = page.locator('[data-module-id="mk5i-fl"]')
  const tab = frame.getByRole('button')
  await expect(tab).toBeVisible()
  const initial = await draft()
  const undo = page.getByRole('button', { name: 'Undo change' })
  const edge = page.locator('.react-flow__edge[data-id="radio-ethernet"]')
  await edge.focus()
  await edge.press('Enter')
  await page.keyboard.press('Backspace')
  await expect(edge).toHaveCount(0)
  await undo.click()
  await expect.poll(draft).toEqual(initial)

  const encoder = page.locator('.react-flow__node[data-id="mk5i-fl-encoder"] .sim-node-heading')
  await encoder.click()
  const search = page.getByRole('searchbox', { name: 'Search hardware' })
  await search.fill('can')
  await search.press('Backspace')
  await expect(search).toHaveValue('ca')
  await expect(encoder).toBeVisible()
  await encoder.click()
  await page.keyboard.press('Backspace')
  await expect(encoder).toHaveCount(0)
  await expect(frame).toBeVisible()
  await expect(page.locator('.react-flow__edge')).toHaveCount(initial.wires.length - 6)
  await undo.click()
  await expect.poll(draft).toEqual(initial)
  await tab.click()
  await expect(tab).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: 'Remove module' })).toBeVisible()
  await page.keyboard.press('Backspace')
  await expect(frame).toHaveCount(0)
  const after = await draft()
  expect(after.devices).toEqual(
    initial.devices.filter((d: { mk5i?: { id: string } }) => d.mk5i?.id !== 'mk5i-fl'),
  )
  expect(after.wires).toEqual(
    initial.wires.filter(
      (w: { a: string; b: string }) => ![w.a, w.b].some((p) => p.startsWith('mk5i-fl-')),
    ),
  )
  await undo.click()
  await expect.poll(draft).toEqual(initial)
})

test('mounted CANcoder wire exits follow the plate diagonal and handles land on all six contacts', async ({
  page,
}) => {
  await page.goto('/simulators/wiring')
  await page.getByRole('button', { name: 'Realistic', exact: true }).click()
  const tab = page.locator('[data-module-id="mk5i-fl"] button')
  await tab.focus()
  await tab.press('Enter')
  for (let i = 0; i < 4; i++) {
    await expect
      .poll(() =>
        page.evaluate(() => {
          const part = document.querySelector('[data-device-id="mk5i-fl-encoder"]')!
          const center = (e: Element) => {
            const r = e.getBoundingClientRect()
            return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
          }
          const a = center(part.querySelector('[data-socket="pos"]')!),
            b = center(part.querySelector('[data-socket="can-thru-low"]')!)
          const plate = document
            .querySelector<SVGGElement>('[data-module-id="mk5i-fl"] svg > g')!
            .getScreenCTM()!
          const start = new DOMPoint(178, 82).matrixTransform(plate),
            end = new DOMPoint(82, 178).matrixTransform(plate)
          const dx = b.x - a.x,
            dy = b.y - a.y
          const angleError =
            Math.abs(dx * (end.y - start.y) - dy * (end.x - start.x)) /
            (Math.hypot(dx, dy) * Math.hypot(end.x - start.x, end.y - start.y))
          return Math.max(
            angleError,
            ...[...part.querySelectorAll('[data-socket]')].map((socket) => {
              const pin = center(
                document.querySelector(
                  '[data-nodeid="mk5i-fl-encoder"][data-handleid="' +
                    socket.getAttribute('data-socket') +
                    '"]',
                )!,
              )
              const art = center(socket)
              return Math.hypot(pin.x - art.x, pin.y - art.y)
            }),
          )
        }),
      )
      .toBeLessThan(0.05)
    await page.getByRole('button', { name: 'Rotate module 90°' }).click()
  }
})

test('selects the whole plate in panel layout and moves it by its origin', async ({ page }) => {
  await page.goto('/simulators/layout')
  const select = page.getByRole('combobox', { name: 'Component', exact: true })
  await select.selectOption('module:mk5i-fl')
  const x = page.getByLabel('X (mm)', { exact: true })
  await x.fill('32')
  await expect(x).toHaveValue('32')
  await page.getByRole('button', { name: 'Rotate module 90°' }).click()
  await expect(x).toHaveValue('32')
  await select.selectOption('mk5i-fl-encoder')
  await expect(page.getByRole('button', { name: /^Rotate 90°/ })).toBeVisible()
})

test('direct realistic preview preserves the preferred view and project history', async ({ page }) => {
  await page.goto('/simulators/wiring?view=realistic')
  await expect(page.getByRole('button', { name: 'Realistic', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.locator('.sim-wire-jacket')).toHaveCount(67)
  expect(await page.evaluate(() => localStorage.getItem('wireframe8029.v1.component-view'))).toBeNull()
  await page.getByRole('button', { name: 'De-energize', exact: true }).click()
  await page.getByRole('button', { name: 'Schematic', exact: true }).click()
  await expect(page).toHaveURL(/wiring$/)
  await expect(page.getByRole('button', { name: 'Undo change' })).toBeEnabled()
  await page.getByRole('button', { name: 'Undo change' }).click()
  await expect(page.getByRole('button', { name: 'De-energize', exact: true })).toBeVisible()
})

test('shows the assembled MK5i and fits the whole cutaway inside the wiring canvas', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/simulators/wiring?view=realistic')
  const frame = page.locator('[data-module-id="mk5i-fl"]')
  await frame.locator('button').click()
  const preview = page.locator('.sim-module-portrait img')
  await expect(preview).toBeVisible()
  await preview.evaluate((el: HTMLImageElement) => el.decode())
  const plate = frame.locator('svg image')
  await expect(plate).toHaveAttribute('href', /mk5i-top\.webp$/)
  await plate.evaluate(async (el: SVGImageElement) => {
    const image = new Image()
    image.src = el.href.baseVal
    await image.decode()
  })
  await page.getByRole('button', { name: 'Zoom to selected component' }).click()
  await expect
    .poll(() =>
      frame.evaluate((el) => {
        const bounds = el.getBoundingClientRect()
        const board = el.closest('.sim-flow')!.getBoundingClientRect()
        return (
          bounds.height > board.height * 0.6 &&
          bounds.left >= board.left &&
          bounds.top >= board.top &&
          bounds.right <= board.right &&
          bounds.bottom <= board.bottom
        )
      }),
    )
    .toBe(true)
  await expect(page.getByRole('button', { name: 'Undo change' })).toBeDisabled()
})
