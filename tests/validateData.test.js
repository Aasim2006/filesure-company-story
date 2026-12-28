import { describe, it, expect } from "vitest"
import { validateData } from "../src/utils/validateData"

describe("Company data validation", () => {

  it("accepts valid company data", () => {
    const data = {
      company: "Sample Company",
      filings: [{ id: "A101" }]
    }

    expect(validateData(data)).toEqual(data)
  })

  it("rejects null input", () => {
    expect(() => validateData(null))
      .toThrow("Invalid company data.")
  })

  it("rejects missing filings", () => {
    expect(() => validateData({ company: "ABC" }))
      .toThrow("Filings data is missing or invalid.")
  })

  it("rejects filings that are not an array", () => {
    expect(() => validateData({ filings: "invalid" }))
      .toThrow("Filings data is missing or invalid.")
  })

  it("handles an empty filings array", () => {
    const result = validateData({ filings: [] })

    expect(result.filings).toHaveLength(0)
  })

  it("handles a missing company name", () => {
    const result = validateData({ filings: [] })

    expect(result.company).toBe("Unknown Company")
  })

  it("handles a blank company name", () => {
    const result = validateData({
      company: "   ",
      filings: []
    })

    expect(result.company).toBe("Unknown Company")
  })

})