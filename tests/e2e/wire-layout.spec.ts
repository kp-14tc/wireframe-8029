import { expect, test } from '@playwright/test'
import { makeReferenceBench, appendWire } from '../../src/features/simulators/benchModel'
import { makeDevice } from '../../src/engine'
import type { Project } from '../../src/types/contracts'

test('moves a wire run, detours around a moved part, restores fixed bends, and resets the route', async ({
  page,
}) => {
  const devices = [
    makeDevice('breaker', 'left', 0, 112),
    makeDevice('breaker', 'right', 640, 112),
    makeDevice('camera', 'block', 320, 320),
  ]
  const seed = appendWire({ ...makeReferenceBench(), devices, wires: [] }, 'left:out', 'right:in')
  const storage = 'wireframe8029.v1.workbench-draft'
  await page.addInitScript(
    ({ storage, seed }) => {
      if (!localStorage.getItem(storage)) localStorage.setItem(storage, JSON.stringify(seed))
    },
    { storage, seed },
  )
  await page.goto('/simulators/wiring')
  const read = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!) as Project, storage)
  const line = page.locator('.react-flow__edge-path')
  const edge = page.locator('.react-flow__edge')
  await expect(line).toHaveCount(1)
  await page.locator('.sim-flow').scrollIntoViewIfNeeded()
  await edge.focus()
  await edge.press('Enter')
  const bar = edge.getByRole('button', { name: /Move wire segment/ }).first()
  await expect(bar).toBeVisible()
  const box = await bar.boundingBox()
  if (!box) throw Error('No draggable wire bar')
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - 44, { steps: 10 })
  await page.mouse.up()
  await expect.poll(async () => (await read()).wires[0].route?.length).toBe(2)
  const fixed = (await read()).wires[0].route
  expect((await read()).wires[0]).toMatchObject({
    a: 'left:out',
    b: 'right:in',
    lengthM: seed.wires[0].lengthM,
  })
  const originalPath = await line.getAttribute('d')
  const blocker = page.locator('.react-flow__node[data-id="block"]')
  const drag = await blocker.locator('.sim-node-heading').boundingBox()
  const zoom = await page
    .locator('.react-flow__viewport')
    .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a)
  if (!drag) throw Error('No camera')
  const x = drag.x + drag.width / 2,
    y = drag.y + drag.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, y + (fixed![0].y - 345) * zoom, { steps: 12 })
  await page.mouse.up()
  await expect(line).not.toHaveAttribute('d', originalPath!)
  expect((await read()).wires[0].route).toEqual(fixed)
  await page.getByRole('button', { name: 'Undo change' }).click()
  await expect(line).toHaveAttribute('d', originalPath!)
  await page.reload()
  await expect(line).toHaveAttribute('d', originalPath!)
  await edge.focus()
  await edge.press('Enter')
  await edge.getByRole('button', { name: 'Move bend 1', exact: true }).press('ArrowUp')
  await expect.poll(async () => (await read()).wires[0].route![0].y).toBeLessThan(fixed![0].y)
  await page.getByRole('button', { name: 'Reset to automatic routing' }).click()
  await expect.poll(async () => (await read()).wires[0].route).toBeUndefined()
})

test('reference wires clear unrelated hardware and all component names in realistic view', async ({
  page,
}) => {
  await page.goto('/simulators/wiring')
  await page.getByRole('button', { name: 'Realistic', exact: true }).click()
  await expect(page.locator('.react-flow__edge-path')).toHaveCount(67)
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const project = JSON.parse(localStorage.getItem('wireframe8029.v1.workbench-draft')!) as Project
        const boxes = [...document.querySelectorAll<HTMLElement>('.react-flow__node')].map((n) => ({
          id: n.dataset.id!,
          body: n.getBoundingClientRect(),
          label: n.querySelector('.sim-node-heading')!.getBoundingClientRect(),
        }))
        const hits = new Set<string>()
        for (const edge of document.querySelectorAll<SVGGElement>('.react-flow__edge')) {
          const w = project.wires.find((w) => w.id === edge.dataset.id)!
          const path = edge.querySelector<SVGPathElement>('.react-flow__edge-path')!,
            matrix = path.getScreenCTM()!
          const length = path.getTotalLength()
          for (let i = 0; i <= length; i += 2) {
            const pt = path.getPointAtLength(i).matrixTransform(matrix)
            const inside = (box: DOMRect) =>
              pt.x > box.left + 1 && pt.x < box.right - 1 && pt.y > box.top + 1 && pt.y < box.bottom - 1
            for (const box of boxes) {
              if (inside(box.label)) hits.add(w.id + ' crosses label ' + box.id)
              if (box.id !== w.a.split(':')[0] && box.id !== w.b.split(':')[0] && inside(box.body))
                hits.add(w.id + ' crosses body ' + box.id)
            }
          }
        }
        return [...hits]
      }),
    )
    .toEqual([])
})

test('drags a straight wire through a camera and grabs it again inside the hitbox', async ({ page }) => {
  const devices = [
    makeDevice('breaker', 'left', 0, 112),
    makeDevice('breaker', 'right', 640, 112),
    makeDevice('camera', 'cam', 320, 240),
  ]
  const seed = appendWire({ ...makeReferenceBench(), devices, wires: [] }, 'left:out', 'right:in')
  await page.addInitScript((p) => {
    const key = 'wireframe8029.v1.workbench-draft'
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(p))
  }, seed)
  await page.goto('/simulators/wiring')
  const edge = page.locator('.react-flow__edge')
  const readRoute = () =>
    page.evaluate(
      () => JSON.parse(localStorage.getItem('wireframe8029.v1.workbench-draft')!).wires[0].route,
    )
  await edge.focus()
  await edge.press('Enter')
  const bar = edge.locator('.sim-wire-grip.horizontal').first()
  await page.locator('.sim-flow').scrollIntoViewIfNeeded()
  const knob = await bar.boundingBox(),
    cam = await page.locator('.react-flow__node[data-id="cam"]').boundingBox()
  if (!knob || !cam) throw Error('Missing wire or camera')
  const x = knob.x + knob.width / 2,
    y = knob.y + knob.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x, cam.y + cam.height / 2, { steps: 15 })
  await page.mouse.up()
  await expect
    .poll(
      async () =>
        (await readRoute())?.filter((p: { through?: string[] }) => p.through?.includes('cam')).length,
    )
    .toBe(2)
  const grab = () =>
    edge.locator('.sim-wire-grip.horizontal').evaluateAll((grips) => {
      const box = document.querySelector('.react-flow__node[data-id="cam"]')!.getBoundingClientRect()
      for (const g of grips) {
        const r = g.getBoundingClientRect(),
          x = r.x + r.width / 2,
          y = r.y + r.height / 2
        if (
          x > box.x &&
          x < box.right &&
          y > box.y &&
          y < box.bottom &&
          g.contains(document.elementFromPoint(x, y))
        )
          return { x, y }
      }
      return null
    })
  await expect.poll(grab).not.toBeNull()
  const before = await readRoute(),
    pos = (await grab())!
  await page.mouse.move(pos.x, pos.y)
  await page.mouse.down()
  await page.mouse.move(pos.x, pos.y + 8, { steps: 4 })
  await page.mouse.up()
  await expect.poll(readRoute).not.toEqual(before)
  const fixed = await readRoute()
  await page.reload()
  await edge.focus()
  await edge.press('Enter')
  expect(await readRoute()).toEqual(fixed)
  await page.getByRole('button', { name: 'Reset to automatic routing' }).click()
  await expect.poll(readRoute).toBeUndefined()
})
