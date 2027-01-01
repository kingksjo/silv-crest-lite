const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
    await p.context().setOffline(true)
    p.setDefaultTimeout(7000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.setContent(fs.readFileSync('silver-crest.html', 'utf8'))
    const click = (x) => p.locator(x).click()
    await click('#optimized')
    await click('#showSheets')
    await p.evaluate(() => document.fonts.ready)
    const a = p.locator('.sheetTools div:first-child button')
    for (let i = 0; i < 4; i++) {
      await a.nth(i).click()
      const overlaps = await p.evaluate(() => {
        const els = [...document.querySelectorAll('.sheetScroll text')].map((e) => [
          e.textContent,
          e.getBoundingClientRect(),
        ])
        return els.flatMap(([s, a], i) =>
          els
            .slice(i + 1)
            .flatMap(([t, b]) =>
              a.right > b.left && b.right > a.left && a.top < b.bottom - 2 && b.top < a.bottom - 2
                ? [[s, t]]
                : [],
            ),
        )
      })
      assert.deepEqual(overlaps, [])
      if (i === 2) await p.screenshot({ path: 'test-results/schematic-detail-preview.png' })
    }
    await click('.sheetScroll [data-part="U2"]')
    await p.getByRole('button', { name: 'RX W_DATA' }).click()
    await p.getByRole('button', { name: /E01 · U3/ }).click()
    assert.equal(await a.first().getAttribute('aria-pressed'), 'true')
    assert.match(await p.textContent('.sheetInfo'), /AC meter/)
    await click('[aria-label="Zoom in"]')
    assert.equal(await p.textContent('.sheetTools div:last-child button:nth-child(2)'), '125%')
    const data = await p.getAttribute('.sheetTop a', 'href')
    const csv = decodeURIComponent(data.split(',')[1])
    assert.match(csv, /"U2","Drive MCU","RX","W_DATA"/)
    const outDir = process.env.UPDATE_ENGINEERING ? 'engineering' : 'test-results'
    fs.mkdirSync(outDir, { recursive: true })
    fs.writeFileSync(outDir + '/SC8-terminals.csv', csv)
    await p.pdf({ path: outDir + '/SC8-schematic.pdf', preferCSSPageSize: true, printBackground: true })
    for (const width of [1100, 901, 768, 701, 390, 320]) {
      await p.setViewportSize({ width, height: 800 })
      await p.waitForTimeout(150)
      assert(
        await p.evaluate(() => document.querySelector('#schematic').scrollWidth <= innerWidth),
        width + ' schematic',
      )
      await p.keyboard.press('Escape')
      await p.waitForSelector('#schematic', { state: 'detached' })
      const overlap = await p.evaluate(() => {
        const a = document.querySelector('.tabs').getBoundingClientRect()
        const b = document.querySelector('.actions').getBoundingClientRect()
        const c = document.querySelector('.brand').getBoundingClientRect()
        return (a.right > b.left && a.top < b.bottom) || (a.left < c.right && a.top < c.bottom)
      })
      assert.equal(overlap, false, width + ' header')
      await click('#showSheets')
    }
    await p.keyboard.press('Escape')
    await click('#systems')
    await click('#existing')
    await p.selectOption('#fault', 'JAM')
    await click('[data-graph="1"]')
    await click('#volts')
    await click('#rms')
    assert.equal(await p.textContent('#reading'), '155.6 V')
    for (let i = 0; i < 4; i++) await click('#step')
    assert.equal(await p.textContent('#reading'), '0 V')
    assert(await p.isDisabled('[data-speed="2"]'))
    await p.selectOption('#fault', '')
    assert.equal(await p.textContent('#reading'), '0 V')
    assert.deepEqual(errors, [])
    console.log('Schematic, terminal tracing, exports, responsive navigation and stall voltage passed')
  } finally {
    await b.close()
  }
})()
