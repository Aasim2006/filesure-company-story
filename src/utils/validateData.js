export function validateData(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Invalid company data.")
  }

  if (!Array.isArray(data.filings)) {
    throw new Error("Filings data is missing or invalid.")
  }

  const company =
    typeof data.company === "string" && data.company.trim()
      ? data.company.trim()
      : "Unknown Company"

  return {
    company,
    filings: data.filings,
  }
}