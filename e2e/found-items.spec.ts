import { expect, test } from '@playwright/test'

// The demo path, from the smallest role up: guest -> member -> guest again -> member.
test('a member posts an item, a guest claims it, the member closes it', async ({ page }) => {
  const stamp = Date.now()
  const title = `E2E umbrella ${stamp}`
  const email = `e2e-${stamp}@example.com`
  const dialog = page.getByRole('dialog')
  const card = page.getByRole('article').filter({ hasText: title })

  // Guest: can browse, but posting asks for an account
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'From lost to returned in four steps' })).toBeVisible()
  // bright by default, dark on demand, and the choice survives a reload
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.getByRole('button', { name: 'Switch to dark mode' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByRole('button', { name: 'Switch to light mode' }).click()
  await page.getByRole('link', { name: 'Found items', exact: true }).click()
  await expect(page.getByText('Browsing as guest')).toBeVisible()
  await page.getByRole('button', { name: '+ Post a found item' }).click()
  await dialog.getByRole('button', { name: 'New here? Register' }).click()
  await dialog.getByLabel('Name').fill('An')
  await dialog.getByLabel('Email').fill(email)
  await dialog.getByLabel('Password').fill('password-123')
  await dialog.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible()

  // Member: posts an item
  await page.getByRole('button', { name: '+ Post a found item' }).click()
  await page.getByLabel(/^Title/).fill(title)
  await page.getByLabel(/^Found location/).fill('Gate 1')
  await page.getByLabel(/^Pick-up place/).fill('Security office')
  await page.getByLabel(/^Your contact/).fill('an@example.com')
  await page.getByLabel(/^Verification question/).fill('Which colour is the handle?')
  await page.getByLabel(/^Answer/).fill('Green')
  await page.getByRole('button', { name: 'Post item' }).click()
  await expect(card).toBeVisible()

  // Guest: no manage buttons, claims by answering the question
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByText('Browsing as guest')).toBeVisible()
  await expect(card).not.toContainText('an@example.com')
  await expect(card.getByRole('button', { name: 'Delete' })).toHaveCount(0)
  await card.getByRole('button', { name: 'Claim', exact: true }).click()
  await card.getByLabel('Your name').fill('Binh')
  await card.getByLabel('Your contact').fill('binh@example.com')
  await card.getByLabel('Your answer').fill('blue')
  await card.getByRole('button', { name: 'Check my answer' }).click()
  await expect(card.getByRole('alert')).toHaveText('Wrong answer. 2 attempts left')
  await card.getByLabel('Your answer').fill('green')
  await card.getByRole('button', { name: 'Check my answer' }).click()
  await expect(card.getByRole('status')).toContainText('an@example.com')
  const code = await card.getByLabel('Your pick-up code').locator('strong').innerText()

  // Guest: opens the detail page, reads the timeline, reports the post
  await card.getByRole('link', { name: `Details for ${title}` }).click()
  const detail = page.getByRole('dialog')
  await expect(detail.getByText('Handed in and posted')).toBeVisible()
  await detail.getByRole('button', { name: 'Report this post' }).click()
  await detail.getByLabel('What is wrong with this post?').fill('E2E check')
  await detail.getByRole('button', { name: 'Send report' }).click()
  await expect(detail.getByRole('status')).toContainText('An admin will review')
  await detail.getByRole('button', { name: 'Close' }).click()

  // Member again: sees who tried, marks it returned, deletes it
  await page.getByRole('button', { name: 'Sign in' }).click()
  await dialog.getByLabel('Email').fill(email)
  await dialog.getByLabel('Password').fill('password-123')
  await dialog.getByRole('button', { name: 'Sign in' }).click()
  await card.getByRole('button', { name: 'Who tried?' }).click()
  await expect(card).toContainText('binh@example.com')
  page.on('dialog', (confirm) => confirm.accept())
  await card.getByRole('button', { name: 'Enter pick-up code' }).click()
  await card.getByLabel('Pick-up code', { exact: true }).fill(code)
  await card.getByRole('button', { name: 'Confirm hand-over' }).click()
  await expect(card.getByText('Returned', { exact: true })).toBeVisible()
  await card.getByRole('button', { name: 'Delete' }).click()
  await expect(card).toHaveCount(0)
})
