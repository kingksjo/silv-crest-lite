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
    await page.context().setOffline(true)
    page.setDefaultTimeout(6000)
    const open = async () => {
      await page.setContent(readFileSync('silver-crest.html', 'utf8'))
      await page.locator('#compareLive').click()
    }
    const click = (sel) => page.locator(sel).click()
    const tab = (n) => click('[data-graph="' + n + '"]')
    const time = () => page.textContent('time')
    const canvas = page.locator('.traceCanvas canvas')
    const chart = () => canvas.evaluate((c) => c.toDataURL())
    const power = () => page.locator('[data-stat="0"]').allTextContents()
    await open()
    await page.selectOption('.transport select', '2')
    await page.waitForSelector('[data-load="Dense yam"][aria-pressed="true"]', { timeout: 16000 })
    await page.waitForFunction(() => document.querySelector('time').textContent >= '00:13.0')
    await click('#pairPause')
    await page.mouse.move(3, 3)
    const paused = await time()
    check.equal((await power())[1], '800W')
    await page.screenshot({ path: 'test-results/comparison-preview.png' })
    const graphs = [await chart()]
    await tab(1)
    graphs.push(await chart())
    await tab(2)
    graphs.push(await chart())
    check.equal(new Set(graphs).size, 3)
    check.equal((await page.textContent('.milestone')).match(/Wh/g)?.length, 2)
    check.equal(await time(), paused)
    await click('.graphExpand')
    check(await page.isHidden('.pairCards'))
    await page.keyboard.press('Escape')
    check(await page.isVisible('.pairCards'))
    await click('#pairStep')
    check.notEqual(await time(), paused)
    await click('#replay')
    await page.waitForTimeout(400)
    await tab(0)
    await canvas.click({ position: { x: 100, y: 90 } })
    check(await page.isVisible('.clearProbe'))
    check.equal(await page.textContent('#pairPause'), 'Resume')
    await tab(1)
    check.match(await page.textContent('.probeTime'), /Waveform at/)
    await tab(2)
    await click('.clearProbe')
    check(await page.isHidden('.clearProbe'))
    await click('#manual')
    await click('[data-load="Yam"]')
    await page.selectOption('#pairMode', 'Eco')
    await page.waitForFunction(
      () => document.querySelector('.blue.machine [data-stat="0"]').textContent === '400W',
    )
    await click('#pairPause')
    await click('#jam')
    check.deepEqual(await power(), ['2600W', '0W'])
    await click('#jam')
    check.deepEqual(await power(), ['0W', '0W'])
    await click('#pairStop')
    await click('#pairPause')
    await click('[aria-label="Model assumptions"]')
    check(await page.isVisible('#assumptions'))
    await page.keyboard.press('Escape')
    for (const width of [1440, 1366, 1100, 961, 900, 768, 701, 390, 320]) {
      await page.setViewportSize({ width, height: width === 1366 ? 768 : 900 })
      for (const n of [0, 1, 2]) {
        await tab(n)
        const issues = await page.evaluate(() => {
          const list = []
          if (document.documentElement.scrollWidth > innerWidth) list.push('width')
          for (const el of document.querySelectorAll(
            'button,.pickBudget,.machineData,.graphSection,.keys,.labTitle,.workload,.transport',
          )) {
            if (el.offsetWidth && el.scrollWidth > el.offsetWidth + 3)
              list.push(el.id || el.className || el.textContent)
          }
          return list
        })
        check.deepEqual(issues, [], width + 'px view ' + n + ' ' + issues)
      }
    }
    await page.setViewportSize({ width: 1280, height: 800 })
    await click('#systems')
    for (const sys of ['existing', 'optimized']) {
      await click('#' + sys)
      for (const n of [0, 1, 2]) {
        await tab(n)
        check(await canvas.isVisible())
      }
      await click('.goCompare')
      check.equal(await page.inputValue('#pairMode'), 'Eco')
      await click('#systems')
      check(await canvas.isVisible())
      await click('#systems')
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('about:blank')
    await open()
    check.equal(await time(), '00:00.0')
    check.equal(await page.textContent('#pairPause'), 'Resume')
    check.deepEqual(errors, [])
    console.log(
      'Live comparison, graphs, manual controls, isolated navigation, layouts and reduced motion passed',
    )
  } finally {
    await browser.close()
  }
})()
