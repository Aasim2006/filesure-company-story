import { describe, it, expect } from "vitest"
import {
  normalizeDate,
  convertToINR
} from "../src/utils/normalizeData"

describe("Date normalisation", () => {

  it("accepts YYYY-MM-DD format", () => {
    expect(normalizeDate("2023-08-15"))
      .toBe("2023-08-15")
  })

  it("converts DD/MM/YYYY format", () => {
    expect(normalizeDate("15/08/2023"))
      .toBe("2023-08-15")
  })

  it("recognises equivalent dates", () => {
    expect(normalizeDate("29/10/2019"))
      .toBe(normalizeDate("2019-10-29"))
  })

  it("rejects impossible dates", () => {
    expect(normalizeDate("31/02/2024")).toBeNull()
  })

  it("accepts a valid leap year date", () => {
    expect(normalizeDate("29/02/2024"))
      .toBe("2024-02-29")
  })

  it("rejects an invalid leap year date", () => {
    expect(normalizeDate("29/02/2023")).toBeNull()
  })

  it("handles missing dates", () => {
    expect(normalizeDate(null)).toBeNull()
  })

  it("rejects unsupported formats", () => {
    expect(normalizeDate("invalid-date")).toBeNull()
  })

})
describe("Financial unit conversion", () => {

  it("preserves rupee values", () => {
    expect(convertToINR(150000, "rupees"))
      .toBe(150000)
  })

  it("converts lakhs to rupees", () => {
    expect(convertToINR(96.4, "lakhs"))
      .toBe(9640000)
  })

  it("converts crores to rupees", () => {
    expect(convertToINR(6.38, "crores"))
      .toBe(63800000)
  })

  it("preserves negative profits", () => {
    expect(convertToINR(-22.6, "lakhs"))
      .toBe(-2260000)
  })

  it("preserves zero values", () => {
    expect(convertToINR(0, "crores"))
      .toBe(0)
  })

  it("handles uppercase units and spaces", () => {
    expect(convertToINR(5, " LAKHS "))
      .toBe(500000)
  })

  it("handles singular units", () => {
    expect(convertToINR(2, "crore"))
      .toBe(20000000)
  })

  it("rejects unknown units", () => {
    expect(convertToINR(100, "dollars"))
      .toBeNull()
  })

  it("rejects missing financial values", () => {
    expect(convertToINR(null, "lakhs"))
      .toBeNull()
  })

  it("rejects missing units", () => {
    expect(convertToINR(100, undefined))
      .toBeNull()
  })

  it("rejects non-numeric values", () => {
    expect(convertToINR("invalid", "rupees"))
      .toBeNull()
  })

  it("preserves suspicious values as reported", () => {
    expect(convertToINR(8.91, "lakhs"))
      .toBe(891000)
  })

})