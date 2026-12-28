import { describe, it, expect } from "vitest"
import {
  calculateGrowth,
  calculateProfitMargin,
  analyzeFinancials,
} from "../src/utils/financialAnalysis"

describe("Financial analysis", () => {

  it("calculates positive revenue growth", () => {
    expect(calculateGrowth(150, 100)).toBe(50)
  })

  it("calculates negative revenue growth", () => {
    expect(calculateGrowth(80, 100)).toBe(-20)
  })

  it("handles unchanged revenue", () => {
    expect(calculateGrowth(100, 100)).toBe(0)
  })

  it("handles zero previous revenue", () => {
    expect(calculateGrowth(100, 0)).toBeNull()
  })

  it("handles missing revenue", () => {
    expect(calculateGrowth(null, 100)).toBeNull()
  })

  it("calculates profit margin", () => {
    expect(calculateProfitMargin(20, 100)).toBe(20)
  })

  it("preserves negative profit margins", () => {
    expect(calculateProfitMargin(-10, 100)).toBe(-10)
  })

  it("handles zero revenue", () => {
    expect(calculateProfitMargin(10, 0)).toBeNull()
  })

  it("detects missing financial years", () => {
    const result = analyzeFinancials([
      { financial_year: "2019-20", revenueINR: 100 },
      { financial_year: "2021-22", revenueINR: 200 },
    ])

    expect(result.missingYears).toEqual(["2020-21"])
  })

  it("does not calculate growth across missing years", () => {
    const result = analyzeFinancials([
      { financial_year: "2019-20", revenueINR: 100 },
      { financial_year: "2021-22", revenueINR: 200 },
    ])

    expect(result.analyzedFinancials[1].revenueGrowth)
      .toBeNull()
  })

  it("calculates growth for consecutive years", () => {
    const result = analyzeFinancials([
      { financial_year: "2022-23", revenueINR: 100 },
      { financial_year: "2023-24", revenueINR: 150 },
    ])

    expect(result.analyzedFinancials[1].revenueGrowth)
      .toBe(50)
  })

  it("detects multiple missing years", () => {
    const result = analyzeFinancials([
      { financial_year: "2018-19", revenueINR: 100 },
      { financial_year: "2021-22", revenueINR: 200 },
    ])

    expect(result.missingYears)
      .toEqual(["2019-20", "2020-21"])
  })

  it("handles empty financial data", () => {
    const result = analyzeFinancials([])

    expect(result.analyzedFinancials).toHaveLength(0)
    expect(result.missingYears).toHaveLength(0)
  })

  it("rejects invalid financial years", () => {
    const result = analyzeFinancials([
      { financial_year: "2022-27", revenueINR: 100 }
    ])

    expect(result.issues[0].type)
      .toBe("Invalid financial year")
  })

  it("calculates the latest reported profit margin", () => {
    expect(calculateProfitMargin(10230000, 112460000))
      .toBe(9.1)
  })

})