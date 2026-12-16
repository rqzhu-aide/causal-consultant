# Numerical presentation

Use the dependency-free presentation utility to present selected estimates or exact observed counts from existing JSON results without copying values or interval endpoints into a second hand-written record. Use generated blocks for JSON-backed, one-quantity-per-row estimate or count tables in HTML and Markdown. Scientific methods remain open: select the appropriate result, label, units, population, comparison and uncertainty method from the completed analysis. This utility verifies source-to-presentation consistency; it does not establish identification, unbiased estimation or correct interpretation.

```text
node scripts/present.cjs render --input presentation.json
node scripts/present.cjs verify --input presentation.json --artifact actual-report.html
```

Both commands return JSON to stdout and write no files. They do not start work or grant permission. Use them within the current approved work and save the specification, generated fragments and verification result through the existing [run workflow](runs.md), including `write-run-file` for manager-owned output. Creating a final report still requires its own current accepted scope under the [report writer contract](report_writer.md). A generated numerical fragment is not a completed report.

The input specification names sources with their actual SHA256 values and selects numbers by JSON Pointer. Relative source paths are resolved against the specification's directory; with `--input -`, they are relative to the current working directory. Prefer contained run snapshots or finalized result files. Hashes must come from those bytes or their verified manifest, not a model guess.

```json
{
  "format": "html",
  "sources": [
    {
      "source_id": "analysis",
      "path": "inputs/0001.json",
      "sha256": "REPLACE_WITH_THE_ACTUAL_64_CHARACTER_SOURCE_SHA256"
    }
  ],
  "quantities": [
    {
      "quantity_id": "effect",
      "label": "Mean outcome difference",
      "units": "days",
      "population": "The study recruitment frame",
      "comparison": "Intervention versus usual care at the specified follow-up",
      "source_id": "analysis",
      "value": "/effect/estimate",
      "interval": {
        "lower": "/effect/interval/lower",
        "upper": "/effect/interval/upper",
        "level": 0.95,
        "method": "stratified percentile bootstrap"
      },
      "digits": 2,
      "sign": true
    }
  ],
  "blocks": [
    {"block_id": "estimates", "kind": "table", "quantity_ids": ["effect"]}
  ]
}
```

Use `format: "markdown"` for Markdown tables and headline blocks. Omit `interval` when no interval is available; do not invent one. A quantity requires label, units, population and comparison, all visible in the generated output. For an absolute level, describe it as a level instead of inventing a comparator. `digits` defaults to 2 and accepts 0 through 12. Estimates and endpoints must resolve to finite JSON numbers; numeric strings, absent locators and reversed intervals are rejected. Pointer keys containing `/` or `~` use `~1` or `~0`. The utility does not require a symmetric interval or require the estimate to lie inside it.

Table blocks in HTML and Markdown may opt into `layout: "compact"` or `layout: "counts"`. Omitting `layout` preserves the existing rendering, markers and verification hash. Unknown layouts and any supplied layout on a headline block are rejected.

Use `compact` for estimates with repeated context. A units, population or comparison field moves to a visible labelled table note only when its resolved text is exactly identical across all rows; varying fields keep their own columns. If every row has an interval with the same method and level, the note gives that common description once and each row retains its formatted endpoints under **Uncertainty**. With mixed methods, levels or availability, the applicable description or missing-interval indication stays with each row. If all intervals are absent, omit the uncertainty column and state the absence once in the note.

Use `counts` explicitly for exact observed counts. Each value locator must resolve to a nonnegative safe integer, and the quantity must have no interval. The value column is **Count**, with plain base-ten digits and zero shown as `0`. This block overrides decimal and sign preferences for display only; the same quantity can retain those preferences in another block. Weighted or imputed totals remain estimates even when they happen to be integers. Count tables use the same shared-field rule for Units, Population and Comparison, with no uncertainty column or missing-interval message.

Keep row labels and values together. Shared notes remain inside the verified block, in Units, Population, Comparison, Uncertainty order. HTML uses an escaped caption directly inside the table before its header; Markdown separates the escaped note from the table with a blank line. Omit empty notes. A common field describes that field alone: supply all required metadata and keep differing targets, conditions and sources of uncertainty visible in the corresponding rows or separate tables. A numerical denominator claimed as source-verified needs its own selected locator; the population field can describe who was eligible. Use neutral interval language consistent with the source method.

Choose `kind: "headlines"` for a short finding instead of a table when that serves the reader. Include both only when they answer distinct presentation needs. Reduce repeated selections and surrounding prose before expanding a table; retain its scientific metadata and intact verification block.

Keep one substantive numerical account in the appropriate output. The review names the finding and its use-changing limit; Lead explains its implication under the [record purposes and budgets](memory-records.md#prose-budgets-and-purpose). Link detailed diagnostics and exact result conditions instead of copying the full table into every layer. Numerical tables and inferential conditions have no new prose cap; conditions that change a displayed claim remain beside it.

The response contains resolved `quantities` with their source paths, hashes and locators, plus `blocks` and the joined `fragment`. Keep each generated block intact, including its `cc-presentation` comment markers and shared notes. Place HTML link targets on headings or wrappers outside the markers. Revise the specification and regenerate when a label, precision or selection needs correction. Data cells and shared notes are escaped. Copying a value into surrounding prose requires checking that passage separately.

`verify` regenerates the blocks from hash-checked source bytes and compares each complete labeled block against the actual artifact. A changed note, shifted header, incorrect value or interval, changed comparison or duplicated/missing block fails even when all the correct numbers occur elsewhere. CRLF and LF line endings are treated equivalently. The returned result states its coverage: generated blocks only. Surrounding prose, additional numbers, CSS, visual layout and scientific claims still require appropriate review. For a figure or a table needing a genuinely different structure, use the [report writer's selected-evidence and readback contract](report_writer.md#create-and-verify). For another deliverable format, such as PDF, use a suitable rendering/verification method and record what it actually checked; do not claim this utility verified an unsupported artifact.

Review the selected locators and metadata against the scientific question. Two valid numbers from different estimands are not made comparable by putting them in the same table. An outcome effect, a policy value after cost, and a contrast against no treatment must remain distinct. Numeric consistency checks do not prove that the model's causal explanation is correct.
