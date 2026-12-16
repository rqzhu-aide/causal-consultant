"use strict";
// Synthetic scope records only; no provider or statistical fit is invoked.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const store = require("../scripts/lib/v8/store.cjs"), records = require("../scripts/lib/v8/records.cjs");
const workflow = require("../scripts/lib/v8/workflow.cjs");
const assignment = { specialist_id: "design_worker", operation: "execution", design_id: "descriptive_association" };

function project(t) {
  const base = fs.realpathSync.native(os.tmpdir()), root = fs.mkdtempSync(path.join(base, "cc-v8-ambiguous-"));
  t.after(() => {
    const resolved = fs.realpathSync.native(root);
    assert.equal(path.dirname(resolved), base);
    assert.ok(path.basename(resolved).startsWith("cc-v8-ambiguous-"));
    fs.rmSync(resolved, { recursive: true, force: true });
  });
  store.init(root, { case: "ambiguous-prerequisite" });
  const load = () => store.read(root);
  const save = (op, content) => store.submit(root, { at: store.token(load()), op, ...content });
  const user = text => save("user_message", { text, source: "synthetic:user", complete: true }).entry_ref;
  fs.writeFileSync(path.join(root, "source.csv"), "x,y\n0,1\n1,2\n");
  function action(scope, decision) { return { kind: "specialist", assignment, scope_ref: scope, decision, reason: "Continue selected work." }; }
  function accept(outcome, options = {}) {
    const source = user("Describe the supplied " + outcome + " values.");
    const handling = save("knowledge", { user_message: source, updates: [
      { as: "target", kind: "scientific_decision", decision_kind: "target", statement: "Describe " + outcome + ".", status: "current", basis_refs: [source] },
      ...(load().state.evidence.length ? [] : [
        { kind: "evidence", evidence_kind: "file", source_ref: "source.csv", summary: "Two synthetic rows." },
        { kind: "evidence", evidence_kind: "user_statement", source_ref: source, summary: "The outcome is the 12-month visit." }
      ])
    ], next_action: { kind: "lead_only", reason: "Offer bounded work." } });
    const scope = save("scope", { action: "analysis", assignment,
      terms: { target: "Describe " + outcome + ".", population: "Supplied rows.", evidence: "source.csv.", approach: "Mean difference.", checks: [], outputs: "Notes.", claim_boundary: "Association only." },
      execution: { inputs: [{ source_ref: "f1", path: "source.csv" }], treatment: "x=1", comparator: "x=0", outcome, timing: "Recorded visit", estimand: "Difference", design_id: "descriptive_association", exclusions: [] },
      basis_refs: [handling.authoring_refs.target, "f1", ...(outcome === "y" ? ["f2"] : [])] }).entry_ref;
    const offer = save("reply_prepared", { responds_to: handling.entry_ref, response: {
      status: "You asked for a description of the recorded " + outcome + " values in the supplied rows.",
      next_steps: [{ kind: "action", actor: "consultant", label: "Describe values", scope: "Proceed.", scope_ref: scope }] } });
    const selected = user("Yes to N1 under those terms.");
    const actual = save("reply_recorded", { prepared: offer.entry_ref, before_user: selected, source: { kind: "assistant_recorded", locator: "synthetic:offer" },
      items: [{ kind: "option", label: "N1", text: offer.response_markdown.split("[N1] ")[1].trim(), scope_ref: scope }] }).entry_ref;
    const decision = save("decision", { user_message: selected, actual_reply: actual, item: "N1", scope, choice: "accept",
      ...(options.legacyHold ? { updates: [{ kind: "question", origin: "consultant", category: "measurement_quality", statement: "Which visit defines y?", status: "open", basis_refs: [selected] }] } : {}),
      next_action: options.legacyHold ? { kind: "lead_only", question_refs: ["q1"], question_timing: "before_work" } : action(scope, "@entry") }).entry_ref;
    function resume() {
      return save("knowledge", { user_message: user("Continue the accepted " + outcome + " description."), next_action: action(scope, decision) }).entry_ref;
    }
    return { scope, decision, resume, action: () => action(scope, decision), start: () => save("start-run", { responds_to: resume(), scope, decision }) };
  }
  return { root, load, save, user, accept };
}

for (const scalar of [true, false]) test("ambiguous older " + (scalar ? "scalar" : "named") + " hold requires scoped recovery", t => {
  const f = project(t), original = f.accept("y"), independent = f.accept("x");
  const source = f.user("Establish which visit defines y before the original description.");
  const action = { kind: "lead_only", question_refs: ["q1"], question_timing: scalar ? "before_work" : [{ question_ref: "q1", timing: "before_work" }] };
  const held = f.save("knowledge", { user_message: source, updates: [{ kind: "question", origin: "consultant", category: "measurement_quality", statement: "Which visit defines y?", status: "open", basis_refs: [source] }], next_action: action }).entry_ref;
  const before = fs.readFileSync(path.join(f.root, "journal.jsonl"));
  for (const scope of [original.scope, independent.scope]) {
    const hold = workflow.scopePrerequisites(f.load(), scope)[0];
    assert.equal(hold.hold_ref, held);
    assert.equal(hold.scope_ambiguous, true);
    assert.deepEqual(hold.candidate_scope_refs, [original.scope, independent.scope]);
  }
  assert.deepEqual(fs.readFileSync(path.join(f.root, "journal.jsonl")), before);
  assert.throws(() => original.start(), { code: "QUESTION_BEFORE_WORK" });
  const auditSource = f.user("Independently count source rows.");
  const audit = { specialist_id: "data_audit", operation: "review" };
  const handled = f.save("knowledge", { user_message: auditSource, next_action: { kind: "specialist", assignment: audit, reason: "Count rows independently." } }).entry_ref;
  f.save("review", { responds_to: handled, assignment: audit, summary: "Two rows.", question_addressed: "How many rows?", work_performed: ["Counted rows."], findings: ["Two rows."], limitations: ["No visit interpretation."], work_refs: [] });
  const recovered = f.save("knowledge", { user_message: f.user("The visit question applies only to the accepted y description."), next_action: { kind: "lead_only" } }).entry_ref;
  f.save("correction", { responds_to: recovered, reason: "Recover the scope from the original source.", corrects_refs: [held], next_action: { ...action, scope_ref: original.scope } });
  assert.deepEqual(workflow.scopePrerequisites(f.load(), independent.scope), []);
  assert.equal(workflow.scopePrerequisites(f.load(), original.scope)[0].question_ref, "q1");
  const run = independent.start().entry_ref;
  assert.equal(f.load().state.runs[0].scope, independent.scope);
  f.save("abandon-run", { run, reason: "Synthetic positive control complete." });
  assert.throws(() => original.start(), { code: "QUESTION_BEFORE_WORK" });
});

test("an older hold in the acceptance entry uses that decision's scope", t => {
  const f = project(t), selected = f.accept("y", { legacyHold: true });
  const hold = workflow.scopePrerequisites(f.load(), selected.scope)[0];
  assert.equal(hold.hold_ref, selected.decision);
  assert.equal(hold.scope_ambiguous, undefined);
  assert.throws(() => selected.start(), { code: "QUESTION_BEFORE_WORK" });
});

for (const replacement of ["f2", "exact-current", "exact-older"]) test("historical " + replacement + " replacement survives later revision of its replacement", t => {
  const f = project(t);
  if (replacement === "exact-older") {
    // Create a newer definition before the scope binds the source.
    const early = f.user("The y outcome is a 12-month visit.");
    f.save("knowledge", { user_message: early, updates: [
      { kind: "evidence", evidence_kind: "file", source_ref: "source.csv", summary: "Two synthetic rows." },
      { kind: "evidence", evidence_kind: "user_statement", source_ref: early, summary: "The outcome is the 12-month visit." }
    ] });
    f.save("knowledge", { updates: [{ entity: "f2", kind: "evidence", evidence_kind: "user_statement", source_ref: early, summary: "The user reports the 12-month visit; independently unverified." }] });
  }
  const selected = f.accept("y"), binding = workflow.scopeFor(f.load(), selected.scope).basis_versions.find(value => value.ref === "f2");
  const oldest = f.load().entries.flatMap(records.definitions).find(value => value.ref === "f2");
  const source = f.user("Correct the earlier outcome account.");
  f.save("knowledge", { user_message: source, updates: [{ kind: "evidence", evidence_kind: "user_statement", source_ref: source, summary: "Corrected account.",
    supersedes: replacement === "f2" ? "f2" : "f2@" + (replacement === "exact-older" ? oldest.event_ref : binding.event_ref) }] });
  f.save("knowledge", { updates: [{ entity: "f3", kind: "evidence", evidence_kind: "user_statement", source_ref: source, summary: "Revised wording of the corrected account." }] });
  assert.equal(workflow.permission(f.load(), selected.scope).status, replacement === "exact-older" ? "accepted" : "stale");
  if (replacement === "exact-older") {
    const run = selected.start().entry_ref;
    f.save("abandon-run", { run, reason: "Synthetic historical-version control complete." });
  } else assert.throws(() => selected.start(), { code: "INVALID_AUTHORIZATION" });
});

for (const replace of [false, true]) test("completion cannot invalidate its governing evidence through its own " + (replace ? "replacement" : "update"), t => {
  const f = project(t), selected = f.accept("y"), run = selected.start().entry_ref;
  f.save("write-run-file", { run, path: "config.txt", content: "Synthetic configuration.\n" });
  f.save("write-run-file", { run, path: "notes.txt", content: "Synthetic notes; no estimate.\n" });
  const source = f.user("Correction: y records 30-day follow-up, not 12 months.");
  f.save("knowledge", { user_message: source, next_action: selected.action() });
  const before = fs.readFileSync(path.join(f.root, "journal.jsonl"));
  assert.throws(() => f.save("finalize-run", { run, code_paths: ["config.txt"], output_paths: ["notes.txt"], diagnostic_paths: [], environment: { node: process.version }, deviations: [],
    updates: [{ ...(replace ? { supersedes: "f2" } : { entity: "f2" }), kind: "evidence", evidence_kind: "user_statement", source_ref: source, summary: "The outcome is the 30-day visit." }] }), { code: "INVALID_AUTHORIZATION" });
  assert.equal(fs.existsSync(path.join(f.root, "runs", run, "manifest.json")), false);
  assert.equal(f.load().state.runs[0].phase, "started");
  assert.deepEqual(fs.readFileSync(path.join(f.root, "journal.jsonl")), before);
  f.save("abandon-run", { run, reason: "Keep correction for scientific reconciliation.", updates: [{ entity: "f2", kind: "evidence", evidence_kind: "user_statement", source_ref: source, summary: "The outcome is the 30-day visit." }] });
  assert.equal(f.load().state.runs[0].phase, "abandoned");
});

test("completion binds a prerequisite resolved after the original run started", t => {
  const f = project(t), selected = f.accept("y"), started = selected.start(), run = started.entry_ref;
  const planBefore = fs.readFileSync(path.join(f.root, started.plan_ref));
  assert.equal(JSON.parse(planBefore).scope_resolution_refs, undefined);
  f.save("write-run-file", { run, path: "config.txt", content: "Synthetic configuration.\n" });
  f.save("write-run-file", { run, path: "notes.txt", content: "Synthetic notes; no estimate.\n" });
  const heldSource = f.user("Establish which visit defines y before continuing.");
  const held = f.save("knowledge", { user_message: heldSource, updates: [{ kind: "question", origin: "consultant", category: "measurement_quality", statement: "Which visit defines y?", status: "open", basis_refs: [heldSource] }],
    next_action: { kind: "lead_only", scope_ref: selected.scope, question_timing: [{ question_ref: "q1", timing: "before_work" }] } }).entry_ref;
  const answeredSource = f.user("The owner confirms y includes only the intended 12-month visit.");
  const { question_id, ...body } = records.resolve(f.load(), "q1").body;
  const resolved = f.save("knowledge", { user_message: answeredSource,
    updates: [{ entity: question_id, kind: "question", ...body, status: "answered", reason: "The original visit definition is confirmed.", resolution: { answer_refs: [answeredSource], remaining: [] } }],
    scope_resolutions: [{ scope_ref: selected.scope, question_ref: "q1@" + held, answer_ref: "q1", basis_refs: [answeredSource], reason: "The intended visit is confirmed, so the same accepted description can continue." }], next_action: selected.action() }).entry_ref;
  const completed = f.save("finalize-run", { run, code_paths: ["config.txt"], output_paths: ["notes.txt"], diagnostic_paths: [], environment: { node: process.version }, deviations: [] });
  const manifest = JSON.parse(fs.readFileSync(path.join(f.root, completed.manifest_ref)));
  assert.deepEqual(manifest.scope_resolution_refs, [resolved]);
  assert.ok(manifest.scope_resolution_basis.some(binding => binding.ref === "q1" && binding.event_ref === resolved));
  assert.ok(manifest.scope_resolution_basis.some(binding => binding.ref === answeredSource));
  assert.deepEqual(fs.readFileSync(path.join(f.root, started.plan_ref)), planBefore);
});
