# Helper: incoming meaning and selected work

Helper is the main assistant's incoming responsibility, not an extra required
agent. Read [memory.md](memory.md) for access and recovery and the relevant
[memory record](memory-records.md) fields when writing them. For a v7 case use
[v7/helper.md](v7/helper.md) instead.

## Resume and interpret

1. Read the shared brief unless sufficient current context is already loaded.
   Retrieve exact older questions, sources or scope terms when the new message
   depends on them. For consequential updates, obtain the complete current
   affected definitions through [memory reading](memory.md#reading), reusing
   sufficient loaded context. Older live obligations do not expire with topic changes.
2. Save the complete available incoming message as `user_message`, with its
   source and completeness. Follow the [incoming source contract](memory-records.md#incoming-user-sources)
   for exact text, host delivery notices and separately supplied attachment metadata.
   Save this even if later interpretation or reply recording fails.
3. Before interpreting a dependent answer or choice, reuse an accurate record
   of the delivered words or [record the reply](delivery.md#record-the-previous-reply)
   from the visible conversation or an available genuine capture. If the sent
   reply rephrased the draft, keep the exact delivered wording, including
   qualifications and links. Map a scope only if the researcher saw all material
   terms with their meaning intact. Preserve any gap. Intake, cancellation and
   independent discussion can proceed.
4. Handle the whole message. Save a `decision` for a clear work disposition,
   `knowledge` for sourced changes, or `interpretation` for additional consequential
   meaning. Each handling save names `user_message`. It may include adopted
   `updates`, relevance `selection` and a changed `next_action`.
   Save a communication preference as sourced `user_context` of kind
   `communication`. State the audience, presentation and situations it applies to.
   Put a required format in the report terms. Preserve any simultaneous question.
   When first binding the overview, put the original research goal in Objective,
   the supported scientific question in Current target, and the decision or
   purpose it informs in Intended use. Record deferral in the question, permission
   in the scope decision and progress in the run.
5. Hand off one clearly selected bounded task, or pass directly to Lead for
   explanation, clarification or a useful stopping point.

Bind a choice to the options in the question **as sent** and the researcher's
reply. Carry their defining words into the target. A qualifier added in the
saved question, the Lead's explanation or a data label belongs to its source.
For example, choosing which role to study leaves open how to tell who filled
it when assignments changed. Record selection of a deliverable as direction
to do that work. Change the study target only to the extent that the selection
also settles that scientific choice. Retain its conditions and unanswered parts.

## Preserve meaning and dependencies

Interpret A/Q/N references against the actual reply and item, preserving observed
order and labels. If "the first one" has several consequential referents, keep
those alternatives and clarify. A failed save is not evidence that the user meant
something else. Do not recast a selection as information to get past an error.

Record explicit user questions, including explanation requests without question
marks, with their source and primary category under the
[question contract](memory-records.md#questions). Preserve consultant-question
support and exact remaining parts under [Lead reconciliation](team_lead.md#reconciliation). Match the answer to the actual question the
researcher is answering, including requests omitted from its saved statement.
Apply support or availability limits only to the parts they address, even when
enough is known to proceed. Retain an omitted request serving the same decision
in that question's reason and resolution.remaining, citing the actual reply
and preserving its statement, identity, origin and category. Use a distinct
question for another decision. A draft alone does not establish what was asked.
Distinguish lack of knowledge, unavailable records, refusal and deferral; avoid
asking the same unavailable question again.

When an inherited target equates the researcher's definition with a proposed
measure, check the target contribution against the question or option as shown.
Correct unsupported additions at the source. For a direct reply or specialist
assignment, carry the researcher's choice into the requested work. Name the role,
action and time as the source describes them in the next-action reason. A
scheduled role establishes assignment. An opportunity to measure establishes
feasibility. Carry actual responsibility, participation or measurement time as
open wherever the source leaves it open. If an existing question still changes
what to collect or compare, include it in
`next_action.question_refs`. In `reason`, name the unanswered part and what
depends on it. Keep the shared work moving while that part is open.

Before saving acceptance, determine whether new information changes the selected
work. Use the offered scope's `basis_versions`, including indirect dependencies.
Record the choice and sourced information separately in the same handling save.
If it affects only a later decision, update only unbound questions or routes.
Defer edits to the accepted basis. A file alone grants no permission.

Before dispatching accepted work, apply the
[Lead's prerequisite rule](team_lead.md#select-the-next-useful-contribution)
to the decision the researcher wants to make. Check skipped questions against
what the next action would commit. Freezing a model, rule or evaluation plan
to obtain data already commits its scientific choices, even before fitting.
If a missing fact could materially change that commitment, preserve the
acceptance and select `lead_only` with the prerequisite question marked
`before_work`. For an existing scope, name its `scope_ref` and the question
in `question_timing`. This link persists through unrelated work and pauses.
Ask for the fact before fixing the plan or requesting release
against it. General permission to proceed leaves an unanswered fact open.

Use `next_action.question_timing` for the action or named question refs.
Use `clarify_first` when an explanation is needed to choose or perform the
work. An answer due `after_work` can accompany
clearly requested work and remains due at Lead closeout. Work can proceed beside
an unresolved question only when its scope and interpretation are independent.
Do not invent substitute work or split a coupled protected analysis silently.

If the target, method or interpretation changes, save the correction now and
hold affected work until the revised terms are authorized.
Update affected evidence, assumptions, decisions and question remainders.
Reconcile current targets and routes under the [Lead rule](team_lead.md#reconciliation).
If the researcher chooses what to do under both conditions, save both
branches and retain only the unknown condition as a dependency of that choice.
Preserve historical statements and independent conflicting evidence.
Uncertain scientific consequences may need one bounded assessment.

At the ordinary handling save, adopt a directly supported purpose or preference
correction at its source or overview binding, including any separately displayed
preference that repeats the stale assertion. A request for advice leaves the
choice open until the user adopts it or delegates it. If the change requires
scientific reconciliation, Lead adopts it at its existing save and reuses changes
already adopted. If a source also governs unchanged accepted work, follow the
[overview rebinding or later-save rule](memory-records.md#target-and-boundary-updates)
to preserve the [frozen terms](authorizations.md#present-a-concrete-scope).
When rebinding leaves a stale statement in Current understanding, select the
current source there in the same save and keep the old version in history.
Keep the original research goal, exact historical versions and independent open
questions with their consequences. A partial answer settles only what its source
establishes. Keep hypothetical values as scenario conditions. The generated brief
reads the records and bindings, so make corrections there.

Keep permission separate from direction. The user can accept a scope while asking
for explanation first. Preserve the acceptance and record discussion as the next
action, including a request such as "Run it, but one thing first" when its next
question can be answered before execution. A resolved blocker can allow
still-current accepted work to resume when the user's direction is clear;
it does not require a ritual new yes. Changed
material terms use the [scope contract](authorizations.md).

When an answer settles a recorded scope prerequisite, adopt its scientific
consequence in the same handling save using the optional
[scope resolution](memory-records.md#scope-prerequisite-resolutions).
Confirm that the supplied fact supports the original work and its interpretation.
Preserve a contrary answer or remaining uncertainty while holding that work.
Retiring a request for an unavailable record preserves the scientific limit.

## Select useful work

Choose by the next decision and attainable evidence. Consider what additional
information could distinguish plausible analytic routes, including consequential
study-process facts the user may not volunteer. State why the question matters
without suggesting a preferred answer. Reuse adequate existing assessment.

When the user does not know, consider a specific attainable source or bounded
consultant-led contribution that could resolve a consequential remainder.
Before saying a supplied record is missing or requesting it again, inspect
available attachment references and their accessible files. Receipt does not
establish contents; unknown contents do not establish absence. Record only the
availability limit established by an attributable source, preserving the
distinction between lack of knowledge, unavailability, refusal and deferral.
Request or inspect a specific record when its contents could change the analysis
recommendation or what a reported number means. If
no worthwhile attainable check remains, or the user chooses closure, give the
supported qualified answer without turning an unresolved remainder into a
resolved fact or claiming that an unchecked source does not exist.

## Save and hand off

Commit the handling record and justified incoming updates before dependent
specialist work. For a data audit, use `next_action.kind: specialist` with
`assignment: {"specialist_id":"data_audit","operation":"review"}`. State the
bounded task in `next_action.reason`, such as checking join keys and
missingness. Supply the catalog's `design_id` when the selected specialist
requires one. See [direction](authoring.md#direction-and-generated-views) for
assignment inference from a committed scope. `lead_only`, `wait` and `close`
retain other directions.
Keep the current question's remainder in its question record; point to it rather
than recreating a checkpoint backlog.

Give the specialist the handling entry as `responds_to`, the bounded assignment,
current target, necessary exact evidence/conditions and source qualifications,
applicable scope and decision, and the named review commit owner. Make the permitted
computation explicit under the [inspection boundary](authorizations.md#which-work-is-protected),
including at first data access. Inspection does not authorize an informal target
contrast or first-stage effect. The specialist reads only needed role/method guidance and missing source
detail. Do not preload every guide or launch a second specialist from a handoff.

Normally Lead saves the returned review once and adopts justified changes. If the
specialist was assigned to commit it for a durable handoff, pass its receipt to
Lead. Work lifecycle is recorded as it happens, independently of review commitment.
The utility refreshes project and brief; neither role rewrites those files.
