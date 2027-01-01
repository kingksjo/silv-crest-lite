const { chromium } = require('playwright')
const check = require('node:assert/strict')
const { readFileSync } = require('node:fs')
;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url())
    })
    page.setDefaultTimeout(7500)
    await page.context().setOffline(true)
    await page.setContent(readFileSync('silver-crest.html', 'utf8'))
    const click = (sel) => page.locator(sel).click()
    const eq = async (sel, v) => check.equal(await page.textContent(sel), v)
    const resize = async (width, height) => {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(150)
    }
    async function checkLayout() {
      const issues = await page.evaluate(() => {
        const issues = []
        if (document.documentElement.scrollWidth > innerWidth) issues.push('page too wide')
        for (const b of document.querySelectorAll('button,.driveControls label')) {
          if (b.offsetWidth && b.scrollWidth > b.offsetWidth + 2) issues.push(b.id || b.textContent)
        }
        const frame = document.querySelector('#viewport')?.getBoundingClientRect()
        for (const node of document.querySelectorAll('#diagram .unit')) {
          const box = node.getBoundingClientRect()
          if (
            box.left < frame.left - 1 ||
            box.top < frame.top - 1 ||
            box.bottom > frame.bottom + 1 ||
            box.right > frame.right + 1
          )
            issues.push(node.id)
        }
        return issues
      })
      check.deepEqual(issues, [])
    }
    await page.waitForSelector('#optimized')
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(530)
    check(await page.evaluate(() => [...document.images].every((i) => i.naturalWidth > 800)))
    await page.screenshot({ path: 'test-results/selector-preview.png', fullPage: true })
    await click('.compare')
    check.match(await page.textContent('.result'), /35 Wh less/)
    await page.locator('#compare input').last().fill('6')
    check.match(await page.textContent('.result'), /more/)
    await page.keyboard.press('Escape')
    await resize(320, 720)
    await checkLayout()
    await resize(1440, 900)
    await click('#optimized')
    await page.mouse.move(1, 1)
    await page.waitForFunction(() => document.querySelector('#reading').textContent === '800 W')
    await page.waitForTimeout(1100)
    await page.screenshot({ path: 'test-results/optimized-preview.png', fullPage: true })
    await click('#pause')
    await eq('#live', 'Power limited')
    await page.selectOption('#budget', 'Eco')
    await eq('#reading', '400 W')
    await page.selectOption('#load', 'Vegetables')
    await eq('#reading', '400 W')
    await click('#systems')
    await click('#existing')
    check(await page.isVisible('.traceCanvas canvas'))
    await click('#systems')
    await click('#optimized')
    await eq('#reading', '400 W')
    await page.selectOption('#fault', 'JAM')
    await eq('#live', 'Jam locked')
    await eq('#reading', '0 W')
    check(await page.isDisabled('#run'))
    await page.selectOption('#fault', '')
    await eq('#live', 'Stopped')
    await click('#run')
    await click('#step')
    await eq('#reading', '20 W')
    await click('#key')
    check(await page.isVisible('#legendTitle'))
    await click('#close')
    await click('#reset')
    await click('#pause')
    for (const [width, height] of [
      [1440, 900],
      [1366, 768],
      [1100, 768],
      [1024, 768],
      [901, 768],
      [768, 1024],
      [701, 800],
      [700, 800],
      [390, 844],
      [320, 700],
    ]) {
      await resize(width, height)
      console.log('Checking', width)
      await checkLayout()
      for (const tab of ['#detailTab', '#circuitTab']) {
        await click(tab)
        await page.waitForTimeout(160)
        await page.waitForFunction(() =>
          [...document.querySelectorAll('.tabs button')].every(
            (b) => b.scrollWidth <= b.offsetWidth + 1,
          ),
        )
        await checkLayout()
      }
      if (width === 390 || width === 1440) {
        for (const b of await page.locator('nav button').all()) {
          await b.click()
          const id = await b.getAttribute('data-id')
          check.equal(await page.getAttribute('.unit.selected', 'data-ref'), id)
          if (await page.isVisible('#mobilePart')) await click('#mobilePart')
        }
      }
    }
    check.deepEqual(errors, [])
    console.log('Offline comparison, routing, controls and optimized drawings passed')
  } finally {
    await browser.close()
  }
})()
