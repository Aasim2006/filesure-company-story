import { formatCurrency } from "./formatters"

export function generateSummary(data) {
  const { timeline, financials, issues } = data

  const incorporation = timeline.find(
    record => record.form === "Incorporation"
  )

  const allotments = timeline.filter(
    record =>
      record.form === "Share allotment" &&
      Number.isFinite(record.raised_inr) &&
      record.raised_inr > 0 &&
      !data.conflictingIds?.includes(record.id)
  )

  const latest = financials.at(-1)
  const first = financials[0]

  const sentences = []

  // Company incorporation
  if (incorporation?.normalizedDate) {
    const year = incorporation.normalizedDate.slice(0, 4)

    let sentence = `Incorporated in ${year}`

    if (Number.isFinite(incorporation.capital_inr)) {
      sentence +=
        ` with ${formatCurrency(incorporation.capital_inr)}` +
        " in initial capital"
    }

    sentences.push(`${sentence}.`)
  }

  // Profitability history
  if (
    Number.isFinite(first?.profitINR) &&
    first.profitINR < 0
  ) {
    const firstProfit = financials.find(
      record =>
        Number.isFinite(record.profitINR) &&
        record.profitINR > 0
    )

    if (firstProfit) {
      sentences.push(
        `After reporting a loss in FY ${first.financial_year}, ` +
        `the company reported a profit in ` +
        `FY ${firstProfit.financial_year}.`
      )
    }
  }

  // Capital raised
  if (allotments.length > 0) {
    const totalRaised = allotments.reduce(
      (total, record) => total + record.raised_inr,
      0
    )

    let sentence =
      `It raised ${formatCurrency(totalRaised)} ` +
      "through share allotments"

    if (
      allotments.length === 1 &&
      allotments[0].normalizedDate
    ) {
      sentence +=
        ` in ${allotments[0].normalizedDate.slice(0, 4)}`
    }

    sentences.push(`${sentence}.`)
  }

  // Latest financial performance
  if (latest && Number.isFinite(latest.revenueINR)) {
    let sentence =
      `In FY ${latest.financial_year}, reported revenue ` +
      `was ${formatCurrency(latest.revenueINR)}`

    if (Number.isFinite(latest.profitINR)) {
      if (latest.profitINR < 0) {
        sentence +=
          ` with a loss of ` +
          `${formatCurrency(Math.abs(latest.profitINR))}`
      } else if (latest.profitINR === 0) {
        sentence += " with no profit or loss"
      } else {
        sentence +=
          ` and profit was ` +
          `${formatCurrency(latest.profitINR)}`
      }
    }

    sentences.push(`${sentence}.`)
  }

  const reviewCount = issues.filter(
    issue => issue.status === "Needs review"
  ).length

  return {
    summary: sentences.length
      ? sentences.join(" ")
      : "Insufficient information to generate a company summary.",

    latestFinancialYear: latest?.financial_year ?? null,

    revenue: latest?.revenueINR ?? null,

    profit: latest?.profitINR ?? null,

    profitMargin: latest?.profitMargin ?? null,

    incorporationDate:
      incorporation?.normalizedDate ?? null,

    reviewCount,
  }
}