// Actual intermediate outputs from one run of the "Generate, Validate, Repair" pipeline
// (run 20260826-043224, IEEE VIS publications 1990–2024), shown on the VIS 2026 award page.
// Text is taken from the curated run files (hover-content.json, d-report.json, the question and
// chart JSON) — it reports what the run produced, nothing more. Paths are relative to the site root.

const WORK = 'awards/vis2026/work/'

export const abstract =
  'AI agents can now analyze, synthesize, and visualize complex datasets, yet turning their outputs into a coherent narrative aligned with a reader’s expectations remains an open challenge. A single generation pass produces charts that misread the data, claims the visuals do not support, and narratives that lose coherence over a long document. We present a multi-agent system for automated visual data reporting in which every generative stage is paired with a deterministic validator that can reject its output, and failures are repaired in the same context or disclosed rather than shipped. The system organizes the validated panels into a guided narrative and renders it as an interactive report, letting readers follow the analytical thread and then explore the underlying data themselves.'

export const run = {
  id: '20260826-043224',
  dataset: 'IEEE VIS publications, 1990–2024',
  sourceFile: 'IEEE VIS papers 1990-2024 - Main dataset.csv',
}

export const leaderboard = {
  image: `${WORK}leaderboard.png`,
  caption:
    'Final leaderboard of the 2026 VISxGenAI (Agentic VIS) Challenge. Our agent, Niiv (highlighted), finished first with an overall score of 79.79.',
  url: 'https://visagent.org/leaderboard',
}

export const reportUrl = 'awards/vis2026/report/index.html'

export type StageId = 'A' | 'B' | 'C' | 'D'

export const stages: { id: StageId; name: string; role: string }[] = [
  { id: 'A', name: 'Data Extractor', role: 'converts input datasets into a set of actionable tables' },
  { id: 'B', name: 'Persona Explorer', role: 'designs questions to facilitate exploration based on two personas' },
  { id: 'C', name: 'Visualization Generator', role: 'creates and frames a set of panels to address the designed questions' },
  { id: 'D', name: 'Report Designer', role: 'lays the panels out into a narrative structure' },
]

export const extraction = {
  headline: 'Analysis tables ready for question generation',
  caption: '3,877 source rows retained, with 20 source fields and 10 additional tables for analysis.',
  stats: [
    { value: '3,877', label: 'source rows' },
    { value: '20', label: 'source fields' },
    { value: '11', label: 'output tables' },
  ],
  annual: [
    { year: 1990, count: 53 },
    { year: 2004, count: 174 },
    { year: 2024, count: 124 },
  ],
  annualNote: 'Three selected years from the complete 35-row annual table; not consecutive rows.',
  checks: [
    'Normalized source equals the mechanical baseline',
    'Normalized source equals the accepted snapshot',
    'Annual counts sum to the 3,877 source rows',
  ],
  download: { label: 'Complete 35-row annual table (CSV)', href: `${WORK}data/a-annual-counts.csv` },
}

export interface RunQuestion {
  id: string
  kind: 'guided' | 'open'
  complexity: 'low' | 'medium' | 'high'
  text: string
  because: string
}

export const personas = {
  headline: 'Questions grounded in the available tables',
  caption: 'Each persona contributes two guided questions and one question for open exploration.',
  // b-questions.exact.json has six: two guided ("stem") and one open ("bowl") per persona
  counts: [
    { value: 6, label: 'questions' },
    { value: 4, label: 'guided' },
    { value: 2, label: 'exploratory' },
  ],
  readers: [
    {
      name: 'Expert reader',
      tone: 'expert',
      featured: {
        id: 'h1',
        kind: 'guided',
        complexity: 'medium',
        text: 'How have the yearly publication counts and venue shares changed across the IEEE VIS record?',
        because:
          'Each row represents one year and conference, with paper counts, the full yearly total, and within-year share, so one chart can show both volume and venue-mix change over time.',
      },
      open: {
        id: 'h3',
        kind: 'open',
        complexity: 'high',
        text: 'Did collaboration size and keyword coverage rise alongside the publication-format shift?',
        because:
          'The table provides yearly averages for authors per paper and yearly keyword availability measures derived from semicolon-delimited author and keyword fields, so one chart can compare these longitudinal signals against the same time axis.',
      },
    },
    {
      name: 'Curious reader',
      tone: 'curious',
      featured: {
        id: 'l1',
        kind: 'guided',
        complexity: 'low',
        text: 'How many papers were published each year?',
        because:
          'This table has one row for each year with the total number of papers, so a single line or bar chart can show annual publishing volume from 1990 through 2024.',
      },
      open: {
        id: 'l3',
        kind: 'open',
        complexity: 'medium',
        text: 'When did journal papers become the main kind of paper?',
        because:
          'The table records paper counts and yearly shares for each publication type, so a chart can show the point at which journal papers overtake other types or dominate the year.',
      },
    },
  ] satisfies { name: string; tone: string; featured: RunQuestion; open: RunQuestion }[],
  download: { label: 'All six questions (JSON)', href: `${WORK}data/b-questions.exact.json` },
}

// Stage C renders the six accepted panels live, from their exact specifications and data
export const panels = {
  caption:
    'Live chart from the accepted specification and its original data. Pick a panel, then hover over its marks or use its controls.',
  initial: 'l1',
  gallery: `${WORK}data/c-chart-gallery.json`,
  // Vega libraries ship with the generated report; loaded only when this popover opens
  vendor: ['vega.min.js', 'vega-lite.min.js', 'vega-embed.min.js'].map((f) => `awards/vis2026/report/vendor/${f}`),
  screenshot: { label: 'Annual-count panel screenshot', href: `${WORK}c-panel-l1.png` },
  download: { label: 'All six specifications and their data (JSON)', href: `${WORK}data/c-chart-gallery.json` },
}

export const report = {
  headline: 'IEEE VIS Publications: Growth, Venue Mix, and the Journal Turn',
  caption: 'The report shell places four guided panels before two panels for independent exploration.',
  image: `${WORK}d-report-opening.png`,
  // in the report's actual rendered order
  guided: [
    { id: 'h1', title: 'Volume growth is tied to the changing conference mix' },
    { id: 'h2', title: 'Journal papers dominate the record by 2024' },
    { id: 'l1', title: 'Annual VIS output ranges from 53 to 174 papers' },
    { id: 'l2', title: 'Vis contributes the largest overall paper count' },
  ],
  open: [
    { id: 'h3', title: 'Collaboration and keyword coverage both rise by 2024' },
    { id: 'l3', title: 'Journal is the main paper kind by 2024' },
  ],
  check: 'Saved browser check: every chart rendered, no reported problems.',
  screenshot: { label: 'Exploration screenshot', href: `${WORK}d-open-exploration.png` },
  download: { label: 'Report structure (JSON)', href: `${WORK}data/d-report.json` },
}

// What each stage's validator checks, and what it caught in this run
export const validators: Record<
  StageId,
  {
    checks: string[]
    title: string
    rejection?: string
    accepted?: string
    encoding?: { channel: string; field: string }[]
    rendered?: string[]
    boundary?: string
    source: string
  }
> = {
  A: {
    checks: ['Preserves source data', 'Verifies analysis coverage'],
    title: 'Stage A: a rejected handoff and the accepted output',
    rejection:
      '[extract] attempt 2/3 rejected: the brief has no explicit questions, so metadata.json must hand off 4–5 insights; it currently has 10',
    accepted:
      'The accepted metadata contains five default analyses. All 3,877 mechanically normalized source rows remain unchanged.',
    source: 'generation.log, line 7',
  },
  B: {
    checks: ['Ensures question coverage', 'Validates data grounding'],
    title: 'Stage B: a rejected question set and the accepted output',
    rejection:
      "[personas] attempt 1/3 rejected: personas.high_expertise.questions tags 3 question(s) as stage 'stem', expected exactly 2 — the guided stem is the first few panels; the rest are the exploration bowl",
    accepted:
      'The saved questions have exactly two guided questions and one exploratory question for each persona.',
    source: 'generation.log, line 12',
  },
  C: {
    checks: ['Rejects invalid charts', 'Repairs visual problems'],
    title: 'Stage C: a rejected attempt and the accepted output',
    rejection:
      "[charts] attempt 1/3 rejected: these encoded fields do not exist in table 'analysis_paper_type_by_year': C, J. Available attributes: PaperType, Year, paper_count, share_pct, year_total. Either encode an existing attribute or create it with a transform `as` in this spec.",
    accepted:
      'The accepted h2 panel uses share_pct as the y field and PaperType as the color field. C and J are values of PaperType, not column names.',
    encoding: [
      { channel: 'x', field: 'Year' },
      { channel: 'y', field: 'share_pct' },
      { channel: 'color', field: 'PaperType' },
    ],
    boundary:
      'The log records a rejected chart batch and names the table, but does not identify the failed panel. h2 is a valid final example for that table. The rejected specification and rejected screenshot were not saved.',
    source: 'generation.log, line 19',
  },
  D: {
    checks: ['Tests rendered output', 'Verifies interactions'],
    title: 'Stage D: recorded browser check',
    rendered: ['h1', 'h2', 'h3', 'l1', 'l2', 'l3'],
    boundary:
      'This is the saved result from the run, not a claim that every interpretation is correct or that every possible interaction was tested.',
    source: 'visualizations.json, /report_check',
  },
}
