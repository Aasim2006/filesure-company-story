import { useMemo, useState } from "react"

import { ChevronDown, TriangleAlert, ArrowUpDown } from "lucide-react"

import { generateTimeline } from "../utils/generateTimeline"

import "../styles/journey.css"

function CompanyJourney({ data, showQuality }) {
  const journey = useMemo(() => generateTimeline(data), [data])
  const [limits, setLimits] = useState({})
  const loanIds = useMemo(
    () =>
      new Set(
        (data.issues ?? [])
          .filter((issue) => issue.type === "Loan filing date inconsistency")
          .flatMap((issue) => issue.ids ?? []),
      ),
    [data],
  )

  const [expandedYears, setExpandedYears] = useState([])
  const [newestFirst, setNewestFirst] = useState(false)

  const datedYears = journey.filter((item) => item.year !== "Undated")

  const undatedYears = journey.filter((item) => item.year === "Undated")

  const displayedYears = [
    ...(newestFirst ? [...datedYears].reverse() : datedYears),
    ...undatedYears,
  ]

  const expandedSet = new Set(expandedYears)
  const allExpanded =
    journey.length > 0 &&
    journey.every((item) => expandedSet.has(item.year))

  function toggleYear(year) {
    setExpandedYears((previous) =>
      previous.includes(year)
        ? previous.filter((item) => item !== year)
        : [...previous, year],
    )
  }

  function toggleAll() {
    if (allExpanded) {
      setExpandedYears([])
    } else {
      setExpandedYears(journey.map((item) => item.year))
    }
  }

  return (
    <section id="journey" className="content-section journey-section">
      <div className="journey-header">
        <div>
          <h2>Company journey</h2>

          <p>
            Key developments, organised by filing year. Expand a year to explore
            the original filings.
          </p>
        </div>

        {journey.length > 0 && (
          <div className="journey-controls">
            <button
              type="button"
              onClick={() => setNewestFirst((previous) => !previous)}
              aria-label={
                newestFirst
                  ? "Show oldest filings first"
                  : "Show newest filings first"
              }
            >
              <ArrowUpDown size={16} aria-hidden="true" />

              {newestFirst ? "Newest first" : "Oldest first"}
            </button>

            <button type="button" onClick={toggleAll}>
              {allExpanded ? "Collapse all" : "Expand all"}
            </button>
          </div>
        )}
      </div>

      {journey.length === 0 ? (
        <p>No company events are available.</p>
      ) : (
        <div className="journey-timeline">
          {displayedYears.map(({ year, events, summary }) => {
            const expanded = expandedSet.has(year)

            const limit = limits[year] ?? 40
            const loanWarning = events.some((event) => loanIds.has(event.id))
            const needsReview = events.some((event) => event.needsReview)

            return (
              <article className="journey-year" key={year}>
                <div className="year-marker" aria-hidden="true">
                  <span></span>
                </div>

                <button
                  type="button"
                  className="year-button"
                  onClick={() => toggleYear(year)}
                  aria-expanded={expanded}
                  aria-controls={`events-${year}`}
                >
                  <span className="year-number">{year}</span>

                  <span className="year-summary">
                    <span className="year-title">{summary}</span>

                    <span className="event-count">
                      {events.length}

                      {events.length === 1 ? " filing" : " filings"}

                      {needsReview && (
                        <span className="year-warning">
                          <TriangleAlert size={14} aria-hidden="true" />

                          {loanWarning
                            ? "Loan filing dates need review"
                            : "Needs review"}
                        </span>
                      )}
                    </span>
                  </span>

                  <ChevronDown
                    size={21}
                    aria-hidden="true"
                    className={
                      expanded ? "year-chevron rotated" : "year-chevron"
                    }
                  />
                </button>

                <div
                  id={`events-${year}`}
                  className="year-events"
                  hidden={!expanded}
                >
                  {expanded &&
                    events.slice(0, limit).map((event, index) => (
                      <div
                        className="journey-event"
                        key={`${event.id}-${index}`}
                      >
                        <div className="event-meta">
                          <span>{event.date}</span>

                          <span className="event-category">
                            {event.category}
                          </span>
                        </div>

                        <h3>{event.title}</h3>

                        <p>{event.description}</p>

                        <div className="event-footer">
                          <span>Filing ID: {event.id ?? "Unavailable"}</span>

                          {event.superseded && (
                            <span className="superseded-label">
                              Superseded by revised accounts
                            </span>
                          )}

                          {event.needsReview && (
                            <a
                              href="#data-quality"
                              onClick={() =>
                                showQuality?.("Needs review", { id: event.id })
                              }
                              className="event-warning"
                            >
                              <TriangleAlert size={14} aria-hidden="true" />
                              Review filing
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  {expanded && limit < events.length && (
                    <div className="journey-controls">
                      <button
                        type="button"
                        onClick={() =>
                          setLimits((prev) => ({ ...prev, [year]: limit + 40 }))
                        }
                      >
                        Show more filings ({events.length - limit} remaining)
                      </button>
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default CompanyJourney