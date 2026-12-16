# Work scopes and user decisions

This is the v8 contract. Existing v7 cases use
[v7 authorizations](v7/authorizations.md). New v8 cases need no policy-activation
save. The user may ask questions, redirect, defer or end. Acceptance, direction,
execution and communication remain separate facts.

## Which work is protected

| Work | Requirement |
|---|---|
| Inspection, elicitation, readiness and feasibility | Clear bounded request and recorded direction |
| Requested preparation | Source-grounded transformations; no hidden target comparison |
| Bounded graph discovery | Candidate structure and diagnostics; no effect or policy result |
| Target analysis | Concrete presented scope and later acceptance |
| Durable report | Findings-bound offer and later selection |

Target computation includes observed outcome comparisons across treatment,
eligibility, rollout or a proposed policy, including informal binned contrasts,
adjusted/subgroup effects, outcome-based target selection, treatment-rule learning
and policy-value estimation. A comparative or discontinuity effect of a proposed
instrument on receipt is a first-stage result and target computation, not exposure-only support.
Calling these preliminary or descriptive does not change that boundary.
Keys, missingness, marginal distributions (including pooled outcome variation)
and exposure-only support remain inspection. Harmless previews need no separate
approval. If a preview incidentally exposes an outcome pattern, retain what was
seen and its limits; do not pursue target contrasts without agreement. Routine
checks within accepted analysis need no further decision.

A bounded prospective size, power, precision or assurance calculation using
explicit planning assumptions is feasibility work, including fitting the proposed
analysis to generated data. This does not authorize observed-study target
estimation, fresh pilot effect fitting, treatment-rule learning on observed data,
or outcome-driven selection of favorable planning inputs. Input-distribution and
exposure-only support inspection retain their existing boundaries. Protected
observed-data work uses an analysis scope; a durable report uses the report choice.

Design or nonidentification findings can support a report without inventing
an effect estimate. Analysis may return notes and diagnostics; production of
its durable report still uses the report choice.

## Present a concrete scope

The specialist may propose terms; Lead owns what is offered. Adopt justified
changes to governing scientific records before freezing the scope, either in
an earlier save or in that scope submission's `updates`. The utility freezes
the resulting definitions. Keep those governing definitions unchanged in the
later reply that offers the scope.

| Field | Meaning |
|---|---|
| `action` | analysis or report |
| `terms` | target, population, evidence, approach, checks array, outputs, claim_boundary |
| `assignment` | Design-worker execution or report-writer assignment |
| `execution` | Inputs and execution-only details from [runs](runs.md); shared terms are derived |
| `basis_refs` | Relevant source-linked current target, evidence, assumptions and governing records |
| `findings_refs` | Governing completed run, review or computed evidence IDs actually discussed; required for reports |
| `supersedes`, optional | Earlier scope being replaced |

The entire `assignment` can be omitted when its only fields would repeat the
fixed role/operation and explicitly chosen execution designs. The utility derives
design-worker execution with the supplied primary/additional designs for analysis,
or report-writer reporting for a report. Supply the complete assignment when
optional support/strategy fields are needed. Explicit partial or conflicting
assignments are not repaired. Use `help submit --op scope --action analysis` or
`--action report` for the current field shapes; these conveniences choose no
science or permission.

For reports, match each governing ID to the actual answer/findings item's
`work_refs`, including earlier replies. Keep detailed source evidence in
`basis_refs` and report `execution.evidence_refs`. Repair incomplete mappings
from that message's actual words; do not attach earlier findings to a later
item to pass the check. Source ancestry alone does not establish discussion.

The utility freezes exact basis versions and hashes available inputs. It expands
dependencies including conditions, assumptions and source records. It does not
choose scientific relevance or certify identification. Bind dependencies that
could change applicability, including evidence defining a consequential unit,
measurement or constructed quantity, not only the raw file locator. Resolve a
meaning that materially changes modeling or interpretation before dependent work,
or offer a defensible conditional scope. A documented coded calculation need not
wait for a verbal label irrelevant to its meaning. No separate record for every
column is required. Keep current governing records bound; use original
messages for request provenance. Before freezing a scope, distinguish a question
that supplies only prompt or communication history from an answer, remainder or
source qualification that governs the work. Retain the former in the journal
without adding it to a governing record's `basis_refs`; cite the original message
and actual scientific support instead. Preserve the latter in its owning record
and keep its substantive dependencies bound rather than dropping them to avoid
staleness. If a descriptive deliverable is valid when the answer is known or
unknown, state the uncertainty and its consequence in the selectable terms.
Bind the supported uncertainty and claim boundary to the governing scientific
evidence. Check the full frozen basis, including inherited dependencies. Keep
the request for further information at its question owner when its disposition
cannot change those terms.
Record the later selection in its scope decision and the user's reported
uncertainty in its own source record. Hold dependent work if a known answer is
required. The [existing conditional-offer rule](#record-the-later-choice)
governs resumption when the answer arrives. Revise the offer and obtain a new
selection when the governing basis or substantive terms change.
Identical canonical updates keep their versions. Record a new receipt or
corroboration with its original message and any access limit. When it confirms
an accepted premise without changing the support needed for validity or the
chosen work, leave the frozen governing definition alone. A changed governing
premise, source, input identity or interpretation needs reconciliation and any
required new selection. If that change is uncertain, hold only the dependent
work while establishing what the new source supports.
An uninterrupted category-only question update preserves applicability when
its content and exact support stay the same. A change to scientific meaning
or sources still requires reconciliation. Replacing the exact evidence version
used by the scope invalidates that basis just as replacing its current entity does.
Precise actual-item sources keep their item locator and bind to the containing
reply entry; the utility supplies these bindings from `basis_refs`.

Offer the scope through the [protected next-step shape](team_lead.md#closeout),
including when the label asks the user to approve it. The renderer inserts its
terms and full-scope link; do not copy another execution plan into the response.
Saving or rendering does not authorize work.

Every next-step option is at most 50 words after rendering, including the title,
action, inserted terms and visible link text. The former 100-word scope-option
exception does not apply. Write `terms` concisely before saving the scope; put
execution detail in `execution` without removing material selection conditions.
Avoid restating in the option's own prose what the renderer will insert.
For explicitly requested clarification, an answered `user_questions` item may
link the same `scope_ref` and display terms once under its 200-word allowance;
the option points there and still stays within 50 words. Do not invent a user
question to obtain that allowance. If complete terms cannot fit either applicable
placement, offer discussion without a selectable scope. Do not hide material
conditions only behind a link or truncate them automatically.

## Record the later choice

Helper retains the complete later message and records the previous actual reply
if needed. One `decision` names:

- `user_message`: original source entry or entries.
- `scope`: immutable scope entry.
- `actual_reply` and `item` identify the recorded reply and the actual option.
  Use its unique label, such as `N1`, or `items/<index>` for an unlabeled
  option. The index is zero-based in the full recorded `items` array.
- `choice`: accept, defer, decline or withdraw.
- `reason`: consequential meaning and conditions.

A simple decision can handle the whole message. Save additional questions,
facts or restrictions with it when needed. Keep availability and unanswered
remainders in their question/source records when the scientific assumption is
unchanged; revise assumptions and result conditions when their meaning changes.
For immediate protected work, `next_action` names kind specialist, assignment,
scope_ref and `decision: "@entry"`. This requires neither guessing an ID nor a
second save.

Acceptance needs the complete original input and an unambiguous actual option
mapping the full scope. The assistant makes that semantic mapping from what the
user saw. A draft or matching hash cannot replace it. Missing or changed terms
cannot authorize the old scope. Explicit withdrawal of existing acceptance
remains recordable even if earlier delivery needs repair.

For "Yes, but explain the assumptions first", preserve clear acceptance, save the
question and choose Lead-only work now. A result-dependent question can use
after_work and be answered at closeout. Do not turn every question into a new
approval round.

An explicitly conditional offer can retain the user's selection when the
researcher supplies exactly the condition it stipulated. Record the supported
[scope resolution](memory-records.md#scope-prerequisite-resolutions) in the same
handling save as the answer or acceptance. Its source bindings remain live so
a later correction can stop dependent work. Preserve acceptance and explain the
hold when a contrary or incomplete answer leaves the original work ineligible.
Changing the target, method, input identity or interpretation requires revised terms.

## Starting, continuing and changing focus

Start through [runs](runs.md), using the scope, decision and committed handling
selected by current direction. One acceptance starts one run; resume that run
rather than starting it twice. Late saves for older messages do not replace
newer steering.

When focus changes, retain earlier acceptance and unfinished work. Record
whether the new direction defers it, withdraws permission or asks for independent
explanation. Returning later can use a still-valid decision after checking its
scope, basis, input bytes and current direction.

A report acceptance can record a local formatting adjustment:
`presentation_adjustment: {formats: ["html"], user_message: "<same-source>"}`.
Supported formats are markdown, html, pdf, docx and text. This changes no target,
evidence, conclusions or publication destination. Substantive changes need new
terms.

## Deferred held-out input

The existing narrow exception permits one specifically identified unavailable
analysis input with `deferred_release: true` and no offered hash. State its
identity and role publicly. Available inputs are hashed normally. The utility
hashes and snapshots released bytes before computation. This does not authorize
replacement of available inputs or use of a different dataset.

When the anticipated file arrives on the accepted terms, record delivery in the
new message's handling or a separate sourced evidence record. Run start binds
the released bytes. Do not revise a governing access condition or scientific
assumption merely to append receipt. Material changes to input identity,
population, target or access conditions still require reconciliation under the
existing scope rules; preserve acceptance history and stale-basis checks.

## Actual-message repair

Later capture can confirm the offer or expose a recording mistake. Genuine
captured text determines wording; the assistant still owns meaning and item
links. Confirming the same terms preserves the original decision. Discovering
missing material terms requires correction of the affected interpretation, not
retrospective permission. Never rewrite the original user decision. A wrong
actual scientific statement also needs visible correction. See [delivery](delivery.md).
