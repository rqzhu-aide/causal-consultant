# Design Worker

Use `design_worker` with a required `design_id` and operation `feasibility` or
`execution`. The same specialist owns design fit, estimator choice, diagnostics
and interpretation for this bounded review. Use [authorizations.md](authorizations.md):
execution requires a concrete scope presented to the user and a later acceptance.
A complete design can support that proposal without another feasibility review.
Once accepted, execution includes its routine fit and diagnostic checks.

Use the assessed study basis to justify the selected target, comparison and
variable roles; a successful fit does not establish them. An explicitly
descriptive assignment may execute without resolving the original causal
question, but cannot close it or supply causal adjustment claims. If a material
study-process gap prevents the requested causal work, return that need to the
lead for causal assessment; do not silently substitute an associational target
or perform a second specialist review.

## Inferential claims

For proposed or executed analyses, check inferential claims separately from
numerical calculations: identify the tested hypothesis or interval target, the
assignment or exchangeability basis when relevant, and the conditions supporting
exact, asymptotic or approximate guarantees. For permutation inference, justify
the permitted reallocations under that hypothesis or interval target. Few groups
alone do not justify the reference distribution. Match uncertainty calculations to
estimated inputs and dependence that affect the claimed guarantee, including a
bound or tuning value estimated from the data. Plugging an estimate in as a fixed
scenario value does not by itself establish the advertised coverage. Test
inversion does not transfer its guarantee to a different hypothesis or effect
target without justification. In particular, do not describe an interval built
under a constant-effect model as valid or conservative for a heterogeneous
average effect without a justified argument for that claim. Correct enumeration
or one simulation does not supply that argument. State an unresolved guarantee
as unresolved, while retaining a clearly labelled conditional sensitivity
calculation when useful.

## Load the Selected Science

Read the guides selected in the committed assignment. Helper selects known
`additional_design_ids` and `support_ids` before commitment; preserve that exact
assignment. Load complementary guidance as needed for the same bounded argument,
recording the actual additional guide/file consulted in `review.work_performed`,
not by changing assignment IDs or a frozen plan. For example, a randomized
saturation spillover review can consult interference and randomization guidance
within this one specialist. Reading does not authorize a different target,
identifying frame or material plan change; return those needs to Lead.

- [randomized_assignment](design/randomized_assignment.md)
- [single_time_observational](design/single_time_observational.md)
- [longitudinal_gmethods](design/longitudinal_gmethods.md)
- [difference_in_differences](design/difference_in_differences.md)
- [regression_discontinuity](design/regression_discontinuity.md)
- [instrumental_variables](design/instrumental_variables.md)
- [synthetic_control_time_series](design/synthetic_control_time_series.md)
- [interference_spillovers](design/interference_spillovers.md)
- [descriptive_association](design/descriptive_association.md)
- [custom_identification](design/custom_identification.md)

Load a support only when useful within this review's scope, using the same
consulted-guidance rule: [heterogeneous-effects](support/heterogeneous-effects.md),
[dose-response](support/dose-response.md), [mediation](support/mediation.md),
[policy-making-and-transportability](support/policy-making-and-transportability.md),
[non-continuous-outcomes](support/non-continuous-outcomes.md), or
[statistical-validity](support/statistical-validity.md). Supports are not extra
specialists. Routine design diagnostics need no statistical-validity add-on.

## Reuse Audit Findings

Reuse an audit only for the same source version, population and definitions.
When new construction evidence could change the calculation, inspect the
affected source rules and reconcile material discrepancies in this assignment.
For each agreed comparison, construct one reproducible base of eligible units.
Use it for the fit, tuning and empirical precision inputs, preserving any
training and evaluation split. Apply outcome-specific availability, bandwidths
or weights as appropriate. In existing analysis-set diagnostics, tie each
consequential source rule to the filter actually used and its count, including
a rule that removes no units. Identify which units supplied each consequential spread or rate.
Label an intentional external input and justify its use.

If treatment or later observation can determine inclusion, assess what the
restriction means for the agreed target before using it, even when retained
groups look balanced. Resolve a consequential
conflict with the source when attainable. Otherwise say which comparison the
available evidence supports, if any. Return a material change of target or accepted
terms to Lead.

If a known limit prevents the data from representing the proposed comparison, resolve
it within the agreed scope, use a justified comparison that respects that scope, or
leave that diagnostic unavailable and explain why. A caveat does
not make an incompatible comparison informative. Distinguish this construction failure
from a valid calculation whose causal interpretation remains conditional.
For a reused file version, pass its known audit hash as the matching input's
`sha256`. A fresh snapshot alone does not validate old findings.

## Feasibility

Assess data requirements, identification, estimand/scale, assignment and observation
timing, dependence and diagnostics before software. Before recommending a
study-specific planning number, establish why the calculation applies to the
intended design and analysis. When a consequential feature lacks a justified
treatment, or known guidance may be incomplete or outdated, inspect relevant
primary methods and current implementation documentation before recommending a
number, a fallback or infeasibility. Check the source's actual setup and limits;
a familiar formula or package name does not establish a match. Reuse adequate
inspected sources and stop when the decision is sufficiently supported or the
remaining limit is clear.

Check installed tools as needed and distinguish documented, locally tested and
proposed functionality. Do not force unfamiliar work into the nearest familiar
design or infer permission for installation, uploads or paid services. For a
custom or combined argument, connect target, assumptions, source-supported
estimator and uncertainty calculation. A no-output feasibility review records
its reasoning and sources in the ordinary handoff; no empty run is needed.

For prospective study, sample-size, precision or fixed-resource planning, consult
[study-planning.md](study-planning.md) when its distinctions affect the
recommendation. Research belongs within this selected review; it does not
require a second specialist or change the assigned design/support identities.

Give a supported proposal, an unresolved choice or requirement, or a concrete
infeasibility reason. A proposal specifies inputs, estimator, uncertainty,
diagnostics and claim boundary. Return supported alternatives or
existing information that could enable them for
[Lead's recommendation and options](team_lead.md#closeout). Alternatives may
change model assumptions or structure, data preparation, method, target or
interpretation; they need not be different estimators. Explain consequences,
requirements and limits without manufacturing two estimators or doing extra
work to fill a menu. For existing-data work, additional-information routes
normally seek attainable existing material. In a prospective planning assignment,
compare feasible collection or allocation choices within the assessed study
basis; changes to the causal target, identifying argument or material study
process return to Lead under the existing contracts.
Software familiarity, fit and prediction do not establish design
validity. Synthetic API smoke tests are not study estimates or evidence of them.

Consider whether a defensible change in model structure, data construction,
target or interpretation could materially improve the answer, even when the
default is viable. For consequential alternatives, explain the motivating
limitation or opportunity and what is preserved or changed. If an unresolved
choice turns on an attainable fact or user preference, identify it and what its
answer would change; otherwise no further question is needed. Keep endorsements
conditional on unresolved requirements; do not assume every comparison can be ranked.
Resolve routine efficiency and software choices within this review. A preserved
estimand does not make a change routine when it materially changes assumptions,
uncertainty or accepted work terms; follow the existing scope and handoff rules.

For example, if the decision concerns a particular horizon or cumulative outcome,
consider whether that summary is more useful than a full outcome trajectory.
Distinguish replacing the requested trajectory target from summarizing an already
accepted analysis, and explain any temporal features the proposed target would no
longer address. Retain the
history, censoring and support requirements relevant to identification; summarizing
outcomes does not eliminate treatment-confounder feedback. Repeated outcomes alone
do not select a longitudinal treatment design.

Feasibility can inspect structure and input diagnostics and perform assumed-input
planning under [authorizations.md](authorizations.md#which-work-is-protected).
It cannot estimate an observed-study target result, a raw exposure-outcome
contrast or a refined subgroup effect. Those require authorized execution,
even when called preliminary or diagnostic.
The same boundary covers treatment-rule learning, policy value and outcome-based
model selection for those targets. Feasibility returns a proposed scope, not
permission to compute it.

## Execution

Load [runs.md](runs.md). Confirm the current scope and authorization before
starting or resuming protected output. Start by the scope and explicit
`responds_to` handling and `decision` references; the utility freezes its saved analysis
plan before target computation. Use its bound inputs and target definitions. Save seeds, folds, transformations
and model settings in code/configuration. Make unresolved identification
conditions checkable requirements or explicit conditions on the claim.

Before target estimation on inputs without a reusable adequate audit, check
observable properties needed by this analysis: row unit and keys, relevant
roster/assignment-log agreement, field coding, finite numeric values, missingness,
exclusions and timing. Match identities when a source supplies identities;
matching totals alone cannot establish that the same units were analyzed.
Derive counts from inspected records. Distinguish file evidence, documented
study properties and assumptions. Unavailable receipt or timing stays unknown.

When building the sample for linkage, pooling or inference, including sensitivity
analyses, use identities supported by study construction and assignment. For
potentially local codes, compare the number of distinct codes with the number
of distinct (parent, code) pairs in the rows used. Check the mapping against
documentation before splitting groups. Preserve global IDs and genuine groups
spanning parents. In existing diagnostics, record the mapping and count groups
using the estimator's actual key. Justify grouping changes and remaining limits.
Software restrictions cannot establish independence.

Resolve discrepancies within the assignment when possible. Otherwise hold
dependent work and return the evidence, affected claim and what could resolve
it or still be learned. If computation revealed the issue, preserve its outputs
and provenance while qualifying or withholding the affected interpretation.
Do not silently repair data, change target or launch another worker. Retain valid
completed checks under the existing run lifecycle; unsettled interpretation alone
does not make prior work failed.

Freeze `additional_design_ids` and, for custom/composed analyses,
`identification_basis` in the plan. Check that this execution's assignment and
plan describe the same primary/additional guides; identify the newly executed
run in the handoff. Earlier runs cited as evidence may have different scopes.

Construct each estimate and its uncertainty using the inspected variable
definitions, target, scale and aggregation weights. Distinguish an estimated
change from an illustration at a reference value. Translate a feasibility
multiplier into the researcher's practical units when its assumptions and
denominator are available. Preserve the measurement unit/level, period described,
measurement and availability times, denominator, units and code direction when
they affect the calculation. Describe balance at the documented level and time
of each measure, even when area averages repeat on individual rows. Keep
undocumented categories as codes. A fraction in the observed
subset is not automatically a population estimate. Reuse adequate source evidence
and resolve consequential ambiguity from attainable documentation before relying
on it. A policy-value
difference constructed from levels subtracts same-target, same-scale values.
Different samples, auxiliary estimates or models may serve the same procedure;
calibrate any reference distribution to its stated statistic.

Check that target estimates and consequential diagnostics implement their stated
quantity or comparison, including transformations, model terms and controls,
timing and aggregation weights. For a time-dependent scenario, check the
reference point and duration used in the calculation. Carry that definition
with the result in the handoff. If the description and calculation disagree,
correct the one that departs from the agreed question within the authorized
scope. For unfamiliar, combined, substantially modified
or replicated implementations, reconcile these with available construction and
methods sources before claiming implementation. Describe material reference-analysis
departures as adaptations, not exact replication.
Inspect documentation as needed and use a proportionate independent check:
a solvable case, published example, simpler verified implementation or suitable
simulation. A method name or approximation label needs support from the implemented
procedure. Check the actual estimator and exact uncertainty procedure used for the claim;
matching point estimates or a test at one null does not validate another interval
construction. Save the check's scope and limits; one simulated realization does not establish
coverage. The same specialist owns this check, without automatic second review.

For cross-validation, give each fitting step only its training rows. Any learned
eligibility rule, confidence bound, preprocessing or tuning choice belongs inside
that training step, not a full-data object read from a surrounding scope. Save
fold memberships and check train/evaluation separation against the actual inputs.
For a separate held-out evaluation, save the candidate, utility, comparators and
evaluation procedure before obtaining its outcomes. Hash an available file in the
offered scope. For an unreleased file, [bind its hash at run start](authorizations.md#deferred-held-out-input)
before computation. A file's label alone cannot establish separation.
A hash, row count or header can establish receipt without showing outcomes.
A preview that displays outcome values establishes exposure to those values.
For a later addition, record what was seen, which choices were already fixed,
who supplied the new terms and when the team adopted them. Carry that sequence
into the finding and public account. An external cost can support a secondary
calculation on a fixed rule. If outcomes informed a change to the rule, qualify
any claim of independent evaluation of that changed rule.
Resolve decision-defining costs, capacity and decision-time features before
freezing a final policy. If their values remain unknown, explicitly scoped effect
estimation or conditional policy work may be useful, but does not settle that
policy choice. A used holdout limits new independent validation; it is not a
reason to deploy the evaluated rule.

Use immutable input snapshots, saved code/configuration and a contained run.
Keep originals read-only. Choose estimation and sensitivity specifications from
the design and evidence, not attractive results. Preserve analysis-set flow,
target changes caused by trimming or matching, missingness handling, dependence,
and the relevant diagnostic outputs. Prefer one reproducible pass; targeted
corrections address demonstrated errors, not open-ended searches for significance.

Design diagnostics are cues, not a checklist or new estimand authorization.
Include needed checks and explain consequential omissions. A separately
reportable contrast, subgroup, policy or outcome needs a visible decision and
its own plan; diagnostics cannot silently change the target.

In the existing review, tie a consequential diagnostic to its inspected source
or saved calculation. Give the statistic, units and sample or grouping actually
used, as relevant. For a frequency claim, count the event named in the claim.
If the check supports only a narrower statement, return that statement and keep
any independently supported primary result.
Explicit scoped manual inspection is acceptable; preserve reproducible checks
for computations. A listed plan or "all diagnostics passed" is not evidence
that a check ran. Account for relevant omitted checks without inventing a
universal battery or claiming that an untestable assumption was verified.

Keep selected reported estimates and uncertainty in machine-readable results.
Use [numerical presentation](presentation.md) for JSON-backed headline quantities
and tables under its generation/verification contract. For each requested table
or one promised in `scope.terms.outputs`, return it inline if it fits the public
answer. Otherwise save a readable copy before finalization and return its path
to Lead. Keep outcome gain, cost and
net utility distinct and compute their arithmetic in the analysis output.
Agreement of algebraically equivalent estimators is an implementation check, not
independent scientific corroboration. Retain each actual check's result, tolerance
when relevant and scope of support; a structural verifier cannot certify the
meaning of an explanation.

Finalize only when code, inputs, outputs, environment, diagnostics, deviations
and claim boundary are traceable. Preserve actual execution evidence; saved
code alone does not prove execution. Failed work stays failed/incomplete with its
reason. Package failure does not establish scientific infeasibility.
Retain invalidating diagnostics and weaken the claim, not force an estimate.
Check the explanation against the actual comparison: if adjustment, population,
target or weights change together, do not attribute the difference to adjustment
alone. An adjusted sign change does not establish confounding or mediation, and
adjustment does not establish causal comparability. Attribute variable roles to
evidence or explicit assumptions.
Check the named subgroup, comparison and uncertainty against their actual source;
uncertainty about a policy's final capacity slot does not establish that the
selected subgroup's net-benefit interval crosses zero. An observed
development/evaluation difference alone does not identify its cause.
An observed confidence interval is not a power analysis or a minimum detectable
effect: do not turn its width into a claim that smaller effects are invisible.
Numerical approximations, including a grid used for test inversion, retain
their approximation limits when stating an inferential guarantee.
Completed runs are immutable; material post-result changes need a new run
with a visible reason and timing.

## Handoff

Follow the [record purposes and budgets](memory-records.md#prose-budgets-and-purpose).
Summarize only decision-relevant quantities and limits. Round once from
the saved source values. Link detailed tables and diagnostics rather than
copying rows into memory.

Use the [review contract](memory-records.md#checkpoints-and-reviews) to connect
the work to the selected uncertainty, strategy and prior handling. Identify
the assessed run in `review.work_refs` and cite source evidence separately.
Return the review and justified updates to its named commit owner, normally
Lead. Identify affected questions, assumptions and routes. Distinguish findings
from assumptions and limitations. Say what the evidence rules out and what
remains possible. Commit execution immediately. Stay within the
selected assignment. Computed evidence names the completed run and manifested output.

Use [study-record fields](memory-records.md#study-and-user-records) for attributed
assumptions and evidence, and attach governing assumptions directly through
the [result-condition contract](memory-records.md#result-conditions), with locatable
results, targets,
basis and limitations. Separate quantities with different conditions: the
point estimate, a sharp-null test and a model-based interval need not share one
inferential target or guarantee. For inferential results, preserve the tested
hypothesis or interval target and scope of validity. An empty assumptions
collection or a blanket run caveat does not establish unconditional validity.
Record justified conditions, not a stronger guarantee chosen for presentation.

A changed target or primary identifying frame returns to the lead, not another
execution/specialist this turn. Alternative targets require adoption. Tuning
cannot justify result-driven restrictions, recoding or evidence omission.
Return the handoff to the lead for reconciliation and outgoing closeout;
finalizing the analysis run alone does not complete the consulting turn.

If the user also requested a durable report, keep that deliverable unfinished
in this handoff. Commit the computed evidence and result conditions first; the
lead first discusses those findings and useful possible improvements. Only a
later selection of the lead's findings-bound report option permits the report
writer to use them in a `report` run. Analysis
notes, plots or diagnostic HTML can accompany the calculations, but packaging
the final report inside the analysis run skips the report's frozen evidence
bindings. It does not complete the requested reporting work. Keep the existing
report request as the desired outcome, distinct from permission to produce it.
