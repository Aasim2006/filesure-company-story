
function getStartYear(financialYear) {
  if (typeof financialYear !== "string") return null

  const match = financialYear.match(/^(\d{4})-(\d{2})$/)

  if (!match) return null

  const start = Number(match[1])
  const end = Number(match[2])

  if ((start + 1) % 100 !== end) return null

  return start
}

export function calculateGrowth(current, previous) {
  if (
    !Number.isFinite(current) ||
    !Number.isFinite(previous) ||
    previous <= 0
  ) {
    return null
  }

  const growth = ((current - previous) / previous) * 100

  return Number.isFinite(growth)
    ? Number(growth.toFixed(2))
    : null
}

export function calculateProfitMargin(profit, revenue) {
  if (
    !Number.isFinite(profit) ||
    !Number.isFinite(revenue) ||
    revenue <= 0
  ) {
    return null
  }

  const margin = (profit / revenue) * 100

  return Number.isFinite(margin)
    ? Number(margin.toFixed(2))
    : null
}

export function analyzeFinancials(
  financials,
  accountIssues = []
) {
  const excludedYears = new Set(
    accountIssues
      .filter(issue => issue.status === "Needs review")
      .map(issue => issue.year)
      .filter(Boolean)
  )

  const issues = []
  const missingYears = []
  const validRecords = []

  for (const record of financials) {
    const startYear = getStartYear(record.financial_year)

    if (startYear === null) {
      issues.push({
        type: "Invalid financial year",
        status: "Needs review",
        id: record.id,
        message: "Invalid financial year format. Excluded from analysis.",
      })

      continue
    }

    validRecords.push({
      ...record,
      startYear,
    })
  }

  validRecords.sort((a, b) => a.startYear - b.startYear)

  const analyzedFinancials = validRecords.map((record, index) => {
    const previous = validRecords[index - 1]

    let revenueGrowth = null

    if (previous) {
      const yearDifference =
        record.startYear - previous.startYear

      if (yearDifference === 1) {
        revenueGrowth = calculateGrowth(
          record.revenueINR,
          previous.revenueINR
        )
      }

      if (yearDifference > 1) {
        for (
          let year = previous.startYear + 1;
          year < record.startYear;
          year++
        ) {
          const missingYear =
            `${year}-${String(year + 1).slice(-2)}`

          if (excludedYears.has(missingYear)) {
            continue
          }

          missingYears.push(missingYear)

          issues.push({
            type: "Missing financial accounts",
            status: "Information",
            year: missingYear,
            message:
              `Financial accounts are unavailable for FY ${missingYear}. ` +
              "No figures have been estimated.",
          })
        }
      }
    }

    return {
      ...record,
      revenueGrowth,
      profitMargin: calculateProfitMargin(
        record.profitINR,
        record.revenueINR
      ),
    }
  })

  return {
    analyzedFinancials,
    missingYears,
    issues,
  }
}
