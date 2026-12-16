"use strict";
// Synthetic persisted records, adapted from the Fable memory probes. No model or estimator runs.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const store = require("../scripts/lib/v8/store.cjs"), records = require("../scripts/lib/v8/records.cjs");
const workflow = require("../scripts/lib/v8/workflow.cjs"), views = require("../scripts/lib/v8/views.cjs");
const assignment = { specialist_id: "design_worker", operation: "execution", design_id: "descriptive_association" };
const auditAssignment = { specialist_id: "data_audit", operation: "review" };

function project(t, options = {}) {
  const base = fs.realpathSync.native(os.tmpdir()), root = fs.mkdtempSync(path.join(base, "cc-v8-prerequisite-"));
  t.after(() => {
    const resolved = fs.realpathSync.native(root);
    assert.equal(path.dirname(resolved), base);
    assert.ok(path.basename(resolved).startsWith("cc-v8-prerequisite-"));
    fs.rmSync(resolved, { recursive: true, force: true });
  });
  store.init(root, { case: "scope-prerequisites" });
  const load = () => store.read(root), requests = [];
  const save = (op, content) => {
    const request = { at: store.token(load()), op, ...content };
    requests.push(request);
    return store.submit(root, request);
  };
  const user = text => save("user_message", { text, source: "synthetic:user", complete: true }).entry_ref;
  const first = user("Describe the supplied cohort's 12-month outcome contrast. The y column records 12-month follow-up.");
  fs.writeFileSync(path.join(root, "source.csv"), "x,y\n0,1\n1,2\n");
  const initial = save("knowledge", { user_message: first, updates: [
    { kind: "evidence", evidence_kind: "file", source_ref: "source.csv", summary: "Two synthetic outcome rows." },
    { kind: "evidence", evidence_kind: "user_statement", source_ref: first, summary: "The y column records 12-month follow-up." },
    ...(options.question ? [{ as: "horizon", kind: "question", origin: "consultant", category: "study_goal", statement: "What follow-up horizon defines y?", status: "answered", reason: "The user states that y is the 12-month outcome.", basis_refs: [first], resolution: { answer_refs: [first], remaining: [] } }] : []),
    { kind: "scientific_decision", decision_kind: "target", statement: "Describe the 12-month outcome contrast.", status: "current", basis_refs: [first, "f2", ...(options.question ? ["@horizon"] : [])] }
  ], next_action: { kind: "lead_only", reason: "Offer bounded work." } }).entry_ref;
  if (options.reviseEvidence) save("knowledge", { updates: [{ entity: "f2", kind: "evidence", evidence_kind: "user_statement", source_ref: first,
    summary: "The y column records 12-month follow-up.", limitations: ["User-reported; not independently verified."] }] });
  const evidence = records.resolve(load(), "f2");
  const scope = save("scope", { action: "analysis", assignment,
    terms: { target: "Mean 12-month contrast.", population: "Supplied cohort.", evidence: "source.csv.", approach: "Mean difference.", checks: [], outputs: "Notes.", claim_boundary: "Association only." },
    execution: { inputs: [{ source_ref: "f1", path: "source.csv" }], treatment: "x=1", comparator: "x=0", outcome: "y", timing: "12 months", estimand: "Mean difference", design_id: "descriptive_association", exclusions: [] }, basis_refs: ["d1", "f1", "f2", ...(options.directQuestion ? ["q1"] : [])] }).entry_ref;
  const frozen = workflow.scopeFor(load(), scope);
  const offer = save("reply_prepared", { responds_to: initial, response: {
    status: "You reported that the y column records 12-month follow-up and asked for a contrast in the supplied cohort.",
    next_steps: [{ kind: "action", actor: "consultant", label: "Describe outcomes", scope: "Proceed under these terms.", scope_ref: scope }] } });
  const acceptedUser = user("Yes, run N1 under those terms.");
  const actual = save("reply_recorded", { prepared: offer.entry_ref, before_user: acceptedUser,
    source: { kind: "assistant_recorded", locator: "synthetic:offer" }, items: [{ kind: "option", label: "N1", text: offer.response_markdown.split("[N1] ")[1].trim(), scope_ref: scope }] }).entry_ref;
  const action = (decision, selectedScope = scope) => ({ kind: "specialist", assignment, scope_ref: selectedScope, decision, reason: "Continue accepted work." });
  const decision = save("decision", { user_message: acceptedUser, actual_reply: actual, item: "N1", scope, choice: "accept", next_action: action("@entry") }).entry_ref;
  const start = (respondsTo = decision) => save("start-run", { responds_to: respondsTo, scope, decision });
  const resume = () => {
    const source = user("Go ahead with the original accepted analysis.");
    return save("knowledge", { user_message: source, next_action: action(decision) }).entry_ref;
  };
  return { root, load, save, user, requests, first, initial, evidence, scope, frozen, decision, actual, action, start, resume };
}
const bytes = f => fs.readFileSync(path.join(f.root, "journal.jsonl"));
const briefItems = f => views.build(f.load()).sections.flatMap(section => section.items);
function replaceQuestion(f, overrides, extra = {}) {
  const { question_id, ...body } = records.resolve(f.load(), "q1").body;
  return f.save("knowledge", { updates: [{ entity: question_id, kind: "question", ...body, ...overrides }], ...extra }).entry_ref;
}
function hold(f, options = {}) {
  const source = options.source || f.user("Before the original fit, establish which visits were included in y. Do not fit until that is known.");
  const questionRef = f.load().state.questions.length ? "q2" : "q1";
  const action = { kind: "lead_only", ...(options.scoped === false ? {} : { scope_ref: f.scope }), reason: "Visit inclusion holds the original analysis.", question_refs: [questionRef], question_timing: [{ question_ref: questionRef, timing: "before_work" }] };
  const handling = f.save("knowledge", { user_message: source, updates: [{ kind: "question", origin: "consultant", category: "measurement_quality", statement: "Which visits were included in y?", status: "open", reason: "Visit inclusion is unknown.", basis_refs: [source], resolution: { answer_refs: [], remaining: ["Which visits were included in y."] } }], next_action: action }).entry_ref;
  return { source, handling, questionRef, action };
}
function unrelatedReview(f) {
  const source = f.user("Independently inspect the number of source rows, then wait.");
  const handling = f.save("knowledge", { user_message: source, next_action: { kind: "specialist", assignment: auditAssignment, reason: "Count rows independently of the held outcome fit." } }).entry_ref;
  const review = f.save("review", { responds_to: handling, assignment: auditAssignment, summary: "Two synthetic data rows.", question_addressed: "How many rows are supplied?", work_performed: ["Counted synthetic rows."], findings: ["Two rows."], limitations: ["No visit-set conclusion or estimate."], work_refs: [] }).entry_ref;
  f.save("reply_prepared", { responds_to: handling, next_action: { kind: "wait", reason: "Return control after inspection." }, response: {
    status: "I counted the source rows separately from the outcome analysis on hold.",
    findings: { summary: "Two rows are supplied.", diagnostics: [], limitations: ["Visit inclusion remains unknown."], work_refs: [review] } } });
  return { handling, review };
}
function replacement(f, mode) {
  const source = f.user(mode === "exact-older" ? "Correct only the earliest unqualified source description; the current 12-month description is unchanged." : "Correction: y records 30-day follow-up. This file has no 12-month outcome.");
  return f.save("knowledge", { user_message: source, updates: [{ kind: "evidence", evidence_kind: "user_statement", source_ref: source,
    summary: mode === "exact-older" ? "The earliest unqualified description is replaced; the current 12-month account is unchanged." : "The supplied outcome records 30-day follow-up.",
    supersedes: mode === "bare" ? "f2" : "f2@" + (mode === "exact-older" ? f.initial : f.evidence.event_ref) }], next_action: f.action(f.decision) }).entry_ref;
}
function assertNoRuns(f) {
  assert.equal(f.load().state.runs.length, 0);
  assert.equal(fs.existsSync(path.join(f.root, "runs")), false);
}
function acceptIndependentScope(f) {
  const source = f.user("Separately describe the recorded x values, without interpreting y or its visit set.");
  const target = f.save("knowledge", { user_message: source, updates: [{ as: "independent", kind: "scientific_decision", decision_kind: "target", statement: "Describe the supplied x values only.", status: "current", basis_refs: [source] }], next_action: { kind: "lead_only", reason: "Offer independent work." } });
  const original = f.frozen, scope = f.save("scope", { action: "analysis", assignment,
    terms: { ...original.terms, target: "Describe x values only.", claim_boundary: "No outcome or visit interpretation." },
    execution: { ...original.execution, outcome: "x", timing: "As recorded" }, basis_refs: [target.authoring_refs.independent, "f1"] }).entry_ref;
  const offer = f.save("reply_prepared", { responds_to: target.entry_ref, response: {
    status: "You narrowed this separate description to the recorded x values.",
    next_steps: [{ kind: "action", actor: "consultant", label: "Describe x", scope: "Use the independent supplied variable.", scope_ref: scope }] } });
  const acceptedUser = f.user("Yes to this separate N1 describing x only.");
  const actual = f.save("reply_recorded", { prepared: offer.entry_ref, before_user: acceptedUser, source: { kind: "assistant_recorded", locator: "synthetic:independent-offer" }, items: [{ kind: "option", label: "N1", text: offer.response_markdown.split("[N1] ")[1].trim(), scope_ref: scope }] }).entry_ref;
  const decision = f.save("decision", { user_message: acceptedUser, actual_reply: actual, item: "N1", scope, choice: "accept", next_action: f.action("@entry", scope) }).entry_ref;
  return { scope, decision, start: () => f.save("start-run", { responds_to: decision, scope, decision }) };
}

for (const mode of ["bare", "exact-current", "exact-older"]) test("replacement of " + mode + " evidence distinguishes governing and historical versions", t => {
  const f = project(t, { reviseEvidence: mode === "exact-older" }), corrected = replacement(f, mode);
  const permission = workflow.permission(f.load(), f.scope);
  assert.equal(permission.decision_ref, f.decision);
  assert.deepEqual(workflow.scopeFor(f.load(), f.scope), f.frozen);
  if (mode === "exact-older") {
    assert.equal(permission.status, "accepted");
    const run = f.start(corrected), plan = JSON.parse(fs.readFileSync(path.join(f.root, run.plan_ref), "utf8"));
    assert.equal(plan.decision, f.decision);
    assert.deepEqual(plan.basis_versions, f.frozen.basis_versions);
  } else {
    assert.equal(permission.status, "stale");
    assert.throws(() => f.start(corrected), { code: "INVALID_AUTHORIZATION" });
    assertNoRuns(f);
  }
});

for (const directQuestion of [false, true]) test("uninterrupted category-only edits preserve " + (directQuestion ? "direct" : "transitive") + " question consent and frozen basis", t => {
  const f = project(t, { question: true, directQuestion });
  assert.ok(f.frozen.basis_versions.some(binding => binding.ref === "q1"));
  const original = records.resolve(f.load(), "q1");
  replaceQuestion(f, { category: "measurement_quality" });
  replaceQuestion(f, { category: "interpretation_alternatives" });
  assert.equal(workflow.permission(f.load(), f.scope).status, "accepted");
  assert.deepEqual(records.resolve(f.load(), "q1@" + original.event_ref), original);
  const run = f.start(), plan = JSON.parse(fs.readFileSync(path.join(f.root, run.plan_ref), "utf8"));
  assert.equal(plan.decision, f.decision);
  assert.deepEqual(plan.basis_versions, f.frozen.basis_versions);
  assert.deepEqual(workflow.scopeFor(f.load(), f.scope), f.frozen);
});

for (const field of ["statement", "reason", "status", "resolution"]) test("a substantive " + field + " edit and reversion do not become a category-only chain", t => {
  const f = project(t, { question: true }), original = records.resolve(f.load(), "q1").body;
  const changed = { statement: "What follow-up horizon defines a different outcome?", reason: "The source no longer establishes the horizon.", status: "retired", resolution: { answer_refs: [f.first, f.decision], remaining: [] } };
  if (field === "statement") {
    const { question_id, ...body } = original;
    f.save("correction", { reason: "Correct a synthetic recording error.", corrects_refs: ["q1"], updates: [{ entity: question_id, kind: "question", ...body, statement: changed.statement }] });
    f.save("correction", { reason: "Restore the question against its original retained source.", corrects_refs: ["q1"], updates: [{ entity: question_id, kind: "question", ...body, category: "analysis_modeling" }] });
  } else {
    replaceQuestion(f, { [field]: changed[field], category: "measurement_quality" });
    if (["resolution", "status"].includes(field)) {
      const { question_id, ...body } = original;
      f.save("correction", { reason: "Remove the synthetic incorrectly mapped answer source.", corrects_refs: ["q1"], updates: [{ entity: question_id, kind: "question", ...body, category: "analysis_modeling" }] });
    } else replaceQuestion(f, { [field]: original[field], category: "analysis_modeling" });
  }
  assert.equal(workflow.permission(f.load(), f.scope).status, "stale");
  assert.throws(() => f.start(), { code: "INVALID_AUTHORIZATION" });
  assertNoRuns(f);
});

for (const scoped of [true, false]) test((scoped ? "explicit" : "unambiguous older") + " scope hold survives an unrelated review and wait", t => {
  const f = project(t), held = hold(f, { scoped });
  unrelatedReview(f);
  const before = bytes(f), items = briefItems(f);
  assert.equal(workflow.permission(f.load(), f.scope).status, "accepted");
  assert.ok(items.some(item => item.kind === "question" && item.ref.startsWith(held.questionRef + "@")));
  const permission = items.find(item => item.kind === "permission" && item.scope_ref === f.scope);
  assert.equal(permission.target, f.frozen.terms.target);
  assert.equal(permission.claim_boundary, f.frozen.terms.claim_boundary);
  assert.ok(permission.outstanding_questions.some(item => item.question_ref === held.questionRef && item.hold_ref === held.handling));
  assert.deepEqual(bytes(f), before, "Reading a historical hold does not rewrite the journal.");
  assert.throws(() => f.start(f.resume()), { code: "QUESTION_BEFORE_WORK" });
  assertNoRuns(f);
  assert.deepEqual(workflow.scopeFor(f.load(), f.scope), f.frozen);
});

test("a scope-specific hold leaves an independently accepted analysis free to proceed", t => {
  const f = project(t), held = hold(f), independent = acceptIndependentScope(f);
  assert.equal(workflow.permission(f.load(), f.scope).status, "accepted");
  assert.equal(workflow.permission(f.load(), independent.scope).status, "accepted");
  assert.equal(workflow.scopePrerequisites(f.load(), f.scope)[0].question_ref, held.questionRef);
  assert.deepEqual(workflow.scopePrerequisites(f.load(), independent.scope), []);
  const run = independent.start().entry_ref;
  assert.equal(f.load().state.runs[0].scope, independent.scope);
  f.save("abandon-run", { run, reason: "Synthetic positive control complete." });
  assert.throws(() => f.start(f.resume()), { code: "QUESTION_BEFORE_WORK" });
  assert.equal(f.load().state.runs.length, 1);
});

test("a supported later hold resolution survives a delayed save from the earlier holding turn", t => {
  const f = project(t), held = hold(f), question = records.resolve(f.load(), held.questionRef);
  unrelatedReview(f);
  const source = f.user("The owner confirms y includes only the intended 12-month visit. Continue the selected analysis.");
  const { question_id, ...body } = question.body;
  const resolved = f.save("knowledge", { user_message: source, updates: [{ entity: question_id, kind: "question", ...body, status: "answered", reason: "The owner establishes the original intended visit set.", resolution: { answer_refs: [source], remaining: [] } }],
    scope_resolutions: [{ scope_ref: f.scope, question_ref: question.ref + "@" + question.event_ref, answer_ref: question.ref, basis_refs: [source], reason: "The answer confirms the original accepted visit definition, so the same contrast can proceed." }], next_action: f.action(f.decision) }).entry_ref;
  assert.deepEqual(workflow.scopePrerequisites(f.load(), f.scope), []);
  f.save("knowledge", { user_message: held.source, next_action: held.action });
  assert.equal(workflow.latestDirection(f.load()).ref, resolved);
  assert.deepEqual(workflow.scopePrerequisites(f.load(), f.scope), []);
  const run = f.start(resolved);
  const plan = JSON.parse(fs.readFileSync(path.join(f.root, run.plan_ref), "utf8"));
  assert.equal(plan.decision, f.decision);
  assert.deepEqual(plan.basis_versions, f.frozen.basis_versions);
  assert.deepEqual(plan.scope_resolution_refs, [resolved]);
  assert.ok(plan.scope_resolution_basis.some(binding => binding.ref === held.questionRef && binding.event_ref === resolved));
  assert.ok(plan.scope_resolution_basis.some(binding => binding.ref === source));
  assert.deepEqual(workflow.scopeFor(f.load(), f.scope), f.frozen);
});

for (const disposition of ["open", "answered", "retired"]) test(disposition + " question alone cannot release its scientific hold", t => {
  const f = project(t), held = hold(f);
  const source = f.user(disposition === "retired" ? "The owner cannot establish the visit list. Stop asking; it remains unknown." : "The owner confirms one part; other visits remain uncertain.");
  replaceQuestion(f, { status: disposition, reason: disposition === "answered" ? "The supplied answer contradicts the intended visit set." : "The remaining visit inclusion is unresolved.", resolution: { answer_refs: [source], remaining: disposition === "answered" ? [] : ["Whether other visits were included."] } }, { user_message: source, next_action: held.action });
  unrelatedReview(f);
  assert.throws(() => f.start(f.resume()), { code: "QUESTION_BEFORE_WORK" });
  assertNoRuns(f);
});

for (const phase of ["failed", "abandoned"]) test("a hold blocks continuation but permits " + phase + " cleanup and exact retries", t => {
  const f = project(t), run = f.start().entry_ref, committedRequest = f.requests.at(-1);
  f.save("write-run-file", { run, path: "config.txt", content: "Synthetic configuration.\n" });
  f.save("write-run-file", { run, path: "notes.txt", content: "Synthetic output; no estimate.\n" });
  const held = hold(f);
  unrelatedReview(f);
  const resumed = f.resume();
  assert.throws(() => f.save("write-run-file", { run, path: "later.txt", content: "Must not be produced.\n" }), { code: "QUESTION_BEFORE_WORK" });
  assert.equal(fs.existsSync(path.join(f.root, "runs", run, "later.txt")), false);
  assert.throws(() => f.save("finalize-run", { run, code_paths: ["config.txt"], output_paths: ["notes.txt"], diagnostic_paths: [], environment: { node: process.version }, deviations: [] }), { code: "QUESTION_BEFORE_WORK" });
  const before = bytes(f), retry = store.submit(f.root, committedRequest);
  assert.equal(retry.committed, true);
  assert.equal(retry.replayed, true);
  assert.equal(f.save("write-run-file", { run, path: "notes.txt", content: "Synthetic output; no estimate.\n" }).replayed, true);
  assert.deepEqual(bytes(f), before, "An exact committed retry remains recoverable while held.");
  f.save(phase === "failed" ? "fail-run" : "abandon-run", { run, reason: "Preserve the unresolved visit-set hold." });
  assert.equal(f.load().state.runs[0].phase, phase);
  assert.equal(workflow.permission(f.load(), f.scope).decision_ref, f.decision);
  assert.equal(workflow.latestDirection(f.load()).ref, resumed);
  assert.ok(held.questionRef);
});

test("an exact correction blocks further output and finalization of an already running obsolete fit", t => {
  const f = project(t), run = f.start().entry_ref;
  f.save("write-run-file", { run, path: "config.txt", content: "Original configuration.\n" });
  f.save("write-run-file", { run, path: "notes.txt", content: "Original synthetic output.\n" });
  replacement(f, "exact-current");
  assert.throws(() => f.save("write-run-file", { run, path: "obsolete.txt", content: "Must not be produced.\n" }), { code: "INVALID_AUTHORIZATION" });
  assert.equal(fs.existsSync(path.join(f.root, "runs", run, "obsolete.txt")), false);
  assert.throws(() => f.save("finalize-run", { run, code_paths: ["config.txt"], output_paths: ["notes.txt"], diagnostic_paths: [], environment: { node: process.version }, deviations: [] }), { code: "INVALID_AUTHORIZATION" });
  f.save("abandon-run", { run, reason: "The original follow-up horizon was corrected." });
  assert.equal(f.load().state.runs[0].phase, "abandoned");
});
