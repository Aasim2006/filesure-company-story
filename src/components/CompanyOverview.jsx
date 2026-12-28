import { TriangleAlert, ArrowRight } from "lucide-react"

import { generateSummary } from "../utils/generateSummary"

import { formatCurrency, formatPercentage } from "../utils/formatters"

function CompanyOverview({ data, showQuality }) {
  const overview = generateSummary(data)

  const metrics = [
    {
      label: "Revenue",
      value: formatCurrency(overview.revenue),
    },
    {
      label: "Profit",
      value: formatCurrency(overview.profit),
      negative: overview.profit < 0,
    },
    {
      label: "Profit margin",
      value: formatPercentage(overview.profitMargin),
      negative: overview.profitMargin < 0,
    },
  ]

  return (
    <section id="overview" className="overview">
      <div className="eyebrow">
        Company brief
        {overview.latestFinancialYear && (
          <span>&nbsp; / &nbsp; FY {overview.latestFinancialYear}</span>
        )}
      </div>

      <h1 className="company-name">{data.company}</h1>

      <p className="company-summary">{overview.summary}</p>

      <div className="metrics">
        {metrics.map((metric) => (
          <div className="metric" key={metric.label}>
            <span className="metric-label">{metric.label}</span>

            <strong
              className={`metric-value ${metric.negative ? "negative" : ""}`}
            >
              {metric.value}
            </strong>
          </div>
        ))}
      </div>

      {overview.reviewCount > 0 && (
        <a
          href="#data-quality"
          onClick={() => showQuality?.("Needs review")}
          className="warning-banner"
        >
          <TriangleAlert size={25} className="warning-icon" />

          <div className="warning-content">
            <strong>
              {overview.reviewCount}
              {overview.reviewCount === 1
                ? " item to review"
                : " items to review"}
            </strong>

            <span>Some reported information requires verification.</span>
          </div>

          <span className="review-link">
            Review
            <ArrowRight size={18} />
          </span>
        </a>
      )}
    </section>
  )
}

export default CompanyOverview