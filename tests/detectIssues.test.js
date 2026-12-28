import { describe, it, expect } from "vitest"

import {
  detectFinancialIssues,
  detectLoanIssues,
} from "../src/utils/detectIssues"

import {
  analyzeFinancials,
} from "../src/utils/financialAnalysis"

function account(year, revenue) {
  return {
    id: `A${year}`,
    startYear: year,
    financial_year:
      `${year}-${String(year + 1).slice(-2)}`,
    revenueINR: revenue,
  }
}

describe("Suspicious financial value detection", () => {

  it("detects a sharp decline followed by recovery", () => {
    const result = detectFinancialIssues([
      account(2021, 1000),
      account(2022, 10),
      account(2023, 1200),
    ])

    expect(result.issues[0].type)
      .toBe("Unusual financial pattern")
  })

  it("flags suspicious decline in the latest year", () => {
    const result = detectFinancialIssues([
      account(2022, 1000),
      account(2023, 50),
    ])

    expect(result.issues[0].type)
      .toBe("Unusual revenue decline")

    expect(result.issues[0].message)
      .toContain("No consecutive following-year data")
  })

  it("does not flag normal business fluctuations", () => {
    const result = detectFinancialIssues([
      account(2022, 1000),
      account(2023, 850),
      account(2024, 1100),
    ])

    expect(result.issues).toHaveLength(0)
  })

  it("flags both affected growth years", () => {
    const result = detectFinancialIssues([
      account(2021, 1000),
      account(2022, 10),
      account(2023, 1200),
    ])

    expect(result.flaggedGrowthYears)
      .toEqual(["2022-23", "2023-24"])
  })

  it("does not compare non-consecutive years", () => {
    const result = detectFinancialIssues([
      account(2020, 1000),
      account(2022, 10),
    ])

    expect(result.issues).toHaveLength(0)
  })

  it("preserves suspicious original values", () => {
    const data = [
      account(2021, 1000),
      account(2022, 10),
      account(2023, 1200),
    ]

    detectFinancialIssues(data)

    expect(data[1].revenueINR).toBe(10)
  })

  it("flags an exact 90 percent decline", () => {
    const result = detectFinancialIssues([
      account(2022, 1000),
      account(2023, 100),
    ])

    expect(result.issues).toHaveLength(1)
  })

  it("does not treat missing revenue as zero", () => {
    const result = detectFinancialIssues([
      account(2022, 1000),
      account(2023, null),
    ])

    expect(result.issues).toHaveLength(0)
  })

  it("flags zero revenue after positive revenue", () => {
    const result = detectFinancialIssues([
      account(2022, 1000),
      account(2023, 0),
    ])

    expect(result.issues).toHaveLength(1)
  })

})

describe("Conflicting and missing accounts", () => {

  it("does not classify conflicting accounts as missing", () => {
    const result = analyzeFinancials(
      [
        account(2021, 100),
        account(2023, 200),
      ],
      [
        {
          type: "Conflicting accounts",
          status: "Needs review",
          year: "2022-23",
        },
      ]
    )

    expect(result.missingYears).toHaveLength(0)

    expect(result.analyzedFinancials[1].revenueGrowth)
      .toBeNull()
  })

  it("still detects genuinely missing accounts", () => {
    const result = analyzeFinancials([
      account(2021, 100),
      account(2023, 200),
    ])

    expect(result.missingYears)
      .toEqual(["2022-23"])
  })

})

describe("Loan inconsistency detection", () => {

  const registration = {
    id: "L1",
    form: "Loan registered",
    lender: "Example Bank",
    amount_inr: 500000,
    normalizedDate: "2023-05-10",
  }

  const repayment = {
    id: "L2",
    form: "Loan repaid",
    lender: "Example Bank",
    amount_inr: 500000,
    normalizedDate: "2022-05-10",
  }

  it("flags repayment before registration", () => {
    const result = detectLoanIssues([
      registration, repayment
    ])

    expect(result).toHaveLength(1)
    expect(result[0].status).toBe("Needs review")
  })

  it("accepts a normal loan timeline", () => {
    const result = detectLoanIssues([
      registration,
      {
        ...repayment,
        normalizedDate: "2024-01-10",
      },
    ])

    expect(result).toHaveLength(0)
  })

  it("does not match different lenders", () => {
    const result = detectLoanIssues([
      registration,
      { ...repayment, lender: "Another Bank" },
    ])

    expect(result).toHaveLength(0)
  })

  it("does not match different loan amounts", () => {
    const result = detectLoanIssues([
      registration,
      { ...repayment, amount_inr: 900000 },
    ])

    expect(result).toHaveLength(0)
  })

  it("handles differences in lender capitalisation", () => {
    const result = detectLoanIssues([
      registration,
      { ...repayment, lender: " EXAMPLE BANK " },
    ])

    expect(result).toHaveLength(1)
  })

  it("respects an earlier matching registration", () => {
    const result = detectLoanIssues([
      {
        ...registration,
        id: "L3",
        normalizedDate: "2021-01-01",
      },
      repayment,
      registration,
    ])

    expect(result).toHaveLength(0)
  })

})