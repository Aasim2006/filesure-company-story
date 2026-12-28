import { validateData } from "./validateData"
import { detectDuplicates } from "./detectDuplicates"
import { normalizeDate, convertToINR } from "./normalizeData"
import { selectAccounts } from "./selectAccounts"
import { analyzeFinancials } from "./financialAnalysis"

import {
  detectFinancialIssues,
  detectLoanIssues,
  detectMissingAnnualReturns,
} from "./detectIssues"

export function processData(rawData) {
  const { company, filings } = validateData(rawData)

  // Step 1: Detect duplicates
  const {
    uniqueFilings,
    issues: duplicateIssues,
    conflictingIds,
  } = detectDuplicates(filings)

  const issues = [...duplicateIssues]

  // Step 2: Normalise filing dates
  // Validate a separate analysis copy. Keep the original rows in source order.
  const timeline = uniqueFilings.map((source) => {
    const record = { ...source }
    const invalid = []
    if (typeof record.id !== "string" || !record.id.trim()) {
      // detectDuplicates has already recorded this issue.
      delete record.id
    }
    for (const field of ["form", "name", "lender", "financial_year", "note"]) {
      if (record[field] != null && typeof record[field] !== "string") {
        invalid.push(field)
        delete record[field]
      }
    }
    if (!record.form?.trim() && !invalid.includes("form")) invalid.push("form")
    if (record.directors != null) {
      const names = Array.isArray(record.directors)
        ? record.directors.filter(
            (name) => typeof name === "string" && name.trim(),
          )
        : []
      if (
        !Array.isArray(record.directors) ||
        names.length !== record.directors.length
      )
        invalid.push("directors")
      record.directors = names
    }
    for (const field of [
      "amount_inr",
      "capital_inr",
      "raised_inr",
      "shares",
      "shareholders",
    ]) {
      const value = record[field]
      if (
        value != null &&
        (!Number.isFinite(value) ||
          value < 0 ||
          (["shares", "shareholders"].includes(field) &&
            !Number.isInteger(value)))
      ) {
        invalid.push(field)
        delete record[field]
      }
    }
    if (invalid.length)
      issues.push({
        type: "Invalid filing fields",
        status: "Needs review",
        id: record.id,
        message: `Missing or invalid fields were treated as unavailable: ${invalid.join(", ")}.`,
      })

    const normalizedDate = normalizeDate(record.filed)

    if (!normalizedDate) {
      issues.push({
        type: "Invalid filing date",
        status: "Needs review",
        id: record.id,
        message: "Filing date is missing or invalid.",
      })
    }

    return {
      ...record,
      normalizedDate,
    }
  })

  // Step 3: Sort chronologically
  timeline.sort((a, b) => {
    if (!a.normalizedDate && !b.normalizedDate) return 0
    if (!a.normalizedDate) return 1
    if (!b.normalizedDate) return -1

    return a.normalizedDate.localeCompare(b.normalizedDate)
  })

  // Step 4: Select revised accounts
  const { accounts, issues: accountIssues } = selectAccounts(
    timeline,
    conflictingIds,
  )

  issues.push(...accountIssues)

  // Step 5: Convert financial units
  const financials = accounts.map((record) => {
    const revenueINR = convertToINR(record.revenue, record.unit)

    const profitINR = convertToINR(record.profit, record.unit)

    if (revenueINR === null || profitINR === null) {
      issues.push({
        type: "Invalid financial data",
        status: "Needs review",
        id: record.id,
        message: "Financial value or unit is missing or invalid.",
      })
    }

    return {
      ...record,
      financial_year: record.financial_year.trim(),
      revenueINR,
      profitINR,
    }
  })

  // Step 6: Calculate growth and profit margins
  const {
    analyzedFinancials,
    missingYears,
    issues: analysisIssues,
  } = analyzeFinancials(financials, accountIssues)

  issues.push(...analysisIssues)

  // Step 7: Detect suspicious financial patterns
  const { issues: financialIssues, flaggedGrowthYears } =
    detectFinancialIssues(analyzedFinancials)

  issues.push(...financialIssues)

  // Step 8: Detect loan inconsistencies
  const loanIssues = detectLoanIssues(timeline)

  issues.push(...loanIssues)

  // Step 9: Check annual return coverage
  const annualReturnIssues = detectMissingAnnualReturns(
    timeline,
    analyzedFinancials,
  )

  issues.push(...annualReturnIssues)

  // Step 10: Mark affected growth percentages
  const flaggedYears = new Set(flaggedGrowthYears)

  const finalFinancials = analyzedFinancials.map((record) => ({
    ...record,
    growthFlagged: flaggedYears.has(record.financial_year),
  }))

  return {
    company,
    originalFilings: filings,
    timeline,
    financials: finalFinancials,
    issues,
    conflictingIds,
    missingYears,
    flaggedGrowthYears,
  }
}