import { formatDate } from "./formatters"

function normalizeName(name) {
  return typeof name === "string" ? name.trim().replace(/\s+/g, " ") : ""
}

function getYearStart(year) {
  if (typeof year !== "string") return null

  const match = year.match(/^(\d{4})-(\d{2})$/)

  if (!match) return null

  const start = Number(match[1])
  const end = Number(match[2])

  if ((start + 1) % 100 !== end) return null

  return start
}

function generateDirectors(timeline) {
  const directors = new Map()

  const records = timeline
    .filter((record) =>
      ["Incorporation", "Director joined", "Director left"].includes(
        record.form,
      ),
    )
    .filter((record) => record.normalizedDate)
    .sort((a, b) => a.normalizedDate.localeCompare(b.normalizedDate))

  for (const record of records) {
    const date = record.normalizedDate

    if (record.form === "Incorporation") {
      if (!Array.isArray(record.directors)) continue

      for (const directorName of record.directors) {
        const name = normalizeName(directorName)

        if (!name) continue

        const key = name.toLowerCase()

        if (directors.has(key)) continue

        directors.set(key, {
          name,
          founding: true,
          joinedDate: date,
          leftDate: null,
          status: "On record",
          filingIds: record.id ? [record.id] : [],
          history: [
            {
              action: "Founding director",
              date,
              id: record.id,
            },
          ],
        })
      }

      continue
    }

    const name = normalizeName(record.name)

    if (!name) continue

    const key = name.toLowerCase()

    if (!directors.has(key)) {
      directors.set(key, {
        name,
        founding: false,
        joinedDate: null,
        leftDate: null,
        status: "Unknown",
        filingIds: [],
        history: [],
      })
    }

    const director = directors.get(key)

    if (record.id) {
      director.filingIds.push(record.id)
    }

    if (record.form === "Director joined") {
      director.joinedDate = date
      director.leftDate = null
      director.status = "On record"

      director.history.push({
        action: "Appointed",
        date,
        id: record.id,
      })
    }

    if (record.form === "Director left") {
      director.leftDate = date
      director.status = "Former"

      director.history.push({
        action: "Left the board",
        date,
        id: record.id,
      })
    }
  }

  return Array.from(directors.values())
    .map((director) => ({
      ...director,

      joinedLabel: director.joinedDate
        ? formatDate(director.joinedDate)
        : "Unavailable",

      leftLabel: director.leftDate ? formatDate(director.leftDate) : null,

      filingIds: [...new Set(director.filingIds)],
    }))
    .sort((a, b) => {
      if (a.status !== b.status) {
        return a.status === "On record" ? -1 : 1
      }

      if (a.founding !== b.founding) {
        return a.founding ? -1 : 1
      }

      return (a.joinedDate ?? "").localeCompare(b.joinedDate ?? "")
    })
}

function generateShareholders(timeline) {
  const groupedReturns = new Map()

  for (const record of timeline) {
    if (record.form !== "Annual return") continue

    const year = record.financial_year
    const startYear = getYearStart(year)

    if (startYear === null) continue

    if (!groupedReturns.has(year)) {
      groupedReturns.set(year, [])
    }

    groupedReturns.get(year).push(record)
  }

  return Array.from(groupedReturns, ([year, records]) => {
    const counts = [
      ...new Set(
        records
          .map((record) => record.shareholders)
          .filter((count) => Number.isInteger(count) && count >= 0),
      ),
    ]

    const conflicting = counts.length > 1

    return {
      year,
      startYear: getYearStart(year),

      count: counts.length === 1 ? counts[0] : null,

      conflicting,

      filingIds: [
        ...new Set(records.map((record) => record.id).filter(Boolean)),
      ],
    }
  }).sort((a, b) => a.startYear - b.startYear)
}

function calculateReturnCoverage(timeline, shareholders) {
  const years = timeline
    .filter((record) => ["Accounts", "Annual return"].includes(record.form))
    .map((record) => getYearStart(record.financial_year))
    .filter((year) => year !== null)

  if (years.length === 0) {
    return {
      available: 0,
      total: 0,
      missingYears: [],
    }
  }

  const firstYear = years.reduce((a, b) => Math.min(a, b))
  const lastYear = years.reduce((a, b) => Math.max(a, b))

  const availableYears = new Set(shareholders.map((item) => item.startYear))

  const missingYears = []

  for (let year = firstYear; year <= lastYear; year++) {
    if (!availableYears.has(year)) {
      missingYears.push(`${year}-${String(year + 1).slice(-2)}`)
    }
  }

  return {
    available: availableYears.size,
    total: lastYear - firstYear + 1,
    missingYears,
  }
}

export function generateOwnership(data = {}) {
  const timeline = Array.isArray(data.timeline) ? data.timeline : []

  const directors = generateDirectors(timeline)

  const shareholders = generateShareholders(timeline)

  const coverage = calculateReturnCoverage(timeline, shareholders)

  const directorsOnRecord = directors.filter(
    (director) => director.status === "On record",
  )

  const formerDirectors = directors.filter(
    (director) => director.status === "Former",
  )

  const latestShareholders =
    [...shareholders].reverse().find((item) => Number.isInteger(item.count)) ??
    null

  const undatedLeadership = timeline.filter(
    (record) =>
      ["Incorporation", "Director joined", "Director left"].includes(
        record.form,
      ) && !record.normalizedDate,
  )

  return {
    directors,
    directorsOnRecord,
    formerDirectors,
    shareholders,
    latestShareholders,
    coverage,

    hasIncompleteReturns: coverage.missingYears.length > 0,

    hasConflictingReturns: shareholders.some((item) => item.conflicting),

    undatedLeadershipCount: undatedLeadership.length,
  }
}