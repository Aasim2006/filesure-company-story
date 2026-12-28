export function formatCurrency(value) {
  if (!Number.isFinite(value)) return "Unavailable"

  const absolute = Math.abs(value)
  const sign = value < 0 ? "-" : ""

  if (absolute >= 10000000) {
    return `${sign}₹${(absolute / 10000000).toFixed(2)} Cr`
  }

  if (absolute >= 100000) {
    return `${sign}₹${(absolute / 100000).toFixed(2)} L`
  }

  return `${sign}₹${absolute.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`
}

export function formatPercentage(value) {
  if (!Number.isFinite(value)) return "Unavailable"

  return `${value.toFixed(2)}%`
}

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})
export function formatDate(value) {
  if (!value) return "Date unavailable"

  const date = new Date(`${value}T00:00:00Z`)

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable"
  }

  return dateFormatter.format(date)
}