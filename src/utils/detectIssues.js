const DECLINE_THRESHOLD = 90
const RECOVERY_MULTIPLIER = 10

export function detectFinancialIssues(financials) {
  const issues = []
  const flaggedGrowthYears = new Set()

  financials.forEach((current, index) => {
    const previous = financials[index - 1]
    const next = financials[index + 1]

    if (!previous) return

    if (current.startYear - previous.startYear !== 1) {
      return
    }

    const previousRevenue = previous.revenueINR
    const currentRevenue = current.revenueINR

    if (
      !Number.isFinite(previousRevenue) ||
      !Number.isFinite(currentRevenue) ||
      previousRevenue <= 0 ||
      currentRevenue < 0
    ) {
      return
    }

    const decline =
      ((previousRevenue - currentRevenue) /
        previousRevenue) * 100

    if (decline < DECLINE_THRESHOLD) return

    const hasNextYear =
      next &&
      next.startYear === current.startYear + 1 &&
      Number.isFinite(next.revenueINR)

    const hasRecovery =
      hasNextYear &&
      currentRevenue > 0 &&
      next.revenueINR >=
        currentRevenue * RECOVERY_MULTIPLIER

    let type = "Unusual revenue decline"

    let message =
      `Revenue declined by ${decline.toFixed(2)}% ` +
      `in FY ${current.financial_year}. `

    if (hasRecovery) {
      type = "Unusual financial pattern"

      const adjustedRevenue = currentRevenue * 100

      const lowerBound = Math.min(
        previousRevenue,
        next.revenueINR
      )

      const upperBound = Math.max(
        previousRevenue,
        next.revenueINR
      )

      const possibleUnitMismatch =
        adjustedRevenue >= lowerBound &&
        adjustedRevenue <= upperBound

      message +=
        "Revenue recovered sharply the following year. "

      if (possibleUnitMismatch) {
        message +=
          "A possible unit mismatch requires verification. "
      }
    } else if (!hasNextYear) {
      message +=
        "No consecutive following-year data is available " +
        "to confirm the trend. "
    } else {
      message +=
        "This may reflect a genuine business decline. "
    }

    message += "Original figures have been preserved."

    flaggedGrowthYears.add(current.financial_year)

    if (hasNextYear) {
      flaggedGrowthYears.add(next.financial_year)
    }

    issues.push({
      type,
      status: "Needs review",
      id: current.id,
      year: current.financial_year,
      message,
    })
  })

  return {
    issues,
    flaggedGrowthYears: [...flaggedGrowthYears],
  }
}
export function detectLoanIssues(timeline) {
  const issues = []
  const registrations = new Map()

  function getLoanKey(record) {
    if (
      typeof record.lender !== "string" ||
      !record.lender.trim() ||
      !Number.isFinite(record.amount_inr) ||
      record.amount_inr <= 0
    ) {
      return null
    }

    const lender = record.lender
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ")

    return JSON.stringify([lender, record.amount_inr])
  }

  for (const record of timeline) {
    if (record.form !== "Loan registered") continue

    const key = getLoanKey(record)

    if (!key || !record.normalizedDate) continue

    // Only the earliest registration can establish whether repayment came first.
    const earliest = registrations.get(key)
    if (!earliest || record.normalizedDate < earliest.normalizedDate) {
      registrations.set(key, record)
    }
  }

  for (const record of timeline) {
    if (record.form !== "Loan repaid") continue

    const key = getLoanKey(record)

    if (!key || !record.normalizedDate) continue

    const laterRegistration = registrations.get(key)
    if (laterRegistration && laterRegistration.normalizedDate > record.normalizedDate) {
      issues.push({
        type: "Loan filing date inconsistency",
        status: "Needs review",
        ids: [record.id, laterRegistration.id],
        message:
          `A loan repayment to ${record.lender} was filed on ` +
          `${record.normalizedDate}, before a matching ` +
          `registration on ${laterRegistration.normalizedDate}. ` +
          "The records have no unique loan identifier. " +
          "Both dates have been preserved.",
      })
    }
  }

  return issues
}
export function detectMissingAnnualReturns(
  timeline,
  financials
) {
  if (financials.length === 0) return []

  const reportedYears = new Set(
    timeline
      .filter(record => record.form === "Annual return")
      .map(record =>
        typeof record.financial_year === "string"
          ? record.financial_year.trim()
          : null
      )
      .filter(Boolean)
  )

  const firstYear = financials[0].startYear
  const lastYear = financials[financials.length - 1].startYear

  const missingYears = []

  for (let year = firstYear; year <= lastYear; year++) {
    const financialYear =
      `${year}-${String(year + 1).slice(-2)}`

    if (!reportedYears.has(financialYear)) {
      missingYears.push(financialYear)
    }
  }

  if (missingYears.length === 0) return []

  const totalYears = lastYear - firstYear + 1
  const availableYears = totalYears - missingYears.length

  return [
    {
      type: "Incomplete annual returns",
      status: "Information",
      missingYears,
      message:
        `Annual returns are available for ${availableYears} ` +
        `of ${totalYears} financial years. ` +
        `Unavailable years: ${missingYears.join(", ")}. ` +
        "Shareholder changes during these years cannot be confirmed.",
    },
  ]
}