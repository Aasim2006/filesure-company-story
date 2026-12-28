import { describe, it, expect } from "vitest"
import { readFileSync } from "node:fs"
import { processData } from "../src/utils/processData"

const rawData = JSON.parse(
  readFileSync(
    new URL("../public/filings.json", import.meta.url),
    "utf8"
  )
)

const result = processData(rawData)

describe("FileSure dataset integration", () => {

  it("preserves all original filings", () => {
    expect(result.originalFilings).toHaveLength(19)
  })

  it("removes the duplicate from the timeline", () => {
    expect(result.timeline).toHaveLength(18)
  })

  it("selects eight financial records", () => {
    expect(result.financials).toHaveLength(8)
  })

  it("detects the duplicate filing", () => {
    const duplicate = result.issues.find(
      issue => issue.type === "Duplicate filing"
    )

    expect(duplicate.id).toBe("S1081")
  })

  it("selects the revised financial accounts", () => {
    const account = result.financials.find(
      item => item.financial_year === "2021-22"
    )

    expect(account.id).toBe("S1171")
    expect(account.revenueINR).toBe(41290000)
    expect(account.profitINR).toBe(2980000)
  })

  it("correctly converts crores to INR", () => {
    const account = result.financials.find(
      item => item.financial_year === "2022-23"
    )

    expect(account.revenueINR).toBe(63800000)
  })

  it("preserves suspicious financial figures", () => {
    const account = result.financials.find(
      item => item.financial_year === "2023-24"
    )

    expect(account.revenueINR).toBe(891000)
    expect(account.profitINR).toBe(77000)
  })

  it("preserves negative profits", () => {
    const account = result.financials.find(
      item => item.financial_year === "2019-20"
    )

    expect(account.profitINR).toBe(-2260000)
  })

  it("sorts the timeline chronologically", () => {
    const dates = result.timeline.map(
      record => record.normalizedDate
    )

    expect(dates).toEqual([...dates].sort())
  })

  it("does not invent missing financial records", () => {
    const missingYear = result.financials.find(
      item => item.financial_year === "2020-21"
    )

    expect(missingYear).toBeUndefined()
  })

  it("preserves the original loan repayment date", () => {
    const repayment = result.timeline.find(
      item => item.id === "S1190"
    )

    expect(repayment.filed).toBe("2019-06-30")
  })

  it("handles an empty dataset", () => {
    const empty = processData({
      company: "Test Company",
      filings: [],
    })

    expect(empty.timeline).toHaveLength(0)
    expect(empty.financials).toHaveLength(0)
    expect(empty.issues).toHaveLength(0)
  })

})

describe("Financial analysis integration", () => {

  it("detects six main findings", () => {
    expect(result.issues).toHaveLength(6)
  })

  it("detects the missing financial year", () => {
    expect(result.missingYears)
      .toEqual(["2020-21"])
  })

  it("detects suspicious financial figures", () => {
    const issue = result.issues.find(
      item => item.type === "Unusual financial pattern"
    )

    expect(issue.id).toBe("S1239")
    expect(issue.status).toBe("Needs review")
  })

  it("detects the loan inconsistency", () => {
    const issue = result.issues.find(
      item => item.type === "Loan filing date inconsistency"
    )

    expect(issue.ids).toContain("S1190")
    expect(issue.ids).toContain("S1102")
  })

  it("detects missing annual returns", () => {
    const issue = result.issues.find(
      item => item.type === "Incomplete annual returns"
    )

    expect(issue.missingYears).toHaveLength(6)
  })

  it("flags both affected growth percentages", () => {
    expect(result.flaggedGrowthYears)
      .toEqual(["2023-24", "2024-25"])
  })

  it("calculates the latest profit margin", () => {
    const latest = result.financials.at(-1)

    expect(latest.profitMargin).toBe(9.1)
  })

  it("avoids growth calculation across missing years", () => {
    const record = result.financials.find(
      item => item.financial_year === "2021-22"
    )

    expect(record.revenueGrowth).toBeNull()
  })

  it("preserves the original suspicious revenue", () => {
    const record = result.financials.find(
      item => item.financial_year === "2023-24"
    )

    expect(record.revenueINR).toBe(891000)
    expect(record.growthFlagged).toBe(true)
  })

})