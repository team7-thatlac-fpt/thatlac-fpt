import { expect, test } from '@playwright/test'

test('post a found item, claim it with the right answer, then delete it', async ({ page }) => {
  const title = `E2E umbrella ${Date.now()}`
  await page.goto('/')

  await page.getByRole('button', { name: '+ Post a found item' }).click()
  await page.getByLabel(/^Title/).fill(title)
  await page.getByLabel(/^Found location/).fill('Gate 1')
  await page.getByLabel(/^Pick-up place/).fill('Security office')
  await page.getByLabel(/^Your name/).fill('An')
  await page.getByLabel(/^Your contact/).fill('an@example.com')
  await page.getByLabel(/^Verification question/).fill('Which colour is the handle?')
  await page.getByLabel(/^Answer/).fill('Green')
  await page.getByRole('button', { name: 'Post item' }).click()

  const card = page.getByRole('article').filter({ hasText: title })
  await expect(card).toBeVisible()
  await expect(card).not.toContainText('an@example.com')

  await card.getByRole('button', { name: 'Claim' }).click()
  await card.getByLabel('Your name').fill('Binh')
  await card.getByLabel('Your contact').fill('binh@example.com')
  await card.getByLabel('Your answer').fill('blue')
  await card.getByRole('button', { name: 'Check my answer' }).click()
  await expect(card.getByRole('alert')).toHaveText('Wrong answer. 2 attempts left')
  await card.getByLabel('Your answer').fill('green')
  await card.getByRole('button', { name: 'Check my answer' }).click()
  await expect(card.getByRole('status')).toContainText('an@example.com')

  page.once('dialog', (dialog) => dialog.accept())
  await card.getByRole('button', { name: 'Delete' }).click()
  await expect(card).toHaveCount(0)
})
