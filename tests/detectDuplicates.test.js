import { describe, it, expect } from "vitest"
import { detectDuplicates } from "../src/utils/detectDuplicates"

describe("Duplicate detection", () => {

  it("keeps unique records", () => {
    const data = [
      { id: "A1" },
      { id: "A2" }
    ]

    const result = detectDuplicates(data)

    expect(result.uniqueFilings).toHaveLength(2)
    expect(result.issues).toHaveLength(0)
  })

  it("removes identical duplicates", () => {
    const data = [
      { id: "A1", revenue: 100 },
      { id: "A1", revenue: 100 }
    ]

    const result = detectDuplicates(data)

    expect(result.uniqueFilings).toHaveLength(1)
    expect(result.issues[0].status).toBe("Resolved")
  })

  it("detects duplicates with different date formats", () => {
    const data = [
      { id: "A1", filed: "15/08/2023" },
      { id: "A1", filed: "2023-08-15" }
    ]

    const result = detectDuplicates(data)

    expect(result.uniqueFilings).toHaveLength(1)
  })

  it("preserves conflicting records", () => {
    const data = [
      { id: "A1", revenue: 100 },
      { id: "A1", revenue: 200 }
    ]

    const result = detectDuplicates(data)

    expect(result.uniqueFilings).toHaveLength(2)
    expect(result.issues[0].status).toBe("Needs review")
    expect(result.conflictingIds).toContain("A1")
  })

  it("preserves different IDs for the same financial year", () => {
    const data = [
      { id: "A1", financial_year: "2022-23" },
      { id: "A2", financial_year: "2022-23" }
    ]

    const result = detectDuplicates(data)

    expect(result.uniqueFilings).toHaveLength(2)
  })

  it("handles missing IDs", () => {
    const result = detectDuplicates([{ revenue: 100 }])

    expect(result.uniqueFilings).toHaveLength(1)
    expect(result.issues[0].type).toBe("Missing ID")
  })

  it("handles an empty array", () => {
    const result = detectDuplicates([])

    expect(result.uniqueFilings).toHaveLength(0)
    expect(result.issues).toHaveLength(0)
  })

  it("handles invalid records", () => {
    const result = detectDuplicates([null, "invalid"])

    expect(result.uniqueFilings).toHaveLength(0)
    expect(result.issues).toHaveLength(2)
  })

  it("does not modify original data", () => {
    const data = [
      { id: "A1", filed: "15/08/2023" }
    ]

    detectDuplicates(data)

    expect(data[0].filed).toBe("15/08/2023")
  })

})