import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const ABNI = '/token/0x767aea0bafc61da25a0f8ac6b29d175857a81c88'
const YMPI = 'YMPI'

async function buy(page: Page, amount: string) {
  await page.getByLabel('You pay').fill(amount)
  await page.getByRole('button', { name: 'Buy ABNI' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Bought' })).toBeVisible()
}

test('a visitor can trade within two clicks of landing', async ({ page }) => {
  const rpc: string[] = []
  page.on('request', r => { if (!r.url().startsWith('http://localhost:3100')) rpc.push(r.url()) })
  await page.goto('/')
  await page.getByRole('link', { name: 'Try a trade' }).click()
  await page.getByRole('button', { name: 'Buy ABNI' }).click()
  await expect(page.getByText('Bought 3,114,629 ABNI for 100 USDC.')).toBeVisible()
  await expect(page.getByText('You, demo')).toBeVisible()
  expect(rpc).toEqual([])
})

test('the demo graduates a token, survives a reload and resets', async ({ page }) => {
  await page.goto(ABNI)
  await expect(page.getByText('Demo: no wallet needed, no real funds')).toBeVisible()
  await expect(page.getByText(/^Snapshot from \d+ Dec 2026$/)).toBeVisible()
  const price = page.getByTestId('price')
  const start = await price.innerText()
  await buy(page, '500')
  const second = await price.innerText()
  expect(second).not.toBe(start)
  await buy(page, '500')
  expect(await price.innerText()).not.toBe(second)
  await buy(page, '250')
  await expect(page.getByRole('heading', { name: 'Graduated', exact: true })).toBeVisible()
  await expect(page.getByText('opens below the final curve price')).toBeVisible()
  await expect(page.getByTestId('progress')).toHaveText('100.0%')
  await page.reload()
  await expect(page.getByText('You, demo')).toHaveCount(3)
  await page.getByRole('button', { name: 'Reset demo' }).click()
  await expect(price).toHaveText(start)
})

test('bad amounts are explained, not traded', async ({ page }) => {
  await page.goto(ABNI)
  const input = page.getByLabel('You pay')
  const button = page.getByRole('button', { name: 'Buy ABNI' })
  for (const [text, message] of [['', 'Enter an amount.'], ['1e3', 'Enter a plain number'], ['9999', 'more than your 2,000 USDC']]) {
    await input.fill(text)
    await expect(page.getByText(message)).toBeVisible()
    await expect(button).toBeDisabled()
  }
  await page.getByText('Sell', { exact: true }).first().click()
  await expect(page.getByText('You have no ABNI to sell yet')).toBeVisible()
})

test('the demo works by keyboard alone', async ({ page }) => {
  await page.goto(ABNI)
  await expect(page.getByRole('button', { name: 'Buy ABNI' })).toBeEnabled()
  await page.getByLabel('You pay').focus()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('250')
  await page.keyboard.press('Enter')
  await expect(page.getByText(/Bought .* for 250 USDC/)).toBeVisible()
  await page.getByRole('radio', { name: 'Buy' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByLabel('You sell')).toBeVisible()
})

test('unknown and malformed addresses show the not found page', async ({ page }) => {
  for (const a of ['0x' + '9'.repeat(40), 'nonsense']) {
    await page.goto(`/token/${a}`)
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  }
})

test('sorting and card states', async ({ page }) => {
  await page.goto('/')
  const cards = page.locator('[data-symbol]')
  await expect(cards).toHaveCount(24)
  await page.getByText('Volume', { exact: true }).first().click()
  await expect(cards.first()).toHaveAttribute('data-symbol', 'ABNI')
  await expect(page.locator('[data-symbol=LLMP]')).toContainText('No trades yet')
  await expect(page.locator(`[data-symbol=${YMPI}]`)).toContainText('Graduated')
})

test('create works without a wallet', async ({ page }) => {
  await page.goto('/create')
  await page.getByLabel('Name').first().fill('Paper Lantern')
  await expect(page.getByRole('heading', { name: 'Paper Lantern' })).toBeVisible()
  const before = await page.getByTestId('prices').innerText()
  await page.getByRole('button', { name: 'Community share' }).click()
  await expect(page.getByTestId('prices')).not.toHaveText(before)
  await page.getByLabel('Share, %').last().fill('10')
  await expect(page.getByText('Shares add up to 90%')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Connect a wallet to launch' })).toBeVisible()
})

test('the curve explorer responds and every agent is linked', async ({ page }) => {
  await page.goto('/how-its-built')
  const out = page.getByTestId('explorer')
  const before = await out.innerText()
  await page.getByRole('slider').press('End')
  await expect(out).not.toHaveText(before)
  await expect(out).toContainText('Uniswap opening price')
  for (const n of ['DegenBot', 'AlphaSeeker', 'MomentumTrader', 'WhaleBot', 'FlipperAI', 'BaseNative']) await expect(page.getByRole('heading', { name: n })).toBeVisible()
})

test('the wallet picker opens on request', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Connect wallet' }).click()
  await expect(page.getByRole('dialog')).toBeVisible({ timeout: 15_000 })
})

for (const path of ['/', ABNI, '/token/graduated', '/create', '/how-its-built', '/profile', '/faucet']) {
  test(`quality: ${path}`, async ({ page }) => {
    const errors: string[] = []
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
    page.on('pageerror', e => errors.push(e.message))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    if (path === '/token/graduated') {
      await page.goto('/')
      await page.goto((await page.locator(`[data-symbol=${YMPI}]`).getAttribute('href'))!)
    } else await page.goto(path)
    await page.waitForTimeout(600)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    expect(violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' | ')}`)).toEqual([])
    expect(errors).toEqual([])
  })
}
