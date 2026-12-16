"use strict";
// Synthetic observed-study records, adapted from the Fable conditional-date probe.
// These checks save no estimate and launch no model or live consultation.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const store = require("../scripts/lib/v8/store.cjs"), records = require("../scripts/lib/v8/records.cjs");
const workflow = require("../scripts/lib/v8/workflow.cjs");
const assignment = { specialist_id: "design_worker", operation: "execution", design_id: "descriptive_association" };
const CONDITION = "Eligible only if every clinic adopted on 1 March 2026";

function project(t, options = {}) {
  const base = fs.realpathSync.native(os.tmpdir()), root = fs.mkdtempSync(path.join(base, "cc-v8-fulfillment-"));
  t.after(() => {
    const resolved = fs.realpathSync.native(root);
    assert.equal(path.dirname(resolved), base);
    assert.ok(path.basename(resolved).startsWith("cc-v8-fulfillment-"));
    fs.rmSync(resolved, { recursive: true, force: true });
  });
  store.init(root, { case: "condition-fulfillment" });
  const load = () => store.read(root), requests = [];
  const save = (op, content) => {
    const request = { at: store.token(load()), op, ...content };
    requests.push(request);
    return store.submit(root, request);
  };
  const user = text => save("user_message", { text, source: "synthetic:user", complete: true }).entry_ref;
  const first = user("Describe the supplied twelve-clinic contrast only if all clinics began on 1 March 2026. I can check the adoption register.");
  fs.writeFileSync(path.join(root, "source.csv"), "clinic,x,y\n" + Array.from({ length: 12 }, (_, index) => `${index + 1},${index >= 6 ? 1 : 0},${index + 1}\n`).join(""));
  const initial = save("knowledge", { user_message: first, updates: [
    { kind: "evidence", evidence_kind: "file", source_ref: "source.csv", summary: "Twelve synthetic clinic outcomes for the fixed 1 March adoption interval." },
    { as: "date", kind: "question", origin: "consultant", category: "design_comparison", statement: "Did all twelve clinics adopt on 1 March 2026?", status: "open", reason: "The fixed outcome interval requires this adoption date.", basis_refs: [first], resolution: { answer_refs: [], remaining: ["Whether all twelve adoption dates were 1 March 2026."] } },
    { kind: "scientific_decision", decision_kind: "target", statement: "Describe the fixed clinic outcome contrast only if all twelve dates match 1 March 2026.", status: "current", basis_refs: [first, "@date"] }
  ], next_action: { kind: "lead_only", reason: "Offer the exact conditional work." } }).entry_ref;
  if (options.reviseQuestionBeforeScope) {
    const { question_id, ...body } = records.resolve(load(), "q1").body;
    save("knowledge", { updates: [{ entity: question_id, kind: "question", ...body,
      reason: "The intended adoption date determines eligibility for this exact fixed interval." }] });
  }
  const originalQuestion = records.resolve(load(), "q1");
  const scope = save("scope", { action: "analysis", assignment,
    terms: { target: "Mean outcome contrast.", population: "Twelve clinics.", evidence: "Fixed interval file.", approach: "Mean difference.", checks: [], outputs: "Notes.", claim_boundary: options.hiddenCondition ? "Association only." : CONDITION + "; association only." },
    execution: { inputs: [{ source_ref: "f1", path: "source.csv" }], treatment: "x=1", comparator: "x=0", outcome: "y", timing: "Fixed interval for 1 March 2026 adoption", estimand: "Mean difference", design_id: "descriptive_association", exclusions: [] }, basis_refs: ["d1", "f1"] }).entry_ref;
  const frozen = workflow.scopeFor(load(), scope);
  const offer = save("reply_prepared", { responds_to: initial, response: {
    status: "Your requested comparison covers twelve clinics. Their common adoption date remains unconfirmed.",
    questions: [{ question_ref: "q1", text: "Did all twelve clinics adopt on 1 March 2026?", why: "That date determines eligibility for this fixed interval." }],
    next_steps: [{ kind: "action", actor: "consultant", label: "Describe outcomes", scope: "After date confirmation.", scope_ref: scope }] } });
  const action = decision => ({ kind: "specialist", assignment, scope_ref: scope, decision, reason: "Run the original conditional work after supported fulfillment." });
  const waiting = { kind: "lead_only", scope_ref: scope, reason: "Retain the selected work while the adoption date remains unsettled.", question_refs: ["q1"], question_timing: [{ question_ref: "q1", timing: "before_work" }] };
  function record(before, extra = {}) {
    return save("reply_recorded", { prepared: offer.entry_ref, before_user: before, source: { kind: "assistant_recorded", locator: "synthetic:conditional-offer" }, items: [{ kind: "question", label: "Q1", text: "Did all twelve clinics adopt on 1 March 2026?", question_ref: "q1" }, { kind: "option", label: "N1", text: offer.response_markdown.split("[N1] ")[1].trim(), scope_ref: scope }], ...extra }).entry_ref;
  }
  function answerUpdates(source, options = {}) {
    const { question_id, ...body } = records.resolve(load(), "q1").body;
    return [
      { as: "confirmation", kind: "evidence", evidence_kind: "user_statement", source_ref: source, summary: options.contrary ? "All twelve clinics adopted on 1 January 2026." : "The register confirms all twelve clinics adopted on 1 March 2026." },
      { entity: question_id, kind: "question", ...body, status: options.partial ? "open" : "answered", reason: options.partial ? "Only six clinic dates were established." : options.contrary ? "The fixed interval's stated eligibility condition is contradicted." : "The adoption register supports the exact stated eligibility condition.", resolution: { answer_refs: [...body.resolution.answer_refs, "@confirmation"], remaining: options.partial ? ["The other six clinic adoption dates."] : [] } }
    ];
  }
  const resolution = (actual, overrides = {}) => ({ scope_ref: scope, question_ref: "q1@" + originalQuestion.event_ref, answer_ref: "q1", basis_refs: ["@confirmation"], reason: "The sourced adoption dates meet the condition already stated for this same fixed interval; target, method and interpretation are unchanged.", condition: CONDITION, actual_reply: actual, item: "N1", ...overrides });
  function accept(options = {}) {
    const source = user(options.text || (options.answer ? "Yes to N1. I checked the register: all twelve clinics adopted on 1 March 2026." : "Yes to N1 under those conditional terms. I still need to check the register."));
    const actual = record(source, options.recording || {});
    const saved = save("decision", { user_message: source, actual_reply: actual, item: "N1", scope, choice: "accept",
      ...(options.answer ? { updates: answerUpdates(source, options), ...(options.resolve === false ? {} : { scope_resolutions: [resolution(actual, options.resolution || {})] }) } : {}),
      next_action: options.answer && !options.partial && !options.contrary ? action("@entry") : waiting });
    return { source, actual, decision: saved.entry_ref, request: requests.at(-1) };
  }
  function confirm(accepted, options = {}) {
    const source = user(options.text || "The register is now available: every clinic adopted on 1 March 2026. Continue the selected analysis.");
    const saved = save("knowledge", { user_message: source, updates: answerUpdates(source, options),
      ...(options.resolve === false ? {} : { scope_resolutions: [resolution(accepted.actual, options.resolution || {})] }), next_action: action(accepted.decision) });
    return { source, handling: saved.entry_ref, request: requests.at(-1) };
  }
  const start = (accepted, respondsTo = accepted.decision) => save("start-run", { responds_to: respondsTo, scope, decision: accepted.decision });
  return { root, load, save, user, requests, first, initial, originalQuestion, scope, frozen, offer, action, waiting, record, answerUpdates, resolution, accept, confirm, start };
}
const journal = f => fs.readFileSync(path.join(f.root, "journal.jsonl"));
const noRun = f => {
  assert.equal(f.load().state.runs.length, 0);
  assert.equal(fs.existsSync(path.join(f.root, "runs")), false);
};
function savedResolution(f, handling) {
  return f.load().entries.find(entry => entry.id === handling).data.scope_resolutions[0];
}
function assertOriginalAgreement(f, accepted, run) {
  assert.deepEqual(workflow.scopeFor(f.load(), f.scope), f.frozen);
  assert.equal(workflow.permission(f.load(), f.scope).decision_ref, accepted.decision);
  const plan = JSON.parse(fs.readFileSync(path.join(f.root, run.plan_ref), "utf8"));
  assert.equal(plan.scope, f.scope);
  assert.equal(plan.decision, accepted.decision);
  assert.deepEqual(plan.basis_versions, f.frozen.basis_versions);
  assert.deepEqual(plan.authored_plan, workflow.planFor(f.load(), f.frozen));
  assert.ok(plan.scope_resolution_refs.length);
  assert.ok(plan.scope_resolution_basis.some(binding => binding.ref === "q1"));
  assert.ok(plan.scope_resolution_basis.some(binding => binding.ref === "f2"));
  return plan;
}

for (const sameMessage of [true, false]) test("supported offered condition proceeds under original selection " + (sameMessage ? "when selected and answered together" : "after a pause"), t => {
  const f = project(t), accepted = f.accept({ answer: sameMessage });
  let handling = accepted.decision;
  if (!sameMessage) {
    f.save("reply_prepared", { responds_to: handling, next_action: { kind: "wait", reason: "Wait for the register." }, response: {
      status: "You selected the fixed-interval comparison. The clinic adoption dates still need confirmation.",
      explanations: [{ text: "The selected fixed-interval analysis awaits the adoption dates.", basis_refs: ["q1"] }] } });
    assert.throws(() => f.start(accepted), { code: "DIRECTION_CHANGED" });
    noRun(f);
    handling = f.confirm(accepted).handling;
  }
  const resolved = savedResolution(f, handling);
  assert.equal(resolved.scope_ref, f.scope);
  assert.equal(resolved.question_ref, "q1@" + f.originalQuestion.event_ref);
  assert.ok(resolved.basis_versions.some(binding => binding.ref === "q1" && binding.event_ref === handling));
  assert.ok(resolved.basis_versions.some(binding => binding.ref === "f2" && binding.event_ref === handling));
  assert.ok(resolved.basis_versions.some(binding => binding.ref === records.resolve(f.load(), "f2").body.source_ref));
  assert.ok(resolved.offer_binding);
  assert.equal(workflow.permission(f.load(), f.scope).status, "accepted");
  const run = f.start(accepted, handling), committedStart = f.requests.at(-1);
  assertOriginalAgreement(f, accepted, run);
  assert.throws(() => f.start(accepted, handling), { code: "AUTHORIZATION_USED" });
  assert.equal(f.load().state.runs.length, 1);
  const before = journal(f);
  assert.equal(store.submit(f.root, committedStart).replayed, true);
  assert.deepEqual(journal(f), before);
});

for (const answer of ["ambiguous", "contrary"]) test("an accepted conditional selection retains a " + answer + " answer while withholding execution", t => {
  const f = project(t), accepted = f.accept({ answer: true, resolve: false, partial: answer === "ambiguous", contrary: answer === "contrary", text: answer === "ambiguous" ? "Yes to N1. Six clinics adopted on 1 March; I do not know about the others." : "Yes to N1. All clinics adopted on 1 January 2026, not March." });
  assert.equal(f.load().entries.find(entry => entry.id === accepted.decision).data.choice, "accept");
  assert.equal(records.resolve(f.load(), "f2").body.source_ref, accepted.source);
  const resumeUser = f.user("Just go ahead with N1.");
  const resume = f.save("knowledge", { user_message: resumeUser, next_action: f.action(accepted.decision) }).entry_ref;
  assert.throws(() => f.start(accepted, resume), error => ["INVALID_AUTHORIZATION", "QUESTION_BEFORE_WORK"].includes(error.code));
  noRun(f);
});

test("an answered bound question needs the explicit scope-specific fulfillment judgment", t => {
  const f = project(t), accepted = f.accept({ answer: true, resolve: false });
  assert.equal(workflow.permission(f.load(), f.scope).status, "stale");
  assert.throws(() => f.start(accepted), { code: "INVALID_AUTHORIZATION" });
  noRun(f);
});

for (const field of ["condition", "actual_reply", "item"]) test("a frozen-condition resolution cannot omit " + field, t => {
  const f = project(t), accepted = f.accept();
  const source = f.user("The register confirms all twelve clinics adopted on 1 March 2026.");
  const resolution = f.resolution(accepted.actual);
  delete resolution[field];
  const before = journal(f);
  assert.throws(() => f.save("knowledge", { user_message: source, updates: f.answerUpdates(source), scope_resolutions: [resolution], next_action: f.action(accepted.decision) }));
  assert.deepEqual(journal(f), before);
  assert.equal(records.resolve(f.load(), "q1").body.status, "open");
  noRun(f);
});

test("a condition absent from original public scope cannot be supplied retrospectively", t => {
  const f = project(t, { hiddenCondition: true }), accepted = f.accept(), source = f.user("All twelve clinics adopted on 1 March 2026.");
  const before = journal(f);
  assert.throws(() => f.save("knowledge", { user_message: source, updates: f.answerUpdates(source), scope_resolutions: [f.resolution(accepted.actual)], next_action: f.action(accepted.decision) }));
  assert.deepEqual(journal(f), before);
  noRun(f);
});

test("the original unknown and supported answer must belong to the same held question", t => {
  const f = project(t), accepted = f.accept(), source = f.user("All clinics adopted on 1 March 2026.");
  const extra = f.save("knowledge", { user_message: source, updates: [{ kind: "question", origin: "consultant", category: "data_collection", statement: "Is another register available?", status: "answered", reason: "The user supplies the original register.", basis_refs: [source], resolution: { answer_refs: [source], remaining: [] } }], next_action: { kind: "lead_only", reason: "Record a separate question." } }).entry_ref;
  const before = journal(f);
  assert.throws(() => f.save("knowledge", { user_message: source, updates: f.answerUpdates(source), scope_resolutions: [f.resolution(accepted.actual, { answer_ref: "q2@" + extra })], next_action: f.action(accepted.decision) }));
  assert.deepEqual(journal(f), before);
  noRun(f);
});

for (const correction of ["answer-source", "actual-offer", "fulfillment", "original-question", "answered-question", "question-id"]) test("a later correction of " + correction + " blocks dependent run output and finalization", t => {
  const f = project(t), accepted = f.accept({ answer: true }), run = f.start(accepted).entry_ref;
  f.save("write-run-file", { run, path: "config.txt", content: "Synthetic configuration.\n" });
  f.save("write-run-file", { run, path: "notes.txt", content: "Synthetic notes; no estimation.\n" });
  const source = f.user("Correct the earlier record before further analysis.");
  if (correction === "answer-source") f.save("knowledge", { user_message: source, updates: [{ entity: "f2", kind: "evidence", evidence_kind: "user_statement", source_ref: source, summary: "The register was misread: three clinics adopted in January." }], next_action: f.action(accepted.decision) });
  if (correction === "actual-offer") {
    f.save("reply_recorded", { before_user: accepted.source, supersedes_recording_ref: accepted.actual, source: { kind: "assistant_recorded", locator: "synthetic:corrected-incomplete-offer" }, items: [{ kind: "option", label: "N1", text: "Describe the outcomes." }] });
    f.save("knowledge", { user_message: source, next_action: f.action(accepted.decision) });
  }
  if (["fulfillment", "original-question", "answered-question", "question-id"].includes(correction)) {
    const handling = f.save("knowledge", { user_message: source, next_action: f.action(accepted.decision) }).entry_ref;
    const corrected = correction === "original-question" ? "q1@" + f.originalQuestion.event_ref
      : correction === "answered-question" ? "q1@" + records.resolve(f.load(), "q1").event_ref
        : correction === "question-id" ? "q1" : accepted.decision;
    f.save("correction", { responds_to: handling, reason: "The recorded question-to-condition judgment was mistaken and needs reconciliation.", corrects_refs: [corrected], next_action: f.action(accepted.decision) });
  }
  const before = journal(f);
  assert.throws(() => f.save("write-run-file", { run, path: "later.txt", content: "Must not be produced.\n" }), error => ["INVALID_AUTHORIZATION", "QUESTION_BEFORE_WORK"].includes(error.code));
  assert.equal(fs.existsSync(path.join(f.root, "runs", run, "later.txt")), false);
  assert.throws(() => f.save("finalize-run", { run, code_paths: ["config.txt"], output_paths: ["notes.txt"], diagnostic_paths: [], environment: { node: process.version }, deviations: [] }), error => ["INVALID_AUTHORIZATION", "QUESTION_BEFORE_WORK"].includes(error.code));
  assert.deepEqual(journal(f), before);
  f.save("abandon-run", { run, reason: "Resolve the corrected basis before further work." });
  assert.equal(f.load().state.runs[0].phase, "abandoned");
});

for (const target of ["offered-question", "resolution-question"]) test("an exact correction of the " + target + " blocks start after category-only recategorization", t => {
  const f = project(t), accepted = f.accept();
  const { question_id, ...body } = records.resolve(f.load(), "q1").body;
  const recategorized = f.save("knowledge", { updates: [{ entity: question_id, kind: "question", ...body,
    category: "analysis_modeling" }] }).entry_ref;
  f.confirm(accepted, { resolution: { question_ref: "q1@" + recategorized } });
  assert.equal(savedResolution(f, f.load().state.state_meta.last_event_id).question_ref, "q1@" + recategorized);
  const source = f.user("The original recorded question misstated the intended condition; reconcile it before fitting.");
  const handling = f.save("knowledge", { user_message: source, next_action: f.action(accepted.decision) }).entry_ref;
  f.save("correction", { responds_to: handling,
    corrects_refs: ["q1@" + (target === "offered-question" ? f.originalQuestion.event_ref : recategorized)],
    reason: "The question-to-condition judgment needs reconciliation.", next_action: f.action(accepted.decision) });
  assert.equal(workflow.permission(f.load(), f.scope).status, "stale");
  assert.throws(() => f.start(accepted, handling), { code: "INVALID_AUTHORIZATION" });
  noRun(f);
});

test("an exact correction of an unrelated older question version preserves supported fulfillment", t => {
  const f = project(t, { reviseQuestionBeforeScope: true }), accepted = f.accept({ answer: true });
  assert.notEqual(f.initial, f.originalQuestion.event_ref);
  const source = f.user("Correct only the earlier incomplete rationale; the current fixed-interval condition and confirming judgment remain valid.");
  const handling = f.save("knowledge", { user_message: source, next_action: f.action(accepted.decision) }).entry_ref;
  f.save("correction", { responds_to: handling, corrects_refs: ["q1@" + f.initial],
    reason: "Only the superseded pre-scope rationale is corrected.", next_action: f.action(accepted.decision) });
  assert.equal(workflow.permission(f.load(), f.scope).status, "accepted");
  const run = f.start(accepted, handling);
  assertOriginalAgreement(f, accepted, run);
});

test("fulfillment does not exempt another frozen dependency from scientific reconciliation", t => {
  const f = project(t), accepted = f.accept({ answer: true }), source = f.user("The file describes a different clinic cohort than previously recorded.");
  f.save("knowledge", { user_message: source, updates: [{ entity: "f1", kind: "evidence", evidence_kind: "file", source_ref: "source.csv", summary: "The synthetic file belongs to another cohort." }], next_action: f.action(accepted.decision) });
  assert.equal(workflow.permission(f.load(), f.scope).status, "stale");
  assert.throws(() => f.start(accepted, f.load().state.state_meta.last_event_id), { code: "INVALID_AUTHORIZATION" });
  noRun(f);
});

test("a material correction to the selected target remains recorded and restoring its text cannot restore authority", t => {
  const f = project(t), accepted = f.accept({ answer: true });
  const original = records.resolve(f.load(), "d1"), { decision_id, ...originalTarget } = original.body;
  const source = f.user("I need the contrast for the six rural clinics only. Keep the 1 March condition.");
  const revised = f.save("knowledge", { user_message: source, updates: [{
    entity: decision_id, kind: "scientific_decision", decision_kind: "target", status: "current",
    statement: "Describe the contrast for the six rural clinics if all six adopted on 1 March 2026.",
    basis_refs: [source, "q1"]
  }], next_action: { kind: "lead_only", reason: "Reconcile the changed population before offering work." } }).entry_ref;
  const held = f.load();
  assert.equal(records.resolve(held, "d1").event_ref, revised);
  assert.deepEqual(records.resolve(held, "d1").body.basis_refs, [source, "q1"]);
  assert.equal(records.resolve(held, "q1").body.status, "answered");
  assert.equal(held.entries.find(entry => entry.id === accepted.decision).data.choice, "accept");
  assert.deepEqual(workflow.scopeFor(held, f.scope), f.frozen);
  assert.equal(workflow.permission(held, f.scope).status, "stale");
  assert.throws(() => workflow.currentScope(held, f.frozen), { code: "STALE_SCOPE" });
  noRun(f);

  const restore = f.user("Restore the former all-clinic target in the brief.");
  const { kind: decision_kind, ...oldFields } = originalTarget;
  const handling = f.save("knowledge", { user_message: restore, updates: [{
    entity: decision_id, kind: "scientific_decision", decision_kind, ...oldFields
  }], next_action: f.action(accepted.decision) }).entry_ref;
  const restored = f.load();
  assert.deepEqual(records.resolve(restored, "d1").body, original.body);
  assert.notEqual(records.resolve(restored, "d1").event_ref, original.event_ref);
  assert.equal(workflow.permission(restored, f.scope).status, "stale");
  assert.throws(() => f.start(accepted, handling), { code: "INVALID_AUTHORIZATION" });
  noRun(f);
  assert.equal(store.verify(f.root).ok, true);
});
