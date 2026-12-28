import { describe, it, expect } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { processData } from "../src/utils/processData"
import { detectLoanIssues } from "../src/utils/detectIssues"
import CompanyJourney from "../src/components/CompanyJourney"
import DataQuality from "../src/components/DataQuality"
import FilingExplorer from "../src/components/FilingExplorer"
import CompanyOverview from "../src/components/CompanyOverview"
import LeadershipOwnership from "../src/components/LeadershipOwnership"
import sample from "../public/filings.json"

describe("Filing reliability", () => {
  it("keeps invalid source fields out of React while retaining the raw record", () => {
    const row = {
      id: { bad: true },
      form: "Director joined",
      name: "K",
      filed: "2020-02-03",
    }
    const raw = { filings: [row, null, ...sample.filings] }
    const before = structuredClone(raw)
    const data = processData(raw)
    expect(raw).toEqual(before)
    expect(data.originalFilings).toEqual(before.filings)
    expect(data.issues.some((issue) => issue.type === "Missing ID")).toBe(true)
    const html = renderToStaticMarkup(
      <>
        <CompanyOverview data={data} />
        <CompanyJourney data={data} />
        <LeadershipOwnership data={data} />
        <DataQuality data={data} />
        <FilingExplorer records={data.originalFilings} />
      </>,
    )
    expect(html).toContain("bad")
    expect(html).toContain("₹11.25 Cr")
    expect(html).toContain("Missing ID")
  })
  it("keeps valid directors when other fields are malformed", () => {
    const data = processData({
      filings: [
        {
          form: "Incorporation",
          id: "A",
          filed: "2020-01-01",
          directors: [null, {}, "Jo"],
          capital_inr: [],
          name: {},
          shares: -1,
        },
      ],
    })
    expect(data.timeline[0].directors).toEqual(["Jo"])
    expect(data.timeline[0].capital_inr).toBeUndefined()
    expect(data.issues[0].type).toBe("Invalid filing fields")
  })
  it("keeps the sample warnings tied to the right issue", () => {
    const data = processData(sample)
    expect(data.issues).toHaveLength(6)
    const html = renderToStaticMarkup(<CompanyJourney data={data} />)
    expect(html.match(/Loan filing dates need review/g)).toHaveLength(2)
    expect(html).toContain("Raised ₹45.00 L")
  })
  it("keeps collapsed event rows out of the markup and limits issue rows", () => {
    const data = processData({
      filings: Array.from({ length: 2000 }, (_, i) => ({
        id: "R" + i,
        form: "Other",
      })),
    })
    const html = renderToStaticMarkup(<CompanyJourney data={data} />)
    expect(html).not.toContain('class="journey-event"')
    expect(html).toContain("2000 filings")
    expect(
      renderToStaticMarkup(<DataQuality data={data} />).match(
        /class="quality-item"/g,
      ),
    ).toHaveLength(30)
  })
  it("uses the earliest matching loan even with unordered input", () => {
    const loan = { form: "Loan registered", amount_inr: 100, lender: "Bank" }
    const rows = [
      { ...loan, id: "B", normalizedDate: "2024-01-01" },
      { ...loan, id: "A", normalizedDate: "2022-01-01" },
      { ...loan, form: "Loan repaid", id: "C", normalizedDate: "2021-01-01" },
    ]
    expect(detectLoanIssues(rows)[0].ids).toEqual(["C", "A"])
    rows[2].normalizedDate = "2023-01-01"
    expect(detectLoanIssues(rows)).toEqual([])
  })
})