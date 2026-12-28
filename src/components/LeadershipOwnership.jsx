import { useMemo, useState } from "react"
import { Users, UserRound, Info, TriangleAlert } from "lucide-react"

import { generateOwnership } from "../utils/generateOwnership"

import "../styles/ownership.css"

function LeadershipOwnership({ data, showQuality }) {
  const [limit, setLimit] = useState(40)
  const {
    directors,
    shareholders,
    latestShareholders,
    coverage,
    hasIncompleteReturns,
    hasConflictingReturns,
    undatedLeadershipCount,
  } = useMemo(() => generateOwnership(data), [data])

  return (
    <section id="ownership" className="content-section ownership-section">
      <div className="ownership-heading">
        <h2>Leadership &amp; ownership</h2>

        <p>Board changes and shareholder information from available filings.</p>
      </div>

      <div className="ownership-grid">
        <div className="ownership-column">
          <div className="ownership-column-heading">
            <UserRound size={21} aria-hidden="true" />

            <h3>Board of directors</h3>
          </div>

          {directors.length === 0 ? (
            <p className="ownership-empty">
              No dated director information is available.
            </p>
          ) : (
            <div className="director-list">
              {directors.slice(0, limit).map((director) => (
                <article className="director-row" key={director.name}>
                  <div className="director-top">
                    <h4>{director.name}</h4>

                    <span
                      className={
                        director.status === "Former"
                          ? "director-status former"
                          : "director-status on-record"
                      }
                    >
                      {director.status}
                    </span>
                  </div>

                  <p className="director-description">
                    {director.founding ? "Founding director" : "Director"}

                    {director.joinedDate && (
                      <>
                        {" · "}

                        {director.founding && director.history.length === 1
                          ? "Since "
                          : "Joined "}

                        {director.joinedLabel}
                      </>
                    )}
                  </p>

                  {director.leftLabel && (
                    <p className="director-description">
                      Left the board on {director.leftLabel}
                    </p>
                  )}

                  {director.filingIds.length > 0 && (
                    <small className="ownership-source">
                      {director.filingIds.length === 1 ? "Filing " : "Filings "}

                      {director.filingIds.join(", ")}
                    </small>
                  )}
                </article>
              ))}
              {directors.length > limit && (
                <button
                  className="quality-filter"
                  type="button"
                  onClick={() => setLimit((n) => n + 40)}
                >
                  Show more directors
                </button>
              )}
            </div>
          )}

          <p className="ownership-disclaimer">
            On record means no later departure was found in the available dated
            filings.
          </p>

          {undatedLeadershipCount > 0 && (
            <div className="ownership-warning">
              <TriangleAlert size={17} aria-hidden="true" />

              <p>
                {undatedLeadershipCount} undated leadership
                {undatedLeadershipCount === 1
                  ? " filing was"
                  : " filings were"}{" "}
                excluded from the board status calculation.
              </p>
            </div>
          )}
        </div>

        <div className="ownership-column">
          <div className="ownership-column-heading">
            <Users size={21} aria-hidden="true" />

            <h3>Reported shareholders</h3>
          </div>

          {latestShareholders ? (
            <div className="shareholder-highlight">
              <span className="shareholder-number">
                {latestShareholders.count.toLocaleString("en-IN")}
              </span>

              <div>
                <p>
                  {latestShareholders.count === 1
                    ? "Shareholder"
                    : "Shareholders"}
                </p>

                <small>
                  Latest available count · FY {latestShareholders.year}
                </small>
              </div>
            </div>
          ) : (
            <p className="ownership-empty">
              No reliable shareholder count is available.
            </p>
          )}

          {shareholders.length > 0 && (
            <table className="shareholder-table">
              <thead>
                <tr>
                  <th scope="col">Financial year</th>

                  <th scope="col">Shareholders</th>
                </tr>
              </thead>

              <tbody>
                {shareholders.map((item) => (
                  <tr key={item.year}>
                    <td>
                      <span>{item.year}</span>

                      {item.filingIds.length > 0 && (
                        <small className="ownership-source">
                          {item.filingIds.join(", ")}
                        </small>
                      )}
                    </td>

                    <td>
                      {item.conflicting
                        ? "Needs review"
                        : Number.isInteger(item.count)
                          ? item.count.toLocaleString("en-IN")
                          : "Unavailable"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {hasIncompleteReturns && (
            <div className="ownership-information">
              <Info size={19} aria-hidden="true" />

              <div>
                <h4>Limited ownership information</h4>

                <p>
                  Annual returns are available for{" "}
                  <strong>
                    {coverage.available} of {coverage.total}
                  </strong>{" "}
                  financial years. Shareholder changes during missing years
                  cannot be confirmed.
                </p>

                <a
                  href="#data-quality"
                  onClick={() =>
                    showQuality?.("Information", {
                      type: "Incomplete annual returns",
                    })
                  }
                >
                  View data quality →
                </a>
              </div>
            </div>
          )}

          {hasConflictingReturns && (
            <div className="ownership-warning">
              <TriangleAlert size={17} aria-hidden="true" />

              <p>
                Conflicting shareholder counts were found. No count has been
                selected for those years.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default LeadershipOwnership