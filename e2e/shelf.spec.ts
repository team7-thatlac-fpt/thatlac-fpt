import { expect, test } from '@playwright/test'

test('shelf layouts retain results and the search link works at 375 px with a keyboard', async ({ page, browser }, testInfo) => {
  const stamp = Date.now()
  const walletTitle = 'Ví da nâu ở thư viện'
  const account = await page.request.post('/api/auth/register', {
    data: { name: 'Ngọc Anh', email: `shelf-${stamp}@example.com`, password: 'password-123' },
  })
  expect(account.status()).toBe(201)
  const foundDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())
  const ids: number[] = []

  try {
    for (const item of [
      { title: walletTitle, category: 'wallet', foundLocation: 'Thư viện, tầng 2' },
      { title: 'Bình nước xanh', category: 'bottle', foundLocation: 'Sân bóng' },
      { title: 'Chìa khóa có móc đỏ', category: 'keys', foundLocation: 'Cổng Alpha' },
    ]) {
      const response = await page.request.post('/api/found-items', {
        data: {
          ...item, foundDate, keptAt: 'Phòng bảo vệ Alpha', finderName: 'Ngọc Anh',
          finderContact: 'demo@example.com', verificationQuestion: 'Có gì đặc biệt trên món đồ?',
          verificationAnswer: 'hình ngôi sao',
        },
      })
      expect(response.status()).toBe(201)
      ids.push((await response.json()).id)
    }

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/#found')
    const wallet = page.getByRole('article').filter({ hasText: walletTitle })
    await expect(wallet).toBeVisible()
    const listButton = page.getByRole('button', { name: 'List', exact: true })
    const cardsButton = page.getByRole('button', { name: 'Cards' })
    await expect(listButton).toHaveAttribute('aria-pressed', 'true')
    await expect(listButton).toHaveCSS('background-color', 'rgb(36, 59, 114)')
    await expect(cardsButton).toHaveCSS('background-color', 'rgb(255, 255, 255)')
    await expect(page.getByRole('region', { name: 'Found item results' })).toHaveCSS('grid-template-columns', /^\d+(\.\d+)?px$/)
    if (process.env.LAB_SCREENSHOTS) await page.screenshot({ path: testInfo.outputPath('shelf-list.png'), fullPage: true })
    await cardsButton.click()
    await expect(cardsButton).toHaveAttribute('aria-pressed', 'true')
    await expect(cardsButton).toHaveCSS('background-color', 'rgb(36, 59, 114)')
    await expect(wallet).toBeVisible()
    await expect(page.getByRole('region', { name: 'Found item results' })).toHaveCSS('grid-template-columns', /px \d/)
    if (process.env.LAB_SCREENSHOTS) await page.screenshot({ path: testInfo.outputPath('shelf-cards.png'), fullPage: true })

    await page.getByRole('searchbox').fill('vi da')
    await page.getByLabel('Filter by category').selectOption('wallet')
    const link = await page.getByRole('link', { name: 'Open search link' }).getAttribute('href')
    expect(link).toBe('#found/wallet?q=vi+da')

    const phone = await browser.newPage({ viewport: { width: 375, height: 812 }, baseURL: page.url(), reducedMotion: 'reduce' })
    try {
      await phone.goto(`/${link}`)
      const search = phone.getByRole('searchbox', { name: 'Search found items' })
      await expect(search).toHaveValue('vi da')
      await expect(phone.getByRole('article')).toHaveCount(1)
      await expect(phone.getByRole('article')).toContainText(walletTitle)
      expect(await phone.evaluate(() => document.documentElement.scrollWidth)).toBe(375)

      const focusedNames: string[] = []
      for (let i = 0; i < 20; i++) {
        await phone.keyboard.press('Tab')
        const name = await phone.evaluate(() => document.activeElement?.closest('label')?.textContent?.trim())
        if (name?.startsWith('Search found items')) {
          focusedNames.push(name)
          break
        }
      }
      expect(focusedNames).toHaveLength(1)
      await expect(search).toBeFocused()
      expect(await search.evaluate((node) => getComputedStyle(node).outlineStyle)).toBe('solid')
      if (process.env.LAB_SCREENSHOTS) await phone.screenshot({ path: testInfo.outputPath('shelf-mobile.png'), fullPage: true })
    } finally {
      await phone.close()
    }
  } finally {
    for (const id of ids) await page.request.delete(`/api/found-items/${id}`)
  }
})
