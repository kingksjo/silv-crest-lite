const { chromium } = require('playwright'),
  { readFileSync } = require('node:fs'),
  check = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
    const errors = [],
      requests = []
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) requests.push(r.url())
    })
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(6500)
    await p.context().setOffline(true)
    await p.setContent(readFileSync('silver-crest.html', 'utf8'))
    const positivePhase = () =>
      p.waitForFunction(() => {
        const phase = parseInt(document.querySelector('#angle').textContent)
        return phase >= 38 && phase <= 64
      })
    const click = (x) => p.locator(x).click(),
      read = (id) => p.locator(id).textContent(),
      eq = async (id, expected) => check.equal(await read(id), expected)
    await click('#existing')
    await click('[data-graph="1"]')
    await click('#volts')
    await p.waitForSelector('#plot')
    await p.evaluate(() => document.fonts.ready)
    const plot = () => p.evaluate(() => document.getElementById('plot').toDataURL())
    const liveFrame = await plot()
    await p.waitForTimeout(170)
    check.notEqual(liveFrame, await plot())
    await click('#pause')
    const frozen = await plot()
    await p.waitForTimeout(150)
    check.equal(frozen, await plot())
    await click('#fold')
    check.equal(await p.locator('aside').evaluate((e) => e.offsetWidth), 62)
    await click('#fold')
    await p.locator('#phase').fill('90')
    await eq('#reading', '+311 V')
    await eq('#status', 'Passing')
    await click('#rms')
    await eq('#reading', '155.6 V')
    await eq('#inputV', '220 V')
    await click('#rms')
    await eq('#reading', '+311 V')
    await click('#pause')
    await p.mouse.move(1, 1)
    await p.waitForTimeout(520)
    await positivePhase()
    await p.screenshot({ path: 'test-results/schematic-preview.png', fullPage: true })
    await click('#detailTab')
    await p.mouse.move(1, 1)
    await p.waitForTimeout(630)
    await positivePhase()
    await p.screenshot({ path: 'test-results/motor-preview.png', fullPage: true })
    await click('#circuitTab')
    await p.waitForTimeout(680)
    await p.selectOption('.rate select', '0.5')
    await click('#step')
    const held = await read('#angle')
    await click('#detailTab')
    await eq('#angle', held)
    check.equal(await p.inputValue('.rate select'), '0.5')
    await p.keyboard.press('f')
    check(!(await p.isVisible('#plot')))
    await p.keyboard.press('Escape')
    check(await p.isVisible('#plot'))
    await p.keyboard.press('ArrowRight')
    await eq('#angle', ((parseInt(held) + 30) % 360) + '°')
    await click('#reset')
    await p.waitForTimeout(660)
    for (const [width, height] of [
      [1440, 900],
      [1366, 768],
      [1024, 768],
      [901, 768],
      [768, 1024],
      [701, 800],
      [700, 800],
      [390, 850],
      [320, 700],
    ]) {
      await p.setViewportSize({ width, height })
      await p.waitForTimeout(90)
      check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      let bounds = await p.evaluate(() =>
        [...document.querySelectorAll('#diagram .unit')]
          .filter((e) => e.getBoundingClientRect().width)
          .map((e) => {
            const a = e.getBoundingClientRect(),
              v = document.querySelector('#viewport').getBoundingClientRect()
            return a.right > v.right + 1 ||
              a.left < v.left - 1 ||
              a.bottom > v.bottom + 1 ||
              a.top < v.top - 1
              ? e.id
              : null
          })
          .filter(Boolean),
      )
      const ui = await p.evaluate(() =>
        [...document.querySelectorAll('button')]
          .filter((e) => e.offsetWidth > 0 && e.scrollWidth > e.offsetWidth + 1)
          .map((e) => e.id),
      )
      console.log(width, 'bounds', bounds, 'control overflow', ui)
      check(!bounds.length && !ui.length)
      if (![1440, 390].includes(width)) continue
      await p.evaluate(async () => {
        for (const b of document.querySelectorAll('nav button')) {
          b.click()
          await new Promise(requestAnimationFrame)
          if (
            !document.querySelector('.unit.selected[aria-label]') ||
            !document.getElementById('ref').textContent.includes(b.dataset.id)
          )
            throw Error(b.id)
        }
      })
      await click('#reset')
      await p.locator('#phase').scrollIntoViewIfNeeded()
      const rect = await p.locator('#phase').boundingBox()
      await p.mouse.move(rect.x + rect.width * 0.81, rect.y + 10)
      await p.mouse.down()
      await p.mouse.move(rect.x + rect.width * 0.68, rect.y + 10, { steps: 4 })
      await p.mouse.up()
      await eq('#traceMode', 'Probe')
      const phaseNow = await read('#angle')
      await p.waitForTimeout(70)
      await eq('#angle', phaseNow)
      await click('#reset')
      await click('#pause')
      await p.locator('#phase').fill('270')
      await eq('#direction', 'D1 blocking')
      await eq('#reading', '0 V')
      await click('[data-speed="2"]')
      await eq('#reading', '-311 V')
      await click('#step')
      await eq('#angle', '300°')
      await click('#detailTab')
      await eq('#north', 'S')
      await p.locator('#phase').fill('90')
      await eq('#north', 'N')
      await click('#circuitTab')
      await click('#plus')
      await eq('#scale', '150%')
      const viewport = await p.locator('#viewport').boundingBox()
      const transform = () => p.locator('#diagram').evaluate((e) => e.style.transform)
      const previous = await transform()
      await p.mouse.move(viewport.x + viewport.width / 2, viewport.y + viewport.height / 2)
      await p.mouse.down()
      await p.mouse.move(viewport.x + viewport.width / 2 + 42, viewport.y + viewport.height / 2 + 26, {
        steps: 5,
      })
      await p.mouse.up()
      check.notEqual(previous, await transform())
      await click('#scale')
      await eq('#scale', '100%')
      for (const f of ['F1', 'TH1', 'S0']) {
        await click('[data-speed="2"]')
        await p.selectOption('#fault', f)
        await eq('#reading', '0 V')
        check.equal(await p.locator('#node-' + f).getAttribute('data-net'), 'break')
        await p.selectOption('#fault', '')
        await eq('#live', 'Motor off')
      }
      await click('[data-speed="1"]')
      await click('#power')
      await eq('#live', 'Supply off')
      check(await p.isDisabled('[data-speed="1"]'))
      await click('#power')
      await eq('#live', 'Motor off')
      await click('#notes')
      check(await p.isVisible('#guide'))
      await p.keyboard.press('Escape')
      check(!(await p.isVisible('#guide')))
      await click('#key')
      await click('#close')
      await click('#reset')
      await click('#pause')
    }
    console.log('Browser errors', errors)
    check(!errors.length)
    check.deepEqual(requests, [])
  } finally {
    await b.close()
  }
})()
