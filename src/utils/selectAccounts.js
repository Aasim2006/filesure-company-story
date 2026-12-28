import { normalizeDate } from "./normalizeData"

export function selectAccounts(filings, conflictingIds = []) {
  const grouped = new Map()
  const accounts = []
  const issues = []
  const conflicts = new Set(conflictingIds)

  for (const record of filings) {
    if (record.form !== "Accounts") continue

    const year = record.financial_year

    if (typeof year !== "string" || !year.trim()) {
      issues.push({
        type: "Missing financial year",
        status: "Needs review",
        id: record.id,
        message: "Account filing excluded because its financial year is missing.",
      })
      continue
    }

    const key = year.trim()

    if (!grouped.has(key)) {
      grouped.set(key, [])
    }

    grouped.get(key).push(record)
  }

  for (const [year, records] of grouped) {
    const ids = records.map(record => record.id)

    if (records.some(record => conflicts.has(record.id))) {
      issues.push({
        type: "Conflicting accounts",
        status: "Needs review",
        year,
        ids,
        message: "Conflicting filing IDs prevent reliable selection.",
      })
      continue
    }

    if (records.length === 1) {
      accounts.push(records[0])
      continue
    }

    const dated = records.map(record => ({
      record,
      date: normalizeDate(record.filed),
    }))

    if (dated.some(item => !item.date)) {
      issues.push({
        type: "Invalid revision date",
        status: "Needs review",
        year,
        ids,
        message: "Unable to determine the latest account filing.",
      })
      continue
    }

    dated.sort((a, b) => b.date.localeCompare(a.date))

    const latest = dated[0]

    const isRevised =
      typeof latest.record.note === "string" &&
      latest.record.note.trim().toLowerCase() === "revised"

    const sameDate = latest.date === dated[1].date

    if (!isRevised || sameDate) {
      issues.push({
        type: "Ambiguous accounts",
        status: "Needs review",
        year,
        ids,
        message: "Multiple accounts found without a clear latest revision.",
      })
      continue
    }

    accounts.push(latest.record)

    issues.push({
      type: "Revised accounts",
      status: "Resolved",
      year,
      ids,
      selectedId: latest.record.id,
      message: `Used revised filing ${latest.record.id} for FY ${year}.`,
    })
  }

  return { accounts, issues }
}