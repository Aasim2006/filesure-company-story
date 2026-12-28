import { describe, it, expect } from "vitest"
import { selectAccounts } from "../src/utils/selectAccounts"

const original = {
  id: "A1",
  form: "Accounts",
  financial_year: "2022-23",
  filed: "2023-10-10",
  revenue: 100,
}

const revised = {
  ...original,
  id: "A2",
  filed: "2023-12-10",
  revenue: 120,
  note: "Revised",
}

describe("Revised accounts handling", () => {

  it("accepts a single account filing", () => {
    const result = selectAccounts([original])

    expect(result.accounts).toHaveLength(1)
    expect(result.accounts[0].id).toBe("A1")
  })

  it("selects revised accounts", () => {
    const result = selectAccounts([original, revised])

    expect(result.accounts).toHaveLength(1)
    expect(result.accounts[0].revenue).toBe(120)
    expect(result.issues[0].status).toBe("Resolved")
  })

  it("works regardless of input order", () => {
    const result = selectAccounts([revised, original])

    expect(result.accounts[0].id).toBe("A2")
  })

  it("selects the latest of multiple revisions", () => {
    const latest = {
      ...revised,
      id: "A3",
      filed: "2024-01-15",
      revenue: 150,
    }

    const result = selectAccounts([
      original, latest, revised
    ])

    expect(result.accounts[0].revenue).toBe(150)
  })

  it("flags multiple unlabelled accounts", () => {
    const another = {
      ...original,
      id: "A3",
      filed: "2023-11-10",
    }

    const result = selectAccounts([original, another])

    expect(result.accounts).toHaveLength(0)
    expect(result.issues[0].status).toBe("Needs review")
  })

  it("ignores non-account filings", () => {
    const result = selectAccounts([
      { id: "B1", form: "Annual return" }
    ])

    expect(result.accounts).toHaveLength(0)
  })

  it("flags missing financial years", () => {
    const result = selectAccounts([
      { ...original, financial_year: null }
    ])

    expect(result.issues[0].type)
      .toBe("Missing financial year")
  })

  it("flags invalid revision dates", () => {
    const result = selectAccounts([
      original,
      { ...revised, filed: "invalid" }
    ])

    expect(result.accounts).toHaveLength(0)
    expect(result.issues[0].status).toBe("Needs review")
  })

  it("excludes conflicting filing IDs", () => {
    const result = selectAccounts([original], ["A1"])

    expect(result.accounts).toHaveLength(0)
    expect(result.issues[0].status).toBe("Needs review")
  })

  it("flags revisions with identical dates", () => {
    const result = selectAccounts([
      original,
      { ...revised, filed: original.filed }
    ])

    expect(result.accounts).toHaveLength(0)
    expect(result.issues[0].status).toBe("Needs review")
  })

  it("preserves original records", () => {
    const data = [original, revised]

    selectAccounts(data)

    expect(data).toHaveLength(2)
    expect(data[0].revenue).toBe(100)
  })

})