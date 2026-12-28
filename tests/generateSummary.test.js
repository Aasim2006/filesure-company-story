import { describe, it, expect } from "vitest"
import { readFileSync } from "node:fs"

import { processData } from "../src/utils/processData"
import { generateSummary } from "../src/utils/generateSummary"

import {
  formatCurrency,
  formatPercentage,
  formatDate,
} from "../src/utils/formatters"

const rawData = JSON.parse(
  readFileSync(
    new URL("../public/filings.json", import.meta.url),
    "utf8"
  )
)

const data = processData(rawData)
const result = generateSummary(data)

describe("Formatting utilities", () => {

  it("formats crores correctly", () => {
    expect(formatCurrency(112460000)).toBe("₹11.25 Cr")
  })

  it("formats lakhs correctly", () => {
    expect(formatCurrency(891000)).toBe("₹8.91 L")
  })

  it("preserves negative amounts", () => {
    expect(formatCurrency(-2260000)).toBe("-₹22.60 L")
  })

  it("handles zero currency", () => {
    expect(formatCurrency(0)).toBe("₹0")
  })

  it("handles unavailable currency", () => {
    expect(formatCurrency(null)).toBe("Unavailable")
  })

  it("formats percentages", () => {
    expect(formatPercentage(9.1)).toBe("9.10%")
  })

  it("handles missing dates", () => {
    expect(formatDate(null)).toBe("Date unavailable")
  })

})

describe("Dynamic company summary", () => {

  it("identifies the incorporation year", () => {
    expect(result.summary).toContain("2016")
  })

  it("identifies the capital raised", () => {
    expect(result.summary).toContain("₹45.00 L")
  })

  it("identifies the latest financial year", () => {
    expect(result.latestFinancialYear).toBe("2024-25")
  })

  it("identifies the latest revenue", () => {
    expect(result.revenue).toBe(112460000)
  })

  it("identifies the latest profit", () => {
    expect(result.profit).toBe(10230000)
  })

  it("identifies the profit margin", () => {
    expect(result.profitMargin).toBe(9.1)
  })

  it("counts findings requiring review", () => {
    expect(result.reviewCount).toBe(2)
  })

  it("handles empty company information", () => {
    const empty = generateSummary({
      timeline: [],
      financials: [],
      issues: [],
    })

    expect(empty.revenue).toBeNull()
    expect(empty.profit).toBeNull()
    expect(empty.summary).toContain("Insufficient")
  })

  it("describes losses correctly", () => {
    const loss = generateSummary({
      timeline: [],
      financials: [
        {
          financial_year: "2023-24",
          revenueINR: 500000,
          profitINR: -100000,
        },
      ],
      issues: [],
    })

    expect(loss.summary).toContain("loss of ₹1.00 L")
  })

})