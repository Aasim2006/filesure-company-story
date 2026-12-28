import { normalizeDate } from "./normalizeData"

function createSignature(record) {
  const normalized = {
    ...record,
    filed: normalizeDate(record.filed) ?? record.filed,
  }

  const sortedEntries = Object.entries(normalized)
    .sort(([a], [b]) => a.localeCompare(b))

  return JSON.stringify(sortedEntries)
}

export function detectDuplicates(filings) {
  const seen = new Map()
  const uniqueFilings = []
  const issues = []
  const conflictingIds = new Set()

  filings.forEach((record, index) => {
    if (
      !record ||
      typeof record !== "object" ||
      Array.isArray(record)
    ) {
      issues.push({
        type: "Invalid record",
        status: "Needs review",
        index,
        message: "Invalid filing excluded from analysis.",
      })
      return
    }

    if (typeof record.id !== "string" || !record.id.trim()) {
      uniqueFilings.push(record)

      issues.push({
        type: "Missing ID",
        status: "Needs review",
        index,
        message: "Filing has no valid identification number.",
      })

      return
    }

    const signature = createSignature(record)

    if (!seen.has(record.id)) {
      seen.set(record.id, new Set([signature]))
      uniqueFilings.push(record)
      return
    }

    const signatures = seen.get(record.id)

    if (signatures.has(signature)) {
      issues.push({
        type: "Duplicate filing",
        status: "Resolved",
        id: record.id,
        index,
        message: "Identical filing excluded from analysis.",
      })
    } else {
      signatures.add(signature)
      uniqueFilings.push(record)
      conflictingIds.add(record.id)

      issues.push({
        type: "Conflicting filing",
        status: "Needs review",
        id: record.id,
        index,
        message: "Same filing ID contains different information.",
      })
    }
  })

  return {
    uniqueFilings,
    issues,
    conflictingIds: [...conflictingIds],
  }
}