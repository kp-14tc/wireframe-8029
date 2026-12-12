import { test, expect } from '@playwright/test'

test('searches tutorials, official docs and matching sections with shareable URLs', async ({ page }) => {
  await page.goto('/learn')
  await page.getByRole('link', { name: 'Search tutorials' }).click()
  const search = page.getByRole('searchbox', { name: 'Search learning resources' })
  await search.fill('pin backs out')
  await expect(page.getByRole('link', { name: 'Inspect and document a harness' })).toBeVisible()
  await page.getByRole('button', { name: 'Official docs', exact: true }).click()
  await search.fill('wire a Kraken')
  await expect(
    page.getByRole('link', { name: 'Kraken X60 wiring and modular terminals' }),
  ).toHaveAttribute('href', /docs.wcproducts.com/)
  await page.reload()
  await expect(search).toHaveValue('wire a Kraken')
  await page.getByRole('button', { name: 'Tutorials', exact: true }).click()
  await search.fill('crimp')
  const section = page.locator('.tutorial-result a[href*="#section-"]').first()
  await section.click()
  await expect(page).toHaveURL(/\/learn\/.+#section-\d+/)
  await expect(page.locator(new URL(page.url()).hash)).toBeInViewport()
})

test('loads the timestamped private embed only on request and preserves the offline checklist', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 375, height: 812 })
  const outbound: string[] = []
  await page.route(/youtube(-nocookie)?\.com|ytimg\.com/, (route) => {
    outbound.push(route.request().url())
    return route.fulfill({ body: '<html>Video host fixture</html>', contentType: 'text/html' })
  })
  await page.goto('/reference?type=videos')
  await expect(page.locator('.practical-card')).toHaveCount(27)
  await expect(page.locator('iframe')).toHaveCount(0)
  expect(outbound).toEqual([])
  const clip = page
    .locator('.practical-card')
    .filter({ has: page.getByRole('heading', { name: 'Inspect a Powerpole crimp' }) })
  await expect(clip.getByRole('link', { name: 'Watch on YouTube' })).toHaveAttribute(
    'href',
    /v=Uin91iwJYc8&t=185s/,
  )
  const load = clip.getByRole('button', { name: 'Load video at 3:05' })
  await load.click()
  const consent = page.getByRole('dialog', { name: 'Load YouTube player?' })
  await expect(consent).toBeVisible()
  await expect(consent.getByRole('link', { name: 'privacy policy', exact: true })).toHaveAttribute(
    'href',
    '/privacy',
  )
  await consent.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.locator('iframe')).toHaveCount(0)
  expect(outbound).toEqual([])
  await load.click()
  await consent.getByRole('button', { name: 'Agree and load video' }).click()
  await expect(clip.locator('iframe')).toHaveAttribute(
    'src',
    /youtube-nocookie.com\/embed\/Uin91iwJYc8\?start=185.*autoplay=0/,
  )
  await clip.getByRole('link', { name: 'Open related tutorial' }).click()
  await expect(page).toHaveURL(/harness-inspection#demo-inspect-powerpole/)
  await expect(page.locator('iframe')).toHaveCount(0)
  await context.setOffline(true)
  await expect(page.getByRole('button', { name: 'Video offline' }).first()).toBeDisabled()
  await expect(
    page.getByText('Inspect where the strands enter the barrel', { exact: false }),
  ).toBeVisible()
  await page.getByText('Compare three open-barrel crimp samples').click()
  await expect(page.getByText('Reject · broken strands at the jacket')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('opens part-specific Kraken documents from the wiring inspector', async ({ page }) => {
  await page.goto('/simulators/wiring')
  const list = page.locator('.sim-project-list').first()
  await list
    .getByRole('button', { name: /Kraken|Talon FX/i })
    .first()
    .click()
  const docs = page.getByRole('navigation', { name: 'Quick documentation' })
  await expect(docs.getByRole('link', { name: /Kraken X60 wiring/ })).toHaveAttribute(
    'href',
    /wiring-and-modularity/,
  )
  await expect(docs.getByRole('link', { name: /Phoenix 6 configuration/ })).toHaveAttribute(
    'href',
    /configuration.html/,
  )
})

test('finds an Ethernet demonstration and opens its matching network lesson', async ({ page }) => {
  await page.goto('/reference?type=videos&q=RJ45')
  const card = page.locator('.practical-card')
  await expect(card).toHaveCount(1)
  await expect(card.getByRole('link', { name: 'Watch on YouTube' })).toHaveAttribute(
    'href',
    /9HDR6T_w4SU/,
  )
  await card.getByRole('link', { name: 'Open related tutorial' }).click()
  await expect(page).toHaveURL(/robot-network#demo-terminate-ethernet$/)
  const demo = page.locator('#demo-terminate-ethernet')
  await expect(demo.getByText(/wire-map tester/)).toBeVisible()
  await expect(demo.locator('.inspection-sketch')).toHaveCount(0)
})

test('browses video topics, shares a sorted selection and opens a swerve lesson', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/reference?type=videos')
  await expect(page.getByText('23 videos · 27 chapters')).toBeVisible()
  await expect(page.locator('.video-topic-heading')).toHaveCount(7)
  const topic = page.getByRole('combobox', { name: 'Topic' })
  const sort = page.getByRole('combobox', { name: 'Sort by' })
  await topic.selectOption('motors')
  await sort.selectOption('publisher')
  await page.reload()
  await expect(topic).toHaveValue('motors')
  await expect(sort).toHaveValue('publisher')
  await expect(page.locator('.practical-card')).toHaveCount(6)
  await expect(page.locator('.practical-card').first()).toContainText('Edwin Yazbec')
  await expect(page.locator('.practical-card').last()).toContainText('WCPLLC')
  await sort.selectOption('title')
  await expect(page.locator('.practical-card').first()).toContainText('Check swerve encoder alignment')
  await page.getByRole('searchbox').fill('MK5i')
  const card = page.locator('.practical-card')
  await expect(card).toHaveCount(1)
  await expect(card.getByRole('link', { name: 'Watch on YouTube' })).toHaveAttribute(
    'href',
    /Ae_FBAcguFs/,
  )
  await card.getByRole('link', { name: 'Open related tutorial' }).click()
  await expect(page.locator('#demo-mk5i-assembly')).toBeInViewport()
  await page.goBack()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.locator('.video-topic-heading')).toHaveCount(7)
  await expect(sort).toHaveValue('topic')
  await topic.selectOption('network')
  await page.getByRole('button', { name: 'Official docs', exact: true }).click()
  await expect(page.getByRole('combobox', { name: 'Topic' })).toHaveValue('')
})
