import { describe, it, expect } from "vitest"

import { readFileSync } from "node:fs"

import { generateTimeline } from "../src/utils/generateTimeline"

import { processData } from "../src/utils/processData"

const rawData = JSON.parse(
  readFileSync(
    new URL("../public/filings.json", import.meta.url),
    "utf8"
  )
)

const data = processData(rawData)

const journey = generateTimeline(data)

const events = journey.flatMap(item => item.events)

describe("Company journey", () => {
  it("preserves all deduplicated timeline records", () => {
    expect(events).toHaveLength(data.timeline.length)
  })

  it("contains 18 events for the supplied dataset", () => {
    expect(events).toHaveLength(18)
  })

  it("groups filings by calendar year", () => {
    const year = journey.find(
      item => item.year === "2022"
    )

    expect(year.events).toHaveLength(2)
  })

  it("maintains chronological year ordering", () => {
    const years = journey
      .filter(item => item.year !== "Undated")
      .map(item => Number(item.year))

    expect(years).toEqual(
      [...years].sort((a, b) => a - b)
    )
  })

  it("generates a summary for every year", () => {
    for (const item of journey) {
      expect(
        item.summary.trim().length
      ).toBeGreaterThan(0)
    }
  })

  it("describes incorporation capital", () => {
    const year = journey.find(
      item => item.year === "2016"
    )

    expect(year.summary).toContain("₹1.00 L")
  })

  it("describes capital raised", () => {
    const year = journey.find(
      item => item.year === "2019"
    )

    expect(year.summary).toContain("₹45.00 L")
  })

  it("describes leadership changes", () => {
    const year = journey.find(
      item => item.year === "2020"
    )

    expect(year.summary).toContain("Board changes")
  })

  it("identifies revised accounts", () => {
    const year = journey.find(
      item => item.year === "2022"
    )

    expect(year.summary).toContain("Revised accounts")
  })

  it("marks original accounts as superseded", () => {
    const event = events.find(
      item => item.id === "S1166"
    )

    expect(event.superseded).toBe(true)
  })

  it("keeps selected revised accounts active", () => {
    const event = events.find(
      item => item.id === "S1171"
    )

    expect(event.superseded).toBe(false)
  })

  it("excludes the identical duplicate", () => {
    const matches = events.filter(
      item => item.id === "S1081"
    )

    expect(matches).toHaveLength(1)
  })

  it("flags suspicious financial results", () => {
    const event = events.find(
      item => item.id === "S1239"
    )

    expect(event.needsReview).toBe(true)
  })

  it("preserves suspicious revenue in the summary", () => {
    const year = journey.find(
      item => item.year === "2024"
    )

    expect(year.summary).toContain("₹8.91 L")

    expect(year.summary).toContain("98.60%")
  })

  it("flags both loan records for review", () => {
    const repayment = events.find(
      item => item.id === "S1190"
    )

    const registration = events.find(
      item => item.id === "S1102"
    )

    expect(repayment.needsReview).toBe(true)

    expect(registration.needsReview).toBe(true)
  })

  it("describes the latest financial results", () => {
    const year = journey.find(
      item => item.year === "2025"
    )

    expect(year.summary).toContain("₹11.25 Cr")

    expect(year.summary).toContain("₹1.02 Cr")
  })

  it("handles an empty timeline", () => {
    const result = generateTimeline({
      timeline: [],
      issues: [],
      financials: [],
    })

    expect(result).toEqual([])
  })

  it("groups missing dates as Undated", () => {
    const result = generateTimeline({
      timeline: [
        {
          id: "X1",
          form: "Other",
          normalizedDate: null,
        },
      ],
      financials: [],
      issues: [],
    })

    expect(result[0].year).toBe("Undated")
  })

  it("avoids using conflicting accounts in summaries", () => {
    const result = generateTimeline({
      timeline: [
        {
          id: "X2",
          form: "Accounts",
          financial_year: "2022-23",
          normalizedDate: "2023-10-01",
          revenue: 500000,
          profit: 100000,
          unit: "INR",
        },
      ],

      financials: [],

      issues: [
        {
          type: "Conflicting accounts",
          status: "Needs review",
          ids: ["X2"],
        },
      ],
    })

    expect(result[0].summary).toBe(
      "Financial accounts filed"
    )

    expect(
      result[0].events[0].needsReview
    ).toBe(true)
  })

  it("avoids calculating decline across missing years", () => {
    const account = {
      id: "X3",
      form: "Accounts",
      financial_year: "2022-23",
      normalizedDate: "2023-10-01",
      startYear: 2022,
      unit: "INR",
      revenue: 100000,
      profit: 10000,
      revenueINR: 100000,
      profitINR: 10000,
    }

    const result = generateTimeline({
      timeline: [account],

      financials: [
        {
          startYear: 2020,
          revenueINR: 10000000,
          profitINR: 500000,
        },
        account,
      ],

      issues: [],
    })

    expect(result[0].summary).not.toContain("fell")
  })

  it("does not modify processed input", () => {
    const before = structuredClone(data)

    generateTimeline(data)

    expect(data).toEqual(before)
  })
})