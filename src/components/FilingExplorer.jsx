import { useState, useMemo } from "react"

import {
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  X,
} from "lucide-react"

import "../styles/filingExplorer.css"

const PAGE_SIZE = 5

function displayValue(value) {
  if (value === null || value === undefined || value === "") {
    return "Unavailable"
  }

  if (typeof value === "object") {
    return JSON.stringify(value)
  }

  return String(value)
}

function FilingExplorer({ records = [] }) {
  const [search, setSearch] = useState("")
  const [formFilter, setFormFilter] = useState("")
  const [page, setPage] = useState(1)

  const filings = useMemo(
    () => (Array.isArray(records) ? records : []),
    [records],
  )

  const forms = useMemo(
    () =>
      [
        ...new Set(
          filings
            .map((record) => record?.form)
            .filter(
              (form) => typeof form === "string" && form.trim().length > 0,
            ),
        ),
      ].sort((a, b) => a.localeCompare(b)),
    [filings],
  )

  const query = search.trim().toLowerCase()

  const indexed = useMemo(
    () =>
      filings.map((record, index) => ({
        record,
        originalIndex: index,
        text: JSON.stringify(record)?.toLowerCase() ?? "",
      })),
    [filings],
  )
  const filteredFilings = useMemo(
    () =>
      indexed.filter(({ record, text }) => {
        const matchesSearch = !query || text.includes(query)

        const matchesForm = !formFilter || record?.form === formFilter

        return matchesSearch && matchesForm
      }),
    [indexed, query, formFilter],
  )

  const totalPages = Math.max(1, Math.ceil(filteredFilings.length / PAGE_SIZE))

  const currentPage = Math.min(page, totalPages)

  const startIndex = (currentPage - 1) * PAGE_SIZE

  const visibleFilings = filteredFilings.slice(
    startIndex,
    startIndex + PAGE_SIZE,
  )

  function handleSearch(event) {
    setSearch(event.target.value)
    setPage(1)
  }

  function handleFilter(event) {
    setFormFilter(event.target.value)
    setPage(1)
  }

  function clearFilters() {
    setSearch("")
    setFormFilter("")
    setPage(1)
  }

  return (
    <section id="filings" className="content-section explorer-section">
      <div className="explorer-heading">
        <div>
          <h2>Original filings</h2>

          <p>
            Explore all {filings.length} original filings, including duplicate
            and superseded records.
          </p>
        </div>

        <a
          href={import.meta.env.BASE_URL + "filings.json"}
          download="filings.json"
          className="explorer-download"
        >
          <Download size={17} aria-hidden="true" />
          Download JSON
        </a>
      </div>

      <div className="explorer-controls">
        <div className="explorer-search">
          <Search size={18} aria-hidden="true" />

          <input
            type="search"
            value={search}
            onChange={handleSearch}
            placeholder="Search filing ID, year, name or lender"
            aria-label="Search original filings"
          />

          {search && (
            <button
              type="button"
              className="explorer-clear"
              onClick={() => {
                setSearch("")
                setPage(1)
              }}
              aria-label="Clear search"
            >
              <X size={17} aria-hidden="true" />
            </button>
          )}
        </div>

        <select
          value={formFilter}
          onChange={handleFilter}
          className="explorer-select"
          aria-label="Filter by filing type"
        >
          <option value="">All filing types</option>

          {forms.map((form) => (
            <option key={form} value={form}>
              {form}
            </option>
          ))}
        </select>
      </div>

      <div className="explorer-results">
        <p aria-live="polite">
          {filteredFilings.length > 0
            ? `Showing ${startIndex + 1}–${
                startIndex + visibleFilings.length
              } of ${filteredFilings.length} filings`
            : "No matching filings"}
        </p>

        {(search || formFilter) && (
          <button
            type="button"
            onClick={clearFilters}
            className="explorer-reset"
          >
            Clear filters
          </button>
        )}
      </div>

      {visibleFilings.length === 0 ? (
        <div className="explorer-empty">
          <FileText size={28} aria-hidden="true" />

          <h3>
            {filings.length === 0
              ? "No filings available"
              : "No matching filings"}
          </h3>

          {filings.length > 0 && (
            <p>Try another filing ID, search term or filing type.</p>
          )}
        </div>
      ) : (
        <>
          <div className="explorer-table-heading">
            <span>Filing ID</span>

            <span>Filing type</span>

            <span>Financial year</span>

            <span aria-hidden="true"></span>
          </div>

          <div className="explorer-list">
            {visibleFilings.map(({ record, originalIndex }) => (
              <details className="explorer-record" key={originalIndex}>
                <summary>
                  <span className="explorer-id">
                    {displayValue(record?.id)}
                  </span>

                  <span className="explorer-form">
                    {displayValue(record?.form)}
                  </span>

                  <span className="explorer-year">
                    {record?.financial_year
                      ? `FY ${displayValue(record.financial_year)}`
                      : "—"}
                  </span>

                  <ChevronDown
                    size={19}
                    className="explorer-chevron"
                    aria-hidden="true"
                  />
                </summary>

                <div className="explorer-details">
                  <div className="explorer-details-heading">
                    <FileText size={17} aria-hidden="true" />

                    <span>Original record #{originalIndex + 1}</span>
                  </div>

                  <pre
                    className="explorer-json"
                    tabIndex={0}
                    aria-label={`Original JSON record ${originalIndex + 1}`}
                  >
                    <code>{JSON.stringify(record, null, 2)}</code>
                  </pre>

                  <p className="explorer-note">
                    Values and units are shown as supplied, before financial
                    processing.
                  </p>
                </div>
              </details>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="explorer-pagination">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setPage(currentPage - 1)}
              >
                <ChevronLeft size={17} aria-hidden="true" />
                Previous
              </button>

              <span aria-live="polite">
                Page {currentPage} of {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setPage(currentPage + 1)}
              >
                Next
                <ChevronRight size={17} aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}

export default FilingExplorer