import { useState, useMemo, useImperativeHandle } from "react"

import {
  TriangleAlert,
  CircleCheck,
  Info,
  ChevronDown,
  FileText,
  ShieldCheck,
} from "lucide-react"

import "../styles/dataQuality.css"

const statusConfig = {
  "Needs review": {
    className: "review",
    icon: TriangleAlert,
    priority: 1,
  },

  Information: {
    className: "information",
    icon: Info,
    priority: 2,
  },

  Resolved: {
    className: "resolved",
    icon: CircleCheck,
    priority: 3,
  },
}

function getHandlingExplanation(issue) {
  switch (issue.type) {
    case "Duplicate filing":
      return (
        "The identical duplicate was excluded from " +
        "the analysis to prevent double counting. " +
        "The original filing remains available " +
        "in the source data."
      )

    case "Revised accounts":
      return (
        "The revised accounts were selected for " +
        "financial calculations. The earlier filing " +
        "remains visible in the company journey " +
        "and is marked as superseded."
      )

    case "Missing financial accounts":
      return (
        "No financial figures were estimated. " +
        "The missing year is displayed as a gap, " +
        "and revenue growth is unavailable across " +
        "non-consecutive financial years."
      )

    case "Unusual financial pattern":
      return (
        "The reported figures were preserved. " +
        "Affected revenue growth comparisons are " +
        "marked for review. No automatic correction " +
        "or unit conversion was applied to resolve " +
        "the suspected anomaly."
      )

    case "Loan filing date inconsistency":
      return (
        "Both filings and their original dates were " +
        "retained. Matching lender and amount details " +
        "suggest a possible relationship, but the " +
        "absence of a unique loan identifier prevents " +
        "a definitive conclusion."
      )

    case "Incomplete annual returns":
      return (
        "Shareholder counts are displayed only for " +
        "financial years with available reported data. " +
        "Missing years are not filled using previous " +
        "shareholder counts."
      )

    case "Conflicting accounts":
    case "Conflicting financial accounts":
      return (
        "The conflicting accounts were excluded from " +
        "financial calculations where a reliable " +
        "selection could not be made. The source " +
        "filings require verification."
      )

    default:
      return null
  }
}

function getFilingIds(issue) {
  const ids = [
    ...(Array.isArray(issue.ids) ? issue.ids : []),
    issue.id,
    issue.selectedId,
  ]

  return [
    ...new Set(
      ids.filter((id) => typeof id === "string" || typeof id === "number"),
    ),
  ]
}

function DataQuality({ data, ref }) {
  const [activeFilter, setActiveFilter] = useState("All")
  const [target, setTarget] = useState(null)
  const [limit, setLimit] = useState(30)
  function show(status, selection = null) {
    setActiveFilter(status)
    setTarget(selection)
    setLimit(30)
  }
  useImperativeHandle(ref, () => ({ show }))

  const issues = data.issues

  const sortedIssues = useMemo(
    () =>
      issues
        .map((issue, index) => ({
          ...issue,
          originalIndex: index,
        }))
        .sort((a, b) => {
          const first = statusConfig[a.status]?.priority ?? 4

          const second = statusConfig[b.status]?.priority ?? 4

          return first - second
        }),
    [issues],
  )

  const statuses = ["Needs review", "Information", "Resolved"]

  const filters = [
    {
      label: "All",
      count: issues.length,
    },

    ...statuses.map((status) => ({
      label: status,

      count: issues.filter((issue) => issue.status === status).length,
    })),
  ]

  const filtered =
    activeFilter === "All"
      ? sortedIssues
      : sortedIssues.filter((issue) => issue.status === activeFilter)

  // Keep the selected category intact and bring the linked finding to the top.
  const match =
    target &&
    filtered.find((issue) =>
      target.type
        ? issue.type === target.type
        : getFilingIds(issue).includes(target.id),
    )
  const ordered = match
    ? [match, ...filtered.filter((item) => item !== match)]
    : filtered
  const visibleIssues = ordered.slice(0, limit)
  return (
    <section id="data-quality" className="content-section quality-section">
      <div className="quality-heading">
        <h2>Data quality</h2>

        <p>
          Checks performed on the supplied filings and how inconsistencies were
          handled.
        </p>
      </div>

      {issues.length === 0 ? (
        <div className="quality-empty">
          <ShieldCheck size={25} aria-hidden="true" />

          <div>
            <h3>No issues detected</h3>

            <p>
              The available checks found no inconsistencies in the supplied
              filings.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div
            className="quality-filters"
            role="group"
            aria-label="Filter data quality issues"
          >
            {filters.map((filter) => (
              <button
                key={filter.label}
                type="button"
                className={
                  activeFilter === filter.label
                    ? "quality-filter active"
                    : "quality-filter"
                }
                aria-pressed={activeFilter === filter.label}
                onClick={() => show(filter.label)}
              >
                {filter.label}

                <span>{filter.count}</span>
              </button>
            ))}
          </div>

          <p className="quality-result-count" aria-live="polite">
            Showing {visibleIssues.length} of {issues.length}{" "}
            {issues.length === 1 ? "issue" : "issues"}
          </p>

          {visibleIssues.length === 0 ? (
            <p className="quality-no-results">No issues in this category.</p>
          ) : (
            <div className="quality-list">
              {visibleIssues.map((issue) => {
                const config = statusConfig[issue.status] ?? {
                  className: "information",
                  icon: Info,
                }

                const StatusIcon = config.icon

                const filingIds = getFilingIds(issue)

                const handling = getHandlingExplanation(issue)

                return (
                  <article
                    className="quality-item"
                    key={`${issue.type}-${issue.originalIndex}`}
                  >
                    <div className={`quality-icon ${config.className}`}>
                      <StatusIcon size={20} aria-hidden="true" />
                    </div>

                    <div className="quality-content">
                      <div className="quality-item-heading">
                        <h3>{issue.type ?? "Other issue"}</h3>

                        <span className={`quality-badge ${config.className}`}>
                          {issue.status ?? "Unclassified"}
                        </span>
                      </div>

                      <p className="quality-message">{issue.message}</p>

                      {filingIds.length > 0 && (
                        <div className="quality-references">
                          <FileText size={15} aria-hidden="true" />

                          <span>
                            {filingIds.length === 1 ? "Filing" : "Filings"}
                          </span>

                          {filingIds.map((id) => (
                            <span className="quality-filing-id" key={id}>
                              {id}
                            </span>
                          ))}
                        </div>
                      )}

                      {handling && (
                        <details className="quality-details">
                          <summary>
                            How this was handled
                            <ChevronDown size={16} aria-hidden="true" />
                          </summary>

                          <p>{handling}</p>
                        </details>
                      )}
                    </div>
                  </article>
                )
              })}

              {limit < ordered.length && (
                <button
                  type="button"
                  className="quality-filter"
                  onClick={() => setLimit((n) => n + 30)}
                >
                  Show more issues
                </button>
              )}
            </div>
          )}

          <div className="quality-footnote">
            <Info size={17} aria-hidden="true" />

            <p>
              These checks identify potential inconsistencies in the supplied
              data. Items marked for review require verification against the
              original documents.
            </p>
          </div>
        </>
      )}
    </section>
  )
}

export default DataQuality