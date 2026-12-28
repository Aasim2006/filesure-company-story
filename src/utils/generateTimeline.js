import {
  formatCurrency,
  formatDate,
} from "./formatters"

import { convertToINR } from "./normalizeData"

function describeEvent(record) {
  const year = record.financial_year

  switch (record.form) {
    case "Incorporation":
      return {
        title: "Company incorporated",
        description:
          `Started with ${formatCurrency(record.capital_inr)} ` +
          "in initial capital." +
          (Array.isArray(record.directors) &&
          record.directors.length > 0
            ? ` Founding directors: ${record.directors.join(", ")}.`
            : ""),
        category: "Company",
      }

    case "Accounts": {
      const revenue = convertToINR(
        record.revenue,
        record.unit
      )

      const profit = convertToINR(
        record.profit,
        record.unit
      )

      const revised =
        typeof record.note === "string" &&
        record.note.trim().toLowerCase() === "revised"

      const profitText = !Number.isFinite(profit)
        ? "Profit unavailable"
        : profit < 0
          ? `Loss of ${formatCurrency(Math.abs(profit))}`
          : `Profit of ${formatCurrency(profit)}`

      const revenueText = Number.isFinite(revenue)
        ? `Revenue of ${formatCurrency(revenue)}`
        : "Revenue unavailable"

      return {
        title: revised
          ? "Revised financial results"
          : "Financial results reported",

        description:
          `FY ${year ?? "unavailable"} · ` +
          `${revenueText}. ${profitText}.`,

        category: "Financial",
      }
    }

    case "Annual return":
      return {
        title: "Annual return filed",
        description:
          `FY ${year ?? "unavailable"} · ` +
          (Number.isInteger(record.shareholders)
            ? `${record.shareholders} ${
                record.shareholders === 1
                  ? "shareholder"
                  : "shareholders"
              } reported.`
            : "Shareholder count unavailable."),
        category: "Ownership",
      }

    case "Share allotment":
      return {
        title: "Capital raised",
        description:
          `${formatCurrency(record.raised_inr)} raised through ` +
          (Number.isFinite(record.shares)
            ? `the issue of ${record.shares.toLocaleString(
                "en-IN"
              )} shares.`
            : "a share allotment."),
        category: "Funding",
      }

    case "Loan registered":
      return {
        title: "Loan registered",
        description:
          `${formatCurrency(record.amount_inr)} loan registered ` +
          `with ${record.lender ?? "an unspecified lender"}.`,
        category: "Borrowing",
      }

    case "Loan repaid":
      return {
        title: "Loan repayment reported",
        description:
          `A repayment of ${formatCurrency(record.amount_inr)} ` +
          `to ${record.lender ?? "an unspecified lender"} was recorded.`,
        category: "Borrowing",
      }

    case "Director joined":
      return {
        title: "Director appointed",
        description:
          `${record.name ?? "An unnamed director"} joined the board.`,
        category: "Leadership",
      }

    case "Director left":
      return {
        title: "Director departure",
        description:
          `${record.name ?? "An unnamed director"} left the board.`,
        category: "Leadership",
      }

    default:
      return {
        title:
          typeof record.form === "string" &&
          record.form.trim()
            ? record.form
            : "Other filing",
        description: "A company filing was recorded.",
        category: "Other",
      }
  }
}

// Generate a meaningful financial summary
// using the selected processed accounts.

function getFinancialSummary(account, previous, revised) {
  const {
    revenueINR,
    profitINR,
    financial_year,
  } = account

  const revenue = formatCurrency(revenueINR)

  const profit = Number.isFinite(profitINR)
    ? profitINR < 0
      ? `a loss of ${formatCurrency(Math.abs(profitINR))}`
      : profitINR === 0
        ? "zero profit"
        : `a profit of ${formatCurrency(profitINR)}`
    : null

  // Revised financial accounts

  if (revised) {
    return financial_year
      ? `Revised accounts filed for FY ${financial_year}`
      : "Revised financial accounts filed"
  }

  // Significant revenue decline.
  // Only compare consecutive financial years.

  if (
    Number.isFinite(previous?.revenueINR) &&
    previous.revenueINR > 0 &&
    Number.isFinite(revenueINR) &&
    revenueINR >= 0
  ) {
    const decline =
      ((previous.revenueINR - revenueINR) /
        previous.revenueINR) * 100

    if (decline >= 90) {
      return (
        `Reported revenue fell ${decline.toFixed(2)}% ` +
        `to ${revenue}`
      )
    }
  }

  // Transition from loss to profit

  if (
    Number.isFinite(previous?.profitINR) &&
    previous.profitINR < 0 &&
    Number.isFinite(profitINR) &&
    profitINR > 0
  ) {
    return (
      `Moved from a loss to a profit of ` +
      `${formatCurrency(profitINR)}`
    )
  }

  // Transition from profit to loss

  if (
    Number.isFinite(previous?.profitINR) &&
    previous.profitINR > 0 &&
    Number.isFinite(profitINR) &&
    profitINR < 0
  ) {
    return (
      `Reported a loss of ` +
      `${formatCurrency(Math.abs(profitINR))}` +
      (Number.isFinite(revenueINR)
        ? ` on revenue of ${revenue}`
        : "")
    )
  }

  // Standard financial results

  if (Number.isFinite(revenueINR)) {
    return profit
      ? `Reported revenue of ${revenue} and ${profit}`
      : `Reported revenue of ${revenue}`
  }

  if (profit) {
    return `Reported ${profit}`
  }

  return "Financial results reported"
}

// Select the most meaningful development
// for the collapsed yearly timeline.

function generateYearSummary(records, financials) {
  const incorporation = records.find(
    record => record.form === "Incorporation"
  )

  const allotments = records.filter(
    record => record.form === "Share allotment"
  )

  const joined = records.filter(
    record => record.form === "Director joined"
  )

  const left = records.filter(
    record => record.form === "Director left"
  )

  const loan = records.find(
    record => record.form === "Loan registered"
  )

  const repayment = records.find(
    record => record.form === "Loan repaid"
  )

  const annualReturn = records.find(
    record => record.form === "Annual return"
  )

  // Match only accounts selected by processData.

  const selectedAccounts = financials
    .filter(account =>
      records.some(record =>
        record.form === "Accounts" &&
        record.id === account.id &&
        record.financial_year === account.financial_year
      )
    )
    .sort((a, b) => b.startYear - a.startYear)

  const account = selectedAccounts[0]

  // 1. Incorporation

  if (incorporation) {
    return Number.isFinite(incorporation.capital_inr)
      ? `Incorporated with ${formatCurrency(
          incorporation.capital_inr
        )} in initial capital`
      : "Company incorporated"
  }

  // 2. Capital raised

  if (allotments.length > 0) {
    const validAmounts = allotments.every(
      record => Number.isFinite(record.raised_inr)
    )

    if (!validAmounts) {
      return "New shares allotted"
    }

    const totalRaised = allotments.reduce(
      (sum, record) => sum + record.raised_inr,
      0
    )

    return (
      `Raised ${formatCurrency(totalRaised)} ` +
      "through share allotments"
    )
  }

  // 3. Leadership changes

  if (joined.length > 0 || left.length > 0) {
    if (loan) {
      return "Board changes and a new loan registration"
    }

    if (joined.length === 1 && left.length === 1) {
      return (
        `${left[0].name ?? "A director"} left the board ` +
        `and ${joined[0].name ?? "a new director"} joined`
      )
    }

    if (joined.length > 0 && left.length > 0) {
      return "Changes to the board of directors"
    }

    if (joined.length === 1) {
      return `${joined[0].name ?? "A director"} joined the board`
    }

    if (left.length === 1) {
      return `${left[0].name ?? "A director"} left the board`
    }

    return "Changes to the board of directors"
  }

  // 4. Financial accounts

  if (account) {
    const previous = financials.find(
      item => item.startYear === account.startYear - 1
    )

    const revised =
      typeof account.note === "string" &&
      account.note.trim().toLowerCase() === "revised"

    return getFinancialSummary(
      account,
      previous,
      revised
    )
  }

  // 5. Loan registration

  if (loan) {
    return Number.isFinite(loan.amount_inr)
      ? `Registered a ${formatCurrency(loan.amount_inr)} loan`
      : "Loan registered"
  }

  // 6. Loan repayment

  if (repayment) {
    return Number.isFinite(repayment.amount_inr)
      ? `Reported a loan repayment of ${formatCurrency(
          repayment.amount_inr
        )}`
      : "Loan repayment reported"
  }

  // 7. Shareholder information

  if (annualReturn) {
    return Number.isInteger(annualReturn.shareholders)
      ? `Annual return reported ${annualReturn.shareholders} ${
          annualReturn.shareholders === 1
            ? "shareholder"
            : "shareholders"
        }`
      : "Annual return filed"
  }

  // 8. Unselected or conflicting accounts

  if (records.some(record => record.form === "Accounts")) {
    return "Financial accounts filed"
  }

  // 9. Unknown filing types

  return [
    ...new Set(
      records.map(record => describeEvent(record).title)
    ),
  ].join(" · ")
}

// Generate the complete company timeline.

export function generateTimeline(data = {}) {
  const groupedYears = new Map()

  const issues = data.issues ?? []
  const financials = data.financials ?? []
  const timeline = data.timeline ?? []

  // Identify filings requiring review.

  const reviewIds = new Set(
    issues
      .filter(issue => issue.status === "Needs review")
      .flatMap(issue => [
        ...(issue.ids ?? []),
        issue.id,
      ])
      .filter(Boolean)
  )

  // Identify original accounts replaced by revisions.

  const supersededIds = new Set(
    issues
      .filter(issue => issue.type === "Revised accounts")
      .flatMap(issue =>
        (issue.ids ?? []).filter(
          id => id !== issue.selectedId
        )
      )
  )

  // Group records by filing year.

  for (const record of timeline) {
    const year =
      record.normalizedDate?.slice(0, 4) || "Undated"

    if (!groupedYears.has(year)) {
      groupedYears.set(year, {
        records: [],
        events: [],
      })
    }

    const group = groupedYears.get(year)

    group.records.push(record)

    const event = describeEvent(record)

    group.events.push({
      ...event,
      id: record.id,
      date: formatDate(record.normalizedDate),
      needsReview: reviewIds.has(record.id),
      superseded: supersededIds.has(record.id),
    })
  }

  // Return yearly summaries and detailed filing events.

  return Array.from(
    groupedYears,
    ([year, group]) => ({
      year,

      summary: generateYearSummary(
        group.records,
        financials
      ),

      events: group.events,
    })
  )
}