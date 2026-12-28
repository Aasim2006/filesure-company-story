export function normalizeDate(date) {
  if (typeof date !== "string") {
    return null
  }

  const value = date.trim()

  let year, month, day

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    ;[year, month, day] = value.split("-")
  } else if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
    ;[day, month, year] = value.split("/")
  } else {
    return null
  }

  const formatted = `${year}-${month}-${day}`

  const parsedDate = new Date(`${formatted}T00:00:00Z`)

  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== formatted
  ) {
    return null
  }

  return formatted
}
const UNIT_MULTIPLIERS = new Map([
  ["rupee", 1],
  ["rupees", 1],
  ["inr", 1],
  ["lakh", 100000],
  ["lakhs", 100000],
  ["crore", 10000000],
  ["crores", 10000000],
])

export function convertToINR(value, unit) {
  if (!Number.isFinite(value)) {
    return null
  }

  if (typeof unit !== "string") {
    return null
  }

  const normalizedUnit = unit.trim().toLowerCase()
  const multiplier = UNIT_MULTIPLIERS.get(normalizedUnit)

  if (!multiplier) {
    return null
  }

  const amount = value * multiplier

  if (!Number.isFinite(amount)) {
    return null
  }

  return Number(amount.toFixed(2))
}