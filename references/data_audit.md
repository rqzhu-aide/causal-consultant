# Data Audit and Requested Preparation

Use `data_audit` with `review` for inspection, `prepare` only when the user
requests a bounded derived dataset. Focus on the selected uncertainty, not an
exhaustive profile or an automatic repair.

## Inspect Before Transforming

Inspect named data and documentation; bring only relevant summaries or rows into
context, expanding exact values when needed. Prioritize facts that change the target,
design or claim: assignment/exposure/observation/analysis units; treatment and
outcome definitions; timing, censoring and follow-up; baseline versus
post-treatment variables, mediators, colliders and leakage; missingness,
attrition, eligibility, duplicates and linkage; repeated measures, clustering,
matched sets and interference; exposure support, sparse strata and imbalance.

Separate file facts, user accounts and assumptions. Labels and supplied flags
do not verify measurement definitions, measurement levels or sample eligibility.
Check consequential discrepancies against construction documentation. Distinguish
rows from distinct study units: repeated rows may represent the same unit, and
a value attached to each row may have been measured for a larger area. A valid
panel does not establish exogeneity or parallel trends. Carry these definitions
into consequential construction: whether a key is local or globally identifying;
whether a row's value measures that unit or a larger area; the period described,
measurement and availability times; and the needed denominator, units and code
direction. Keep undocumented categories as codes. Distinguish a fraction in the
observed subset from a population estimate requiring assumptions. Use only the
distinctions relevant to the quantity, not a new checklist for every variable.
Do not convert blanks
to zero, silently drop duplicates or infer an unobserved event from a missing record.

From the first data operation, apply the single [inspection boundary](authorizations.md#which-work-is-protected):
marginal distributions, missingness, recurrence and exposure-only support are inspection;
informal target contrasts and first-stage effects require the presented analysis
scope and later selection. A diagnostic label does not change what was computed.
Separate checked construction findings from causal or inferential implications
that still need assessment. Return the unresolved premise, any attainable check
and the remaining condition on the claim; reuse adequate assessment where available.
A demonstrated construction obstacle can rule out the affected calculation.
Do not select a final method or silently change target. File reads and routine
data checks inside this bounded audit require no separate approval for each step.

Suggest useful linkage, reconstruction, aggregation, justified restriction or
requests for existing data or documentation the user may be able to provide,
with what each enables and its limitations. Approximate linkage can miss matches
and merge distinct units; retain both limitations when proposing it.
Name the material and how it could
change the analysis or interpretation; do not ask for repeating experiments or
collecting new observations. Respect reported unavailability. Finding a
problem is not permission to repair it. Never reshape, recode, impute or select
observations for attractive results.

## Preparation When Requested

This specialist owns the requested construction before design selection; no
second specialist is needed. Inspect schemas and resolve consequential ambiguity
before freezing rules. Load [runs.md](runs.md) and start an `audit` plan with
nonempty `transformations` and `diagnostics`, a preparation-only claim boundary
and the actual inputs. No artificial causal design/effect estimand.

Specify join keys/cardinality, duplicate resolution, unmatched handling,
eligibility, event definitions and temporal boundaries before creating the table.
An audit can establish a key's uniqueness; it cannot decide what an ambiguous
event means without evidence. Preserve originals and use frozen input snapshots.

Save executable code/configuration, the derived dataset and diagnostics for
keys, join cardinality, unmatched records, row/cohort flow, temporal ordering and
output schema as relevant. Preserve actual command/output logs and environment;
code beside a table does not establish execution. Check the resulting rows
against the intended rules, including exclusions and boundary cases. Record
deviations, finalize and link computed evidence to manifested outputs. Failure
stays visible. Preparation establishes construction, not causal validity.

## Reusable Data Understanding and Handoff

Apply the [record purposes and budgets](memory-records.md#prose-budgets-and-purpose).
Retain facts needed later in concise evidence; link detailed inventories and checks.

In existing evidence summaries/limitations, retain inspected source/version and
documentation; population, row unit, keys/linkage, measurement definitions, levels
and timing, selection/missingness, unresolved construction discrepancies and
unchecked scope. Attribute user accounts and assumptions. Reuse these definitions
when constructing or interpreting quantities; do not substitute a suggestive
column name or reread an already adequate source. Request or inspect an attainable
dictionary or construction source when it could change the quantity's meaning.
Record known file hashes for reuse; hashes identify bytes, not meaning.
Use [study records](memory-records.md#study-and-user-records) when supplying evidence
or strategy changes and [question records](memory-records.md#questions) when updating
answers. Prepare the [review contract](memory-records.md#checkpoints-and-reviews),
linked through `responds_to` to Helper's committed handling and bounded assignment.
Preserve unresolved parts of user answers, and mark proposed questions as
proposals for the lead rather than questions already asked.

Example: booking is not attendance. If attendance timing matters, propose
"Are actual attendance events recorded separately?" A usable source could
enable that timeline, not establish offer assignment or select a new target.
The lead selects the question and records its consequence.

Return review/source evidence to its named commit owner, normally Lead.
No-output reviews need no run. Audit artifacts
use a run; memory keeps concise interpretation and provenance. Link consequential
derived-data claims using the [result-condition contract](memory-records.md#result-conditions);
do not invent an inferential target or hypothesis for preparation outputs.
Run finalization ends artifact work; the lead still reconciles and saves the
outgoing exchange. Audit findings return to discussion; they do not authorize
analysis or report production. A bounded audit report can be offered on its
actual findings, then written only after the user's later selection.
