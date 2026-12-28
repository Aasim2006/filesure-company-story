// Run after npm run build. Requires playwright-core and Chrome.
import assert from "node:assert/strict"
import { chromium } from "playwright-core"
import { preview } from "vite"
import { readFileSync } from "node:fs"
const raw = JSON.parse(readFileSync("public/filings.json", "utf8"))
const browser = await chromium.launch(
  process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: "chrome" },
)
const server = await preview({base:process.env.TEST_BASE || "/",
  preview: { host: "127.0.0.1", port: 0, open: false },
})
try {
  const page = await browser.newPage({ reducedMotion: "reduce" })
  page.setDefaultTimeout(4000)
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  const url = server.resolvedUrls.local[0]
  const get = (selector) => page.locator(selector)
  const click = (selector) =>
    get(selector)
      .first()
      .evaluate((el) => el.click())
  for (const width of [1440, 393]) {
    await page.setViewportSize({ width, height: 852 })
    await page.goto(url)
    await get(".warning-banner").waitFor()
    await get(".quality-filter")
      .last()
      .evaluate((el) => el.click())
    await click(".warning-banner")
    assert.equal(await get(".quality-item").count(), 2)
    assert.match(
      await get(".quality-filter.active").innerText(),
      /Needs review/,
    )
    await click("#ownership a")
    assert.match(
      await get(".quality-item").first().innerText(),
      /Incomplete annual returns/,
    )
    await click('nav a[href="#data-quality"]')
    assert.equal(await get(".quality-item").count(), 6)
    const year = get(".year-button").filter({ hasText: "2019" })
    assert.match(await year.innerText(), /Loan filing dates/)
    await year.evaluate((el) => el.click())
    await click(".event-warning")
    assert.match(
      await get(".quality-item").first().innerText(),
      /Loan filing date/,
    )
    await get(".explorer-search input").fill("S1081")
    assert.equal(await get(".explorer-record").count(), 2)
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
    console.log("Navigation, search and width passed", width)
  }
  let input = {
    ...raw,
    filings: [
      null,
      {
        id: { bad: true },
        form: "Director joined",
        name: "K",
        filed: "2020-02-03",
      },
      ...raw.filings,
    ],
  }
  await page.route("**/filings.json", (route) => route.fulfill({ json: input }))
  await page.reload()
  await get(".year-button").first().waitFor()
  await click(".journey-controls button:last-child")
  await get(".journey-event").first().waitFor()
  assert.ok((await get("#journey").innerText()).includes("K joined"))
  input = {
    filings: Array.from({ length: 10000 }, (_, i) => ({
      id: "Z" + i,
      form: "Other",
      filed: "2020-02-03",
    })),
  }
  await page.reload()
  await get(".year-button").waitFor()
  assert.equal(await get(".journey-event").count(), 0)
  await click(".year-button")
  assert.equal(await get(".journey-event").count(), 40)
  await click(".year-events button")
  assert.equal(await get(".journey-event").count(), 80)
  await get(".explorer-search input").fill("Z9999")
  assert.equal(await get(".explorer-record").count(), 1)
  assert.deepEqual(errors, [])
  console.log("Malformed and 10000 rows passed")
  input = raw
  await page.route("**/FinancialPerformance-*.js", (route) => route.abort())
  await page.reload()
  await get('#financials [role="alert"]').waitFor()
  await get("#filings").waitFor()
  console.log("Chunk failure recovery passed")
} finally {
  await browser.close()
  await server.close()
}