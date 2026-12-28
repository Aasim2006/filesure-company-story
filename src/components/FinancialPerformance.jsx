import { useState } from "react"

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Rectangle,
} from "recharts"

import {
  ChartColumn,
  Table2,
  TriangleAlert,
} from "lucide-react"

import {
  formatCurrency,
  formatPercentage,
} from "../utils/formatters"

import "../styles/financials.css"

function buildChartData(data) {
  const financials = data.financials

  if (!financials.length) return []

  const records = new Map(
    financials.map(record => [
      record.startYear,
      record,
    ])
  )

  const suspiciousYears = new Set(
    data.issues
      .filter(issue =>
        [
          "Unusual financial pattern",
          "Unusual revenue decline",
        ].includes(issue.type)
      )
      .map(issue => issue.year)
  )

  const firstYear = financials[0].startYear
  const lastYear = financials.at(-1).startYear

  const result = []

  for (let year = firstYear; year <= lastYear; year++) {
    const record = records.get(year)

    const label =
      `${year}-${String(year + 1).slice(-2)}`

    if (!record) {
      result.push({
        year: label,
        revenue: null,
        profit: null,
        unavailable: true,
        missing: data.missingYears.includes(label),
      })

      continue
    }

    result.push({
      ...record,
      year: label,

      revenue: Number.isFinite(record.revenueINR)
        ? record.revenueINR / 100000
        : null,

      profit: Number.isFinite(record.profitINR)
        ? record.profitINR / 100000
        : null,

      suspicious: suspiciousYears.has(label),
    })
  }

  return result
}

function FinancialTooltip({
  active,
  label,
  rows,
}) {
  if (!active) return null

  const record = rows.find(row => row.year === label)

  if (!record) return null

  return (
    <div className="financial-tooltip">

      <strong>FY {record.year}</strong>

      {record.unavailable ? (
        <p>
          {record.missing
            ? "Accounts unavailable"
            : "Accounts excluded from analysis"}
        </p>
      ) : (
        <>
          <p>
            Revenue: {formatCurrency(record.revenueINR)}
          </p>

          <p>
            Profit: {formatCurrency(record.profitINR)}
          </p>

          <p>
            Margin: {formatPercentage(record.profitMargin)}
          </p>

          {record.suspicious && (
            <p className="tooltip-warning">
              Reported figures require verification
            </p>
          )}

          <small>
            Filing {record.id ?? "Unavailable"}
          </small>
        </>
      )}

    </div>
  )
}

function FinancialBar(props) {
  const { payload, value } = props

  if (!Number.isFinite(value)) return null

  let colour = "#08776d"

  if (payload?.suspicious) {
    colour = "#d99016"
  }

  if (value < 0) {
    colour = "#c44035"
  }

  return (
    <Rectangle
      {...props}
      fill={colour}
      radius={
        value < 0
          ? [0, 0, 4, 4]
          : [4, 4, 0, 0]
      }
    />
  )
}

function FinancialPerformance({ data }) {
  const [metric, setMetric] = useState("revenue")
  const [view, setView] = useState("chart")

  const rows = buildChartData(data)

  const hasWarnings = rows.some(
    record => record.suspicious
  )

  const hasGaps = rows.some(
    record => record.unavailable
  )

  if (!rows.length) {
    return (
      <section
        id="financials"
        className="content-section"
      >
        <h2>Financial performance</h2>
        <p>Financial accounts are unavailable.</p>
      </section>
    )
  }

  return (
    <section
      id="financials"
      className="content-section financial-section"
    >

      <div className="financial-header">

        <h2>Financial performance</h2>

        <div className="view-switch">

          <button
            className={view === "chart" ? "selected" : ""}
            onClick={() => setView("chart")}
            aria-pressed={view === "chart"}
          >
            <ChartColumn size={17} />
            Chart
          </button>

          <button
            className={view === "table" ? "selected" : ""}
            onClick={() => setView("table")}
            aria-pressed={view === "table"}
          >
            <Table2 size={17} />
            Table
          </button>

        </div>

      </div>

      {view === "chart" ? (
        <>
          <div className="chart-controls">

            <div className="metric-switch">

              <button
                className={
                  metric === "revenue" ? "selected" : ""
                }
                onClick={() => setMetric("revenue")}
                aria-pressed={metric === "revenue"}
              >
                Revenue
              </button>

              <button
                className={
                  metric === "profit" ? "selected" : ""
                }
                onClick={() => setMetric("profit")}
                aria-pressed={metric === "profit"}
              >
                Profit
              </button>

            </div>

            <span className="chart-unit">
              Amount in ₹ lakhs
            </span>

          </div>

          <div className="financial-chart">

            <ResponsiveContainer width="100%" height="100%">

              <BarChart
                data={rows}
                margin={{
                  top: 18,
                  right: 12,
                  bottom: 8,
                  left: 0,
                }}
                accessibilityLayer
              >

                <CartesianGrid
                  vertical={false}
                  stroke="#e7ebef"
                />

                <XAxis
                  dataKey="year"
                  tickLine={false}
                  axisLine={false}
                  tick={{
                    fontSize: 11,
                    fill: "#667085",
                  }}
                  tickMargin={12}
                  minTickGap={12}
                  interval="preserveStartEnd"
                />

                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={55}
                  tick={{
                    fontSize: 11,
                    fill: "#667085",
                  }}
                  tickFormatter={value =>
                    value.toLocaleString("en-IN")
                  }
                />

                <ReferenceLine
                  y={0}
                  stroke="#aeb9c5"
                />

                <Tooltip
                  filterNull={false}
                  cursor={{ fill: "#f1f6f5" }}
                  content={
                    <FinancialTooltip rows={rows} />
                  }
                />

                <Bar
                  dataKey={metric}
                  fill="#08776d"
                  shape={<FinancialBar />}
                  maxBarSize={64}
                  isAnimationActive={false}
                />

              </BarChart>

            </ResponsiveContainer>

          </div>

          <div className="chart-legend">

            <span>
              <i className="legend-dot teal" />
              {metric === "revenue" ? "Revenue" : "Profit"}
            </span>

            {metric === "profit" &&
              rows.some(row => row.profit < 0) && (
                <span>
                  <i className="legend-dot red" />
                  Loss
                </span>
              )}

            {hasWarnings && (
              <span>
                <i className="legend-dot amber" />
                Needs review
              </span>
            )}

          </div>

          {hasGaps && (
            <p className="chart-note">
              Unavailable accounts for FY{" "}
              {rows
                .filter(row => row.unavailable)
                .map(row => row.year)
                .join(", ")}
              . Gaps are shown without estimated values.
            </p>
          )}

          {rows
            .filter(row => row.suspicious)
            .map(row => (
              <a
                key={row.year}
                href="#data-quality"
                className="chart-warning"
              >
                <TriangleAlert size={17} />

                <span>
                  FY {row.year} · Reported{" "}
                  {metric === "revenue"
                    ? `revenue of ${formatCurrency(row.revenueINR)}`
                    : `profit of ${formatCurrency(row.profitINR)}`}
                  {" "}requires verification.
                </span>
              </a>
            ))}

        </>
      ) : (
        <FinancialTable rows={rows} />
      )}

    </section>
  )
}

function FinancialTable({ rows }) {
  return (
    <>
      <div className="desktop-financial-table">

        <table>
          <thead>
            <tr>
              <th>Financial year</th>
              <th>Revenue</th>
              <th>Profit</th>
              <th>Revenue growth</th>
              <th>Profit margin</th>
              <th>Filing ID</th>
            </tr>
          </thead>

          <tbody>
            {rows.map(row => (
              <tr
                key={row.year}
                className={
                  row.suspicious ? "flagged-row" : ""
                }
              >
                <td>{row.year}</td>

                {row.unavailable ? (
                  <td colSpan={5} className="missing-cell">
                    {row.missing
                      ? "Accounts unavailable"
                      : "Excluded pending review"}
                  </td>
                ) : (
                  <>
                    <td>
                      {formatCurrency(row.revenueINR)}
                    </td>

                    <td
                      className={
                        row.profitINR < 0 ? "negative" : ""
                      }
                    >
                      {formatCurrency(row.profitINR)}
                    </td>

                    <td>
                      {row.growthFlagged
                        ? "Needs review"
                        : formatPercentage(row.revenueGrowth)}
                    </td>

                    <td>
                      {formatPercentage(row.profitMargin)}
                    </td>

                    <td>
                      {row.id ?? "Unavailable"}
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>

      </div>

      <div className="mobile-financial-list">

        {rows.map(row => (
          <article
            key={row.year}
            className={`mobile-financial-record ${
              row.suspicious ? "flagged-row" : ""
            }`}
          >

            <div className="record-heading">
              <strong>FY {row.year}</strong>
              <small>{row.id}</small>
            </div>

            {row.unavailable ? (
              <p className="chart-note">
                {row.missing
                  ? "Accounts unavailable"
                  : "Excluded pending review"}
              </p>
            ) : (
              <dl className="record-values">

                <div>
                  <dt>Revenue</dt>
                  <dd>{formatCurrency(row.revenueINR)}</dd>
                </div>

                <div>
                  <dt>Profit</dt>
                  <dd
                    className={
                      row.profitINR < 0 ? "negative" : ""
                    }
                  >
                    {formatCurrency(row.profitINR)}
                  </dd>
                </div>

                <div>
                  <dt>Revenue growth</dt>
                  <dd>
                    {row.growthFlagged
                      ? "Needs review"
                      : formatPercentage(row.revenueGrowth)}
                  </dd>
                </div>

                <div>
                  <dt>Profit margin</dt>
                  <dd>
                    {formatPercentage(row.profitMargin)}
                  </dd>
                </div>

              </dl>
            )}

          </article>
        ))}

      </div>
    </>
  )
}

export default FinancialPerformance