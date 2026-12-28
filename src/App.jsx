import { Component, useRef, useEffect, useState, lazy, Suspense } from "react"

import Navbar from "./components/Navbar"
import CompanyOverview from "./components/CompanyOverview"
import CompanyJourney from "./components/CompanyJourney"
import LeadershipOwnership from "./components/LeadershipOwnership"
import DataQuality from "./components/DataQuality"
import FilingExplorer from "./components/FilingExplorer"

import { processData } from "./utils/processData"

const FinancialPerformance = lazy(
  () => import("./components/FinancialPerformance"),
)

class FinancialBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <section id="financials" className="content-section">
        <h2>Financial performance</h2>
        <p role="alert">
          Financial charts could not load. You can still inspect the{" "}
          <a href="#filings">original filings</a>.
        </p>
        <button type="button" onClick={() => window.location.reload()}>
          Reload page
        </button>
      </section>
    )
  }
}

function App() {
  const [data, setData] = useState(null)

  const quality = useRef(null)
  function showQuality(status, target) {
    quality.current?.show(status, target)
  }

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadData() {
      try {
        const response = await fetch(
          import.meta.env.BASE_URL + "filings.json",
          {
            signal: controller.signal,
          },
        )

        if (!response.ok) {
          throw new Error("Unable to load the filings file.")
        }

        const json = await response.json()

        const processedData = processData(json)

        if (!controller.signal.aborted) {
          setData(processedData)
        }
      } catch (err) {
        if (err.name === "AbortError") return

        setError(
          err instanceof SyntaxError
            ? "The JSON file is invalid."
            : err.message,
        )
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadData()

    return () => controller.abort()
  }, [])

  if (loading) {
    return (
      <p className="page-message" role="status">
        Loading company information...
      </p>
    )
  }

  if (error) {
    return (
      <p className="page-message" role="alert">
        {error}
      </p>
    )
  }

  if (!data || data.originalFilings.length === 0) {
    return (
      <p className="page-message">No filings available for this company.</p>
    )
  }

  return (
    <>
      <Navbar showQuality={showQuality} />

      <main className="container">
        <CompanyOverview data={data} showQuality={showQuality} />

        <FinancialBoundary>
          <Suspense
            fallback={
              <section id="financials" className="content-section">
                <h2>Financial performance</h2>

                <p role="status">Loading financial charts...</p>
              </section>
            }
          >
            <FinancialPerformance data={data} />
          </Suspense>
        </FinancialBoundary>

        <CompanyJourney data={data} showQuality={showQuality} />

        <LeadershipOwnership data={data} showQuality={showQuality} />

        <DataQuality ref={quality} data={data} />

        <FilingExplorer records={data.originalFilings} />
      </main>
    </>
  )
}

export default App