# A Company's Story

## Live Demo

[View the live application](https://filesure-company-story-one.vercel.app/)

A responsive web application that turns raw company filings into a readable business story.

Built for the FileSure take-home project using the supplied fictional company dataset, Tarangini Packaging Private Limited.

The goal is to help a business owner, CA or lawyer understand the company's journey, financial performance and data inconsistencies within a minute, while keeping the original filings accessible for verification.

## Features

### Company overview

- Automatically generated company summary based on available filings.
- Latest reported revenue, profit and profit margin.
- Review banner highlighting information that requires verification.

### Financial performance

- Interactive revenue and profit charts.
- Financial table with revenue growth and profit margins.
- Negative profit indicators.
- Missing financial years displayed without estimated values.
- Suspicious financial figures highlighted for review.
- Responsive financial cards for smaller screens.

### Company journey

- Year-by-year timeline organised by filing date.
- Automatically generated yearly summaries.
- Expandable individual filing details.
- Oldest-first and newest-first sorting.
- Original filing references and superseded account labels.

### Leadership and ownership

- Founding directors and subsequent board changes.
- Director appointment and departure history.
- Reported shareholder counts by financial year.
- Annual return coverage and missing information warnings.

### Data quality

- Issues grouped by review status.
- Filters for Needs review, Information and Resolved.
- Explanations of how each supported issue was handled.
- References to affected filing IDs.
- Contextual navigation from the overview, journey and ownership sections.

### Original filings

- Access to all supplied records, including duplicates and superseded filings.
- Search and filing type filters.
- Pagination.
- Expandable original JSON records.
- Downloadable source JSON.

## Technology stack

| Technology | Purpose |
|---|---|
| React | User interface and component state |
| JavaScript | Data processing and business logic |
| Vite | Development server and production build |
| Recharts | Interactive financial charts |
| Lucide React | Interface icons |
| CSS | Responsive layout and styling |
| Vitest | Automated unit and regression testing |
| Playwright Core | Browser testing |
| ESLint | Code quality checks |

## Getting started

### Prerequisites

- Node.js 22.12+ or Node.js 24
- npm
- Google Chrome for the optional browser checks

### Installation

Clone the repository and open the project directory.

Install dependencies:

```bash
npm ci
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in the terminal.

### Production build

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Project structure

```text
filesure-company-story/
├── public/
│   └── filings.json
├── src/
│   ├── components/
│   │   ├── Navbar.jsx
│   │   ├── CompanyOverview.jsx
│   │   ├── FinancialPerformance.jsx
│   │   ├── CompanyJourney.jsx
│   │   ├── LeadershipOwnership.jsx
│   │   ├── DataQuality.jsx
│   │   └── FilingExplorer.jsx
│   ├── styles/
│   │   ├── financials.css
│   │   ├── journey.css
│   │   ├── ownership.css
│   │   ├── dataQuality.css
│   │   └── filingExplorer.css
│   ├── utils/
│   │   ├── validateData.js
│   │   ├── detectDuplicates.js
│   │   ├── normalizeData.js
│   │   ├── selectAccounts.js
│   │   ├── financialAnalysis.js
│   │   ├── detectIssues.js
│   │   ├── generateSummary.js
│   │   ├── generateTimeline.js
│   │   ├── generateOwnership.js
│   │   ├── formatters.js
│   │   └── processData.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── tests/
├── ai-chats/
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

## Architecture

The application separates data processing from the user interface.

The supplied JSON is loaded once and passed through a processing pipeline. React components use the processed results to display the company story.

The original records are retained separately for inspection.

```mermaid
flowchart TD
    A[Original filings JSON] --> B[Input validation]
    B --> C[Duplicate detection]
    C --> D[Field validation and date normalisation]
    D --> E[Account selection]
    E --> F[Currency conversion]
    F --> G[Financial calculations]
    G --> H[Data quality checks]
    H --> I[Processed company data]

    I --> J[Company overview]
    I --> K[Financial performance]
    I --> L[Company journey]
    I --> M[Leadership and ownership]
    I --> N[Data quality]

    A --> O[Original filings explorer]
```

### Why this structure?

- Data processing functions can be tested independently.
- Financial calculations are kept outside presentation components.
- Changes to the interface do not require rewriting the processing pipeline.
- The original dataset remains available for verification.
- New filing types and validation rules can be introduced through the utility modules.

## Data processing

| Module | Responsibility |
|---|---|
| validateData.js | Validates the input structure |
| detectDuplicates.js | Identifies duplicate and conflicting filings |
| normalizeData.js | Normalises dates and converts financial units |
| selectAccounts.js | Selects reliable accounts and handles revisions |
| financialAnalysis.js | Calculates growth, margins and missing years |
| detectIssues.js | Detects financial, loan and annual return inconsistencies |
| generateSummary.js | Generates the company overview |
| generateTimeline.js | Produces yearly summaries and detailed events |
| generateOwnership.js | Processes directors and shareholder information |
| formatters.js | Formats currencies, dates and percentages |
| processData.js | Coordinates the complete processing pipeline |

## Data inconsistencies found

The supplied dataset contains 19 original filings.

After processing, 18 unique filings remain in the timeline and eight financial accounts are selected for analysis.

Six data quality findings are displayed.

| Issue | Status | Handling |
|---|---|---|
| Duplicate filing | Resolved | Excluded the duplicate from analysis |
| Revised accounts | Resolved | Selected the revised financial filing |
| Missing financial accounts | Information | Displayed a gap without estimating values |
| Unusual financial pattern | Needs review | Preserved the reported figures and flagged the anomaly |
| Loan filing date inconsistency | Needs review | Preserved both dates and highlighted the inconsistency |
| Incomplete annual returns | Information | Displayed available shareholder counts and disclosed missing years |

### 1. Duplicate filing

Filing S1081 appears twice with different date formats.

After date normalisation, both records contain the same filing information.

One record is included in the analysis to prevent double counting. Both original records remain available in the filing explorer.

### 2. Revised financial accounts

Two account filings exist for FY 2021-22.

- S1166 — Original accounts
- S1171 — Revised accounts

The later filing explicitly marked as revised is selected for financial calculations.

The earlier filing remains visible in the company journey and is marked as superseded.

### 3. Missing financial year

Financial accounts for FY 2020-21 are unavailable.

The application displays a gap in the financial history. It does not estimate revenue or profit for the missing year.

Revenue growth is calculated only between consecutive financial years.

### 4. Unusual revenue and profit pattern

Filing S1239 reports revenue of ₹8.91 lakh and profit of ₹77,000 for FY 2023-24.

| Financial year | Reported revenue |
|---|---:|
| 2022-23 | ₹6.38 Cr |
| 2023-24 | ₹8.91 L |
| 2024-25 | ₹11.25 Cr |

The reported revenue declined by approximately 98.60% before recovering sharply the following year.

This pattern suggests a possible unit mismatch. The available data is insufficient to confirm that interpretation.

The original figures are preserved, and affected revenue growth comparisons are marked for review.

### 5. Loan filing date inconsistency

A loan repayment to Sample Bank was recorded on 30 June 2019, before a matching loan registration dated 20 January 2020.

The lender and amount match, but the records do not contain a unique loan identifier.

Both dates are preserved. The issue is flagged for verification because the records cannot conclusively be linked to the same loan.

### 6. Incomplete annual returns

Annual returns are available for three of the nine financial years in the supplied reporting period.

Only explicitly reported shareholder counts are displayed.

The latest available shareholder count is five for FY 2022-23. Changes during missing years cannot be confirmed.

## Financial calculations

Financial values are converted into INR before calculations.

| Unit | Conversion |
|---|---:|
| Rupees | × 1 |
| Lakhs | × 1,00,000 |
| Crores | × 1,00,00,000 |

### Revenue growth

```text
((Current revenue - Previous revenue) / Previous revenue) × 100
```

Growth is unavailable when the preceding financial year is missing or the previous revenue is zero, negative or invalid.

### Profit margin

```text
(Profit / Revenue) × 100
```

Profit margin is unavailable when revenue is zero, negative or invalid.

### Latest reported results

| Metric | FY 2024-25 |
|---|---:|
| Revenue | ₹11.25 Cr |
| Profit | ₹1.02 Cr |
| Profit margin | 9.10% |

Calculations use the underlying INR values before display rounding.

## Design decisions

### A business-readable overview

The first section presents a short company story and key financial figures.

Detailed records and technical explanations are available further down the page for readers who want to investigate them.

### Chart and table views

Charts make financial trends easier to understand quickly. Tables allow readers to inspect reported figures, growth, margins and filing references.

### Preserve uncertain information

Suspicious financial values are highlighted for verification. An unusual pattern alone is insufficient evidence to change a reported figure.

### Filing year and financial year

The company journey is organised by filing year.

Financial performance is organised by financial year.

This distinction matters because financial accounts may be filed after the reporting period has ended.

### Responsive layout

Desktop layouts use tables and wider content sections.

Mobile layouts use stacked information, expandable records, responsive charts and a collapsible navigation menu.

### Client-side processing

The supplied dataset is static and small enough to process in the browser.

A backend or database would introduce additional infrastructure without being necessary for the current task.

## Reliability and performance

The application includes handling for:

- Missing or invalid JSON structures.
- Empty filing lists.
- Invalid individual records and field types.
- Missing or invalid filing dates.
- Unsupported financial units.
- Duplicate and conflicting records.
- Missing financial years.
- Zero and invalid financial values.
- Financial chart loading failures.

Performance measures include:

- Lazy loading of the financial chart component.
- Memoisation of timeline and ownership calculations.
- Cached searchable filing text.
- Pagination of original records.
- Conditional rendering of expanded timeline events.
- Progressive rendering of large event, director and issue lists.
- Reuse of date formatting utilities.

## Testing

### Automated tests

Run the test suite:

```bash
./node_modules/.bin/vitest run
```

Verified results:

| Check | Result |
|---|---:|
| Test files | 11 passed |
| Automated tests | 166 passed |
| Failed tests | 0 |

The test suite covers:

- Input validation
- Date and currency normalisation
- Duplicate detection
- Revised account selection
- Financial calculations
- Data quality detection
- Company summary generation
- Timeline generation
- Leadership and ownership
- End-to-end data processing
- Malformed record rendering
- Large dataset rendering behaviour

### Code quality

```bash
npm run lint
```

### Browser testing

The browser checks use Playwright Core with an installed Google Chrome browser.

Install the optional testing dependency:

```bash
npm install --no-save --package-lock=false playwright-core
```

Build the application and run the browser checks:

```bash
npm run build
node tests/browser-check.mjs
```

Verified browser checks:

| Scenario | Result |
|---|---|
| Desktop viewport — 1440px | Passed |
| Mobile viewport — 393px | Passed |
| Data quality navigation | Passed |
| Duplicate filing search | Passed |
| Horizontal overflow check | Passed |
| Malformed records | Passed |
| 10,000 synthetic filings | Passed |
| Financial chart failure recovery | Passed |

The browser test uses temporary network responses for synthetic datasets. It leaves the supplied JSON unchanged.

## Assumptions and limitations

- The application analyses the supplied filings and does not independently verify MCA documents.
- Anomaly detection uses rule-based checks. A flagged result requires further verification.
- A revenue decline of at least 90% triggers a review check. A recovery of at least ten times the reduced revenue in the next financial year is treated as a sharp recovery.
- Loan relationships are inferred using lender and amount when unique loan identifiers are unavailable.
- Director status is based on available dated filings. A director marked as on record may have subsequent changes outside the supplied dataset.
- Shareholder counts represent reported information and do not establish individual ownership percentages.
- Very large datasets may require additional processing time and memory because the application runs in the browser.
- The browser checks cover selected viewport sizes and interactions. They do not represent exhaustive testing across every device and browser.

## AI-assisted development

AI was used during development to assist with understanding the dataset, planning the application architecture, implementing components, identifying edge cases and creating tests.

The implementation was reviewed against the supplied filings and tested through automated checks and manual browser interactions.

Examples of decisions made during development include:

- Preserving suspicious financial figures instead of automatically correcting them.
- Separating financial calculations from UI components.
- Improving the timeline to communicate business developments.
- Adding regression tests after identifying malformed record rendering issues.
- Improving navigation between review warnings and relevant data quality findings.
- Testing rendering behaviour with synthetic datasets.

The original AI conversation exports are organised in the `ai-chats/` directory.

## Data source

Fictional company filings supplied as part of the FileSure take-home project.

- [Project brief](https://careers.filesure.in/project)
- [Original filings dataset](https://careers.filesure.in/public/data/filings.json)

## Author

Mohammed Aasim M