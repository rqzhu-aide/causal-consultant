# Authoring meaningful content

This is the v8 interface. For an existing v7 case use [v7 authoring](v7/authoring.md).
Do not combine their request formats.

```text
node <skill-root>/scripts/project.cjs submit --project-root <case> --input <case>/scratch/request.json
```

A submission contains `at`, the latest `state_token`, `op`, and meaningful
content. No event ID, payload wrapper, checkpoint or authored version map is
needed. The utility allocates identities under its lock, appends history, and
regenerates project, brief and index.

## Who submits, and when

Use the [ownership and save points](memory.md#ownership-and-save-points).
Retain original user words before interpretation, and the actual preceding reply
before interpreting a dependent choice. Neither a draft nor a paraphrase replaces
the original source.

Helper and Lead are responsibilities, not mandatory separate agents. A delegated
worker returns its assessment and proposed updates. The handoff names one commit
owner, normally Lead. If the worker was assigned to save, Lead reuses its entry
reference rather than saving the review again.

## Identities and updates

The header identifies the case; e1, e2, etc. identify entries. Mutable identities
are q1 for a question, f1 evidence, a1 assumption, d1 scientific decision, r1
route, p1 user context and c1 result condition. A scope, review, user decision,
prepared reply or run start uses its entry ID directly.

`updates` contains complete definitions of only the mutable records that changed.
Use `entity: "q1"` for an existing entity. Read its current body first and keep
still-valid sources, qualifications and remainders. This replaces that entity's
definition, not its collection. Do not resubmit the whole project inventory.
Focused `current_definitions` returns complete saved authoring updates, not patches
or suggested revisions. Preserve their valid qualifications when making a justified
change; older saved definitions may need current required fields, such as category,
before a changed submission. See [memory reading](memory.md#reading).

Omit `entity` only for a new record. Optional `as: "allocation"` is a
request-local alias: `@allocation` can be used in semantic reference fields in
that request, and the receipt returns its ID as `authoring_refs.allocation`.
An alias may also name an explicitly supplied existing `entity` in that request.
If it returns q3, a later changed definition uses `entity: "q3"`. Reusing an
alias without `entity` in a new submission creates another record, including
when revising an already saved draft. A wording-only reply revision references
existing records and needs no entity updates. Reserved `@entry` names this save,
allowing a decision to select itself without guessing its ID. Prose and external
source locators are not record identities.

Bare `q1` selects its current definition; `q1@e12` selects the definition
saved at e12. `e15/N1` selects an actual labeled item in a recorded reply.
Public A/Q/N labels are local positions, not global identities.

## Small incoming save

If initialization returned `case-example:e0`, retain the actual message first:

```json
{
  "at": "case-example:e0",
  "op": "user_message",
  "text": "I do not know how the sample was selected.",
  "source": "conversation:user-1",
  "complete": true
}
```

After that returns e1, one knowledge save can handle the whole message:

```json
{
  "at": "case-example:e1",
  "op": "knowledge",
  "user_message": "e1",
  "updates": [{
    "as": "selection",
    "kind": "evidence",
    "evidence_kind": "user_statement",
    "source_ref": "e1",
    "summary": "The user does not know how the sample was selected.",
    "limitations": ["The selection mechanism remains unknown."]
  }],
  "next_action": {
    "kind": "lead_only",
    "scope": "Explain which collection records could clarify selection.",
    "reason": "Selection affects interpretation and the population boundary."
  }
}
```

No separate interpretation narrative is needed. Use `interpretation` for mixed,
conditional or ambiguous meaning. Claim whole-message handling only after
accounting for all consequential questions, conditions and steering.
Lead's next `reply_prepared` uses `responds_to: "e2"` and the
[response fields](team_lead.md#closeout).

## Direction and generated views

`next_action` says what happens now. Acceptance can coexist with `lead_only`
or `wait`; permission does not itself select immediate execution.
A specialist direction includes an assignment; protected work also names its
`scope_ref` and `decision`. When that explicit `scope_ref` names a committed scope,
the whole assignment may be omitted and copied from it. A review may omit its
assignment only when its exact `responds_to` entries directly select one distinct
complete specialist assignment. No latest-work guess or merge is made; explicit
partial or conflicting assignments are not repaired. Work and closeout identify committed handling with
`responds_to`.

Lead owns `selection: {knowledge_refs, work_refs}` for continuation relevance,
initializing or refreshing it when adopting consequential findings as described
in [Lead selection](team_lead.md#select-the-next-useful-contribution).
The utility retains pending messages, live questions, restrictions and unfinished
work independently. No agent writes brief prose.

`overview` contains source bindings, not repeated facts. For example,
`{"causal_target":{"ref":"d1","field":"statement"}}` derives the overview from
the current target decision. Bare bindings follow revisions; exact bindings stay
historical. Revise the canonical record when its meaning changes.

For a scope or review's field shapes, use optional operation-specific help:
`help submit --op scope --action analysis`, `--action report`, or
`help submit --op review`. Relative source paths resolve from the case root;
absolute source inputs remain supported. The examples supply no scientific choice
or permission. Genuine exact delivery can use the optional
[capture mapping shorthand](delivery.md#optional-host-capture); ordinary manual
actual-message recording remains available.

## Receipts and recovery

A journal receipt returns `entry_ref`, the committed operation, and
`state_token`, the current head. Use [memory recovery](memory.md#recovery) for
exact retry, stale writes, no-ops and failed exports; use [runs](runs.md) for
artifact recovery. Keep an exact request for an uncertain retry. Request files
in the case's `scratch/` are convenient, not required; `--input -` accepts stdin.

v8 uses `compact-v2` by default. v7 retains `legacy` and `compact-v1`.
The output format does not change saved responses or provide host capture.
