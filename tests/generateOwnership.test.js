import { describe, it, expect } from "vitest"

import { readFileSync } from "node:fs"

import { generateOwnership } from "../src/utils/generateOwnership"

import { processData } from "../src/utils/processData"

const rawData = JSON.parse(
  readFileSync(
    new URL("../public/filings.json", import.meta.url),
    "utf8"
  )
)

const data = processData(rawData)

const ownership = generateOwnership(data)

describe("Leadership and ownership", () => {
  it("identifies all reported directors", () => {
    expect(ownership.directors).toHaveLength(3)
  })

  it("identifies directors remaining on record", () => {
    expect(ownership.directorsOnRecord).toHaveLength(2)
  })

  it("identifies former directors", () => {
    expect(ownership.formerDirectors).toHaveLength(1)
  })

  it("identifies founding directors", () => {
    const founders = ownership.directors.filter(
      director => director.founding
    )

    expect(founders).toHaveLength(2)
  })

  it("retains Meera Joshi as a founding director", () => {
    const director = ownership.directors.find(
      item => item.name === "Meera Joshi"
    )

    expect(director.founding).toBe(true)
    expect(director.status).toBe("On record")
  })

  it("records Arvind Rao's departure", () => {
    const director = ownership.directors.find(
      item => item.name === "Arvind Rao"
    )

    expect(director.status).toBe("Former")
    expect(director.leftDate).toBe("2020-12-02")
  })

  it("records Farah Khan's appointment", () => {
    const director = ownership.directors.find(
      item => item.name === "Farah Khan"
    )

    expect(director.status).toBe("On record")
    expect(director.joinedDate).toBe("2020-12-02")
    expect(director.founding).toBe(false)
  })

  it("preserves director filing references", () => {
    for (const director of ownership.directors) {
      expect(
        director.filingIds.length
      ).toBeGreaterThan(0)
    }
  })

  it("preserves director history", () => {
    const director = ownership.directors.find(
      item => item.name === "Arvind Rao"
    )

    expect(director.history).toHaveLength(2)
  })

  it("identifies available annual returns", () => {
    expect(ownership.shareholders).toHaveLength(3)
  })

  it("identifies the latest shareholder count", () => {
    expect(ownership.latestShareholders.count).toBe(5)
  })

  it("identifies the latest shareholder reporting year", () => {
    expect(
      ownership.latestShareholders.year
    ).toBe("2022-23")
  })

  it("preserves shareholder counts", () => {
    expect(
      ownership.shareholders.map(item => item.count)
    ).toEqual([2, 2, 5])
  })

  it("calculates annual return coverage", () => {
    expect(ownership.coverage.available).toBe(3)
    expect(ownership.coverage.total).toBe(9)
  })

  it("identifies missing annual returns", () => {
    expect(
      ownership.coverage.missingYears
    ).toHaveLength(6)
  })

  it("does not invent shareholder counts", () => {
    const missing = ownership.shareholders.find(
      item => item.year === "2024-25"
    )

    expect(missing).toBeUndefined()
  })

  it("handles an empty timeline", () => {
    const result = generateOwnership({
      timeline: [],
    })

    expect(result.directors).toEqual([])
    expect(result.shareholders).toEqual([])
    expect(result.latestShareholders).toBeNull()
    expect(result.coverage.total).toBe(0)
  })

  it("handles missing timeline data", () => {
    const result = generateOwnership({})

    expect(result.directors).toEqual([])
    expect(result.shareholders).toEqual([])
  })

  it("handles a director rejoining the company", () => {
    const result = generateOwnership({
      timeline: [
        {
          id: "D1",
          form: "Director joined",
          name: "Test Director",
          normalizedDate: "2020-01-01",
        },
        {
          id: "D2",
          form: "Director left",
          name: "Test Director",
          normalizedDate: "2021-01-01",
        },
        {
          id: "D3",
          form: "Director joined",
          name: "Test Director",
          normalizedDate: "2022-01-01",
        },
      ],
    })

    expect(result.directors).toHaveLength(1)

    expect(result.directors[0].status).toBe("On record")

    expect(result.directors[0].leftDate).toBeNull()

    expect(result.directors[0].history).toHaveLength(3)
  })

  it("normalises director name spacing and case", () => {
    const result = generateOwnership({
      timeline: [
        {
          id: "D1",
          form: "Director joined",
          name: "Test Director",
          normalizedDate: "2020-01-01",
        },
        {
          id: "D2",
          form: "Director left",
          name: "  test   director ",
          normalizedDate: "2021-01-01",
        },
      ],
    })

    expect(result.directors).toHaveLength(1)
    expect(result.directors[0].status).toBe("Former")
  })

  it("rejects negative shareholder counts", () => {
    const result = generateOwnership({
      timeline: [
        {
          id: "A1",
          form: "Annual return",
          financial_year: "2023-24",
          shareholders: -5,
        },
      ],
    })

    expect(result.latestShareholders).toBeNull()
    expect(result.shareholders[0].count).toBeNull()
  })

  it("does not choose between conflicting shareholder counts", () => {
    const result = generateOwnership({
      timeline: [
        {
          id: "A1",
          form: "Annual return",
          financial_year: "2023-24",
          shareholders: 5,
        },
        {
          id: "A2",
          form: "Annual return",
          financial_year: "2023-24",
          shareholders: 8,
        },
      ],
    })

    expect(result.hasConflictingReturns).toBe(true)
    expect(result.shareholders[0].count).toBeNull()
    expect(result.latestShareholders).toBeNull()
  })

  it("handles undated leadership records cautiously", () => {
    const result = generateOwnership({
      timeline: [
        {
          id: "D1",
          form: "Director joined",
          name: "Test Director",
          normalizedDate: null,
        },
      ],
    })

    expect(result.undatedLeadershipCount).toBe(1)
    expect(result.directorsOnRecord).toHaveLength(0)
  })

  it("does not modify the original processed data", () => {
    const before = structuredClone(data)

    generateOwnership(data)

    expect(data).toEqual(before)
  })
})