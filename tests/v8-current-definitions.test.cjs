"use strict";
// Synthetic persisted journals exercise reading and adoption context, not model behavior.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const store = require("../scripts/lib/v8/store.cjs"), records = require("../scripts/lib/v8/records.cjs");
const views = require("../scripts/lib/v8/views.cjs"), workflow = require("../scripts/lib/v8/workflow.cjs");
const { canonical, sha256 } = require("../scripts/lib/files.cjs");
const assignment = { specialist_id: "design_worker", operation: "execution", design_id: "descriptive_association" };
const audit = { specialist_id: "data_audit", operation: "review" };

function project(t) {
  const base = fs.realpathSync.native(os.tmpdir()), root = fs.mkdtempSync(path.join(base, "cc-v8-definitions-"));
  t.after(() => {
    const resolved = fs.realpathSync.native(root);
    assert.equal(path.dirname(resolved), base);
    assert.ok(path.basename(resolved).startsWith("cc-v8-definitions-"));
    fs.rmSync(resolved, { recursive: true, force: true });
  });
  store.init(root, { case: "current-definitions" });
  const load = () => store.read(root);
  const save = (op, content) => store.submit(root, { at: store.token(load()), op, ...content });
  const user = text => save("user_message", { text, source: "synthetic:user", complete: true }).entry_ref;
  return { root, load, save, user };
}
const question = (source, statement, extra = {}) => ({ kind: "question", origin: "user", category: "study_goal",
  statement, status: "open", basis_refs: [source], ...extra });
const route = (target, extra = {}) => ({ kind: "route", target, approach: "Synthetic bounded description.", status: "preferred",
  reason: "Evaluation is pending.", data_requirements: ["Retain the original measurement definition."],
  claim_boundary: "Conditional description only.", unmet_requirements: ["Independent evaluation."],
  reopen_or_promote_when: "When the relevant evaluation is available.", ...extra });
const target = (source, statement, extra = {}) => ({ kind: "scientific_decision", decision_kind: "target", statement,
  status: "current", basis_refs: [source], ...extra });
const definitions = context => new Map(context.current_definitions.map(item => [item.entity, item]));
const reasons = item => item.reasons.map(reason => reason.kind);
const savedUpdate = (loaded, ref) => {
  const resolved = records.resolve(loaded, ref);
  return loaded.entries.find(entry => entry.id === resolved.event_ref).data.updates.find(update => update.entity === resolved.ref);
};
const bytes = f => Object.fromEntries(["journal.jsonl", "project.yaml", "case-brief.md", "index.html"]
  .map(name => [name, fs.readFileSync(path.join(f.root, name))]));
function review(f, source, updates = []) {
  const handling = f.save("knowledge", { user_message: source, updates,
    next_action: { kind: "specialist", assignment: audit, reason: "Inspect the independent source." } }).entry_ref;
  const ref = f.save("review", { responds_to: handling, assignment: audit, summary: "The independent source is retained.",
    question_addressed: "What does the source establish?", work_performed: ["Inspected synthetic source."],
    findings: ["The source is retained."], limitations: ["No target estimate."], work_refs: [] }).entry_ref;
  return { handling, ref };
}
function completedRun(f, source, userQuestions = [], additionalBasis = []) {
  fs.writeFileSync(path.join(f.root, "source.csv"), "x,y\n0,1\n1,2\n");
  const handling = f.save("knowledge", { user_message: source, updates: [
    target(source, "Describe the separate supplied contrast."),
    { kind: "evidence", evidence_kind: "file", source_ref: "source.csv", summary: "Two synthetic rows.", limitations: ["No population transport."] }
  ], next_action: { kind: "lead_only", reason: "Offer independent work." } }).entry_ref;
  const targetRef = f.load().state.decisions.at(-1).decision_id, fileRef = f.load().state.evidence.at(-1).evidence_id;
  const scope = f.save("scope", { action: "analysis", assignment,
    terms: { target: "Separate supplied contrast.", population: "Two rows.", evidence: "source.csv.", approach: "Description.",
      checks: [], outputs: "Notes.", claim_boundary: "No causal claim." },
    execution: { inputs: [{ source_ref: fileRef, path: "source.csv" }], treatment: "x=1", comparator: "x=0", outcome: "y",
      timing: "Synthetic", estimand: "Difference", design_id: "descriptive_association", exclusions: [] },
    basis_refs: [targetRef, fileRef, ...additionalBasis] }).entry_ref;
  const offer = f.save("reply_prepared", { responds_to: handling, response: {
    status: "You asked for a separate analysis of the supplied contrast. That file contains two rows.",
    user_questions: userQuestions, next_steps: [
      { kind: "action", actor: "consultant", label: "Describe rows", scope: "Proceed under the saved terms.", scope_ref: scope }
    ] } });
  const accepted = f.user("Yes to the independent N1.");
  const actual = f.save("reply_recorded", { prepared: offer.entry_ref, before_user: accepted,
    source: { kind: "assistant_recorded", locator: "synthetic:independent-offer" }, items: [
      { kind: "option", label: "N1", text: offer.response_markdown.split("[N1] ")[1].trim(), scope_ref: scope }
    ] }).entry_ref;
  const decision = f.save("decision", { user_message: accepted, actual_reply: actual, item: "N1", scope, choice: "accept",
    next_action: { kind: "specialist", assignment, scope_ref: scope, decision: "@entry", reason: "Execute accepted work." } }).entry_ref;
  const run = f.save("start-run", { responds_to: decision, scope, decision }).entry_ref;
  f.save("write-run-file", { run, path: "notes.txt", content: "Synthetic result; no estimator was run.\n" });
  f.save("write-run-file", { run, path: "config.txt", content: "Synthetic configuration.\n" });
  const completed = f.save("finalize-run", { run, code_paths: ["config.txt"], output_paths: ["notes.txt"],
    diagnostic_paths: [], environment: { node: process.version }, deviations: [] }).entry_ref;
  const adopted = f.save("knowledge", { updates: [{ kind: "evidence", evidence_kind: "computed", run_id: run,
    source_ref: "runs/" + run + "/notes.txt", summary: "Independent descriptive output.", limitations: ["No target estimate or population transport."] }] });
  return { scope, decision, run, completed, targetRef, evidence: adopted.authoring_refs || {}, evidenceRef: f.load().state.evidence.at(-1).evidence_id };
}

test("adoption includes the older visible route, hidden answered objective and current constraint without changing permission", t => {
  const f = project(t), first = f.user("Can the original conditional route answer my scientific question?");
  const initial = f.save("knowledge", { user_message: first, updates: [
    question(first, "Can the original conditional route answer my scientific question?", { status: "answered", reason: "The conditional route is specified; evaluation is pending." }),
    route("Original target."), { kind: "user_context", context_kind: "constraint", statement: "Only aggregate source access is available.",
      basis_refs: [first], status: "current" }
  ], overview: { objective: { ref: "q1" } }, selection: { knowledge_refs: [], work_refs: [] },
  next_action: { kind: "lead_only", reason: "Give the bounded answer." } }).entry_ref;
  const answer = "The original route is conditional, and its evaluation is pending.";
  const prepared = f.save("reply_prepared", { responds_to: initial, response: {
    status: "You asked whether the original route can answer your scientific question with the evidence available.",
    user_questions: [{ question_ref: "q1", status: "answered", answer, basis_refs: [first] }] } }).entry_ref;
  const next = f.user("Independently describe the separate supplied contrast.");
  f.save("reply_recorded", { prepared, before_user: next, source: { kind: "assistant_recorded", locator: "synthetic:answer" },
    items: [{ kind: "answer", question_ref: "q1", answer_status: "answered", text: answer }] });
  const run = completedRun(f, next);
  f.save("knowledge", { updates: [target(next, "Current target retains the completed work's limit.", { entity: run.targetRef })] });
  const loaded = f.load(), before = bytes(f);
  const state = structuredClone(loaded.state), permission = workflow.permission(loaded, run.scope), frozen = workflow.scopeFor(loaded, run.scope);
  assert.equal(views.context(loaded).sections.flatMap(section => section.items).some(item => item.kind === "question" && item.ref.startsWith("q1@")), false);
  const context = views.context(loaded, { mode: "focused", focus_refs: [run.completed, run.evidenceRef, "r1", "r1"] });
  const current = definitions(context);
  for (const ref of ["r1", "q1", "p1", run.targetRef]) assert.ok(current.has(ref), ref);
  assert.ok(context.continuation.find(section => section.id === "choices").items.some(item => item.ref === "r1@" + initial));
  assert.ok(reasons(current.get("r1")).includes("brief_route_current"));
  assert.ok(reasons(current.get("r1")).includes("focused_entity_current"));
  assert.equal(new Set(current.get("r1").reasons.map(canonical)).size, current.get("r1").reasons.length);
  assert.equal(current.get("q1").update.status, "answered");
  assert.ok(context.records.some(record => record.ref === run.evidenceRef + "@" + loaded.state.history_index[run.evidenceRef].event_ref
    && record.body.limitations.includes("No target estimate or population transport.")));
  for (const item of current.values()) assert.deepEqual(item.update, savedUpdate(loaded, item.ref));
  assert.equal(current.get(run.targetRef).update.decision_kind, "target");
  const frozenTarget = frozen.basis_versions.find(binding => binding.ref === run.targetRef);
  assert.ok(context.records.some(record => record.ref === run.targetRef + "@" + frozenTarget.event_ref
    && record.body.statement === "Describe the separate supplied contrast."));
  assert.equal(current.get(run.targetRef).update.statement, "Current target retains the completed work's limit.");
  assert.equal(Object.hasOwn(current.get(run.targetRef).update, "decision_id"), false);
  assert.equal(current.get("p1").update.context_kind, "constraint");
  assert.deepEqual(workflow.permission(loaded, run.scope), permission);
  assert.deepEqual(workflow.scopeFor(loaded, run.scope), frozen);
  assert.deepEqual(loaded.state, state);
  assert.deepEqual(bytes(f), before);
});

for (const bound of [false, true]) test("Lead reconciliation after selected work updates both routes " +
  (bound ? "with a frozen route" : "without a frozen route"), t => {
  const f = project(t), first = f.user("Describe the contrast and explain the score scale and timing if known.");
  const timing = "When the score was measured.", scale = "What a score point means.";
  const receipt = "Release source.csv.", selection = "Select the descriptive work.";
  const boundary = "Describe the supplied rows without a causal or timing claim.";
  const broaderAim = "Interpret the score contrast, including its measurement timing.";
  const oldUse = "Use the supplied rows for description after source.csv is released.";
  const initial = f.save("knowledge", { user_message: first, updates: [
    { as: "aim", ...target(first, broaderAim) },
    { as: "use", ...target(first, oldUse, { decision_kind: "reporting" }) },
    question(first, "What is the score scale and when was it measured?", { origin: "consultant", category: "measurement_quality",
      resolution: { answer_refs: [], remaining: [scale, timing] } }),
    route("Interpret the score contrast.", { reason: "The score definition and source are pending.", unmet_requirements: [scale, timing, receipt],
      reopen_or_promote_when: "When the file and score definition are available." }),
    route("Describe the supplied rows.", { reason: "File release and selection are pending.", unmet_requirements: [receipt, selection], claim_boundary: boundary })
  ], overview: { objective: { ref: "@aim" } }, selection: { knowledge_refs: [], work_refs: [] } }).entry_ref;
  f.save("knowledge", { overview: { intended_use: { ref: "d2@" + initial } } });
  const partial = f.user("The score is measured in raw points. I do not have the measurement date.");
  const beforePartial = f.load();
  f.save("knowledge", { user_message: partial, updates: [
    { ...savedUpdate(beforePartial, "q1"), reason: "Raw points are established; measurement timing is open.",
      resolution: { answer_refs: [partial], remaining: [timing] } },
    { ...savedUpdate(beforePartial, "r1"), reason: "Raw points are established; the source and timing are pending.",
      unmet_requirements: [timing, receipt] }
  ] });

  const source = f.user("Here is source.csv for the separate descriptive comparison.");
  const run = completedRun(f, source, [], bound ? ["r2", "d2"] : []), completed = f.load();
  const scope = workflow.scopeFor(completed, run.scope), approval = workflow.permission(completed, run.scope);
  const historical = records.resolve(completed, "r1@" + initial).body;
  const journalPath = path.join(f.root, "journal.jsonl"), journal = fs.readFileSync(journalPath);
  assert.deepEqual(approval, { status: "accepted", scope_ref: run.scope, decision_ref: run.decision });
  assert.ok(scope.basis_versions.some(binding => binding.ref === "f1"));
  assert.equal(scope.basis_versions.some(binding => binding.ref === "r2" && binding.event_ref === initial), bound);
  assert.match(views.build(completed).markdown, /Release source\.csv/);

  // The Lead supplies the reconciliation after completion. Receipt, approval and
  // completion alone leave the authored route definitions as saved above.
  const updated = f.save("reply_prepared", { responds_to: run.decision, updates: [
    { as: "current_use", ...target(source, "Use the supplied rows for a descriptive comparison.", { decision_kind: "reporting" }) },
    { ...savedUpdate(completed, "r1"), reason: "The source and scale are established; timing limits interpretation.",
      unmet_requirements: [timing], reopen_or_promote_when: "When the measurement date is documented.", evidence_for: ["f1"] },
    { ...savedUpdate(completed, "r2"), reason: "The selected descriptive work is complete.", unmet_requirements: [],
      reopen_or_promote_when: "A different comparison requires new evidence.", evidence_for: [run.evidenceRef] }
  ], overview: { intended_use: { ref: "@current_use" } },
  selection: { knowledge_refs: [run.evidenceRef], work_refs: [] }, next_action: { kind: "wait", reason: "Await researcher direction." },
  response: { status: "The selected description is saved. The score is in raw points and its measurement date remains open.",
    findings: { summary: "The supplied rows show a descriptive contrast.", diagnostics: [], limitations: [boundary], work_refs: [run.run] } } }).entry_ref;

  const resumed = f.load(), brief = views.context(resumed);
  const section = id => brief.sections.find(value => value.id === id).items;
  const [interpretation, description] = ["r1", "r2"].map(ref => section("choices").find(item => item.ref === ref + "@" + updated));
  assert.deepEqual(interpretation.unmet_requirements, [timing]);
  assert.equal(interpretation.reopen_or_promote_when, "When the measurement date is documented.");
  assert.equal(description.unmet_requirements, undefined);
  assert.equal(description.reason, "The selected descriptive work is complete.");
  assert.equal(description.claim_boundary, boundary);
  assert.ok(description.evidence_for.some(ref => ref.startsWith(run.evidenceRef + "@")));
  assert.ok(section("questions").some(item => item.status === "open" && item.remaining?.length === 1
    && item.remaining[0] === timing && item.supported_by?.some(support => support.ref === partial)));
  assert.equal(section("work").find(item => item.kind === "direction").next_action.kind, "wait");
  assert.ok(section("purpose").some(item => item.text === broaderAim));
  assert.ok(section("purpose").some(item => item.text === "Use the supplied rows for a descriptive comparison."));
  assert.equal(records.resolve(resumed, "d2@" + initial).body.statement, oldUse);
  assert.doesNotMatch(views.build(resumed).markdown, /after source\.csv is released/);
  assert.doesNotMatch(views.build(resumed).markdown, /Release source\.csv|Select the descriptive work/);
  assert.deepEqual(workflow.scopeFor(resumed, run.scope), scope);
  const current = workflow.permission(resumed, run.scope);
  assert.equal(current.decision_ref, approval.decision_ref);
  assert.equal(current.status, bound ? "stale" : "accepted");
  assert.deepEqual(records.resolve(resumed, "r2@" + initial).body.unmet_requirements, [receipt, selection]);
  assert.deepEqual(records.resolve(resumed, "r1@" + initial).body, historical);
  assert.deepEqual(fs.readFileSync(journalPath).subarray(0, journal.length), journal);
  assert.equal(store.verify(f.root).ok, true);
  assert.throws(() => f.save("start-run", { responds_to: run.decision, scope: run.scope, decision: run.decision }), { code: "AUTHORIZATION_USED" });
});

for (const accepts of [true, false]) test(accepts
  ? "group estimates can run once when the same message accepts them and supplies later allocation constraints"
  : "allocation notes alone preserve the offered comparison without granting authority", t => {
  const f = project(t);
  const first = f.user("Estimate offer effects by group. Then help choose an allocation rule.");
  fs.writeFileSync(path.join(f.root, "development.csv"), "group,offer,gain\nA,0,1\nA,1,3\nB,0,2\nB,1,5\n");
  const allocation = "What are the capacity and cost per offer?";
  const limits = ["Offer capacity.", "Cost per offer."];
  const evaluation = "Holdout access and a fixed evaluation plan.";
  const initial = f.save("knowledge", { user_message: first, updates: [
    { kind: "evidence", evidence_kind: "file", source_ref: "development.csv", summary: "Development offers and gains by group." },
    target(first, "Describe development offer contrasts by group.", { basis_refs: [first, "f1"] }),
    question(first, allocation, { origin: "consultant", category: "precision_feasibility", resolution: { answer_refs: [], remaining: limits } }),
    route("Development offer contrasts.", { unmet_requirements: limits, reason: "Allocation requirements remain open for the later interpretation." }),
    route("Choose an allocation rule.", { unmet_requirements: [...limits, evaluation] })
  ], next_action: { kind: "lead_only", reason: "Offer the independent comparison." } }).entry_ref;
  const scope = f.save("scope", { action: "analysis", assignment,
    terms: { target: "Mean offer contrast by group.", population: "Development cases.", evidence: "Development offers and gains.",
      approach: "Within-group mean differences.", checks: [], outputs: "Group effects table.", claim_boundary: "Development only. No allocation rule or holdout analysis." },
    execution: { inputs: [{ source_ref: "f1", path: "development.csv" }], treatment: "offer=1", comparator: "offer=0", outcome: "gain",
      timing: "After offers", estimand: "Group mean differences", design_id: "descriptive_association", exclusions: [] },
    basis_refs: ["d1", "r1"] }).entry_ref;
  const frozen = workflow.scopeFor(f.load(), scope);
  assert.deepEqual(frozen.basis_versions.map(binding => binding.ref).sort(), ["d1", first, "f1", "r1"].sort());
  const offer = f.save("reply_prepared", { responds_to: initial, response: {
    status: "The group comparison uses development data. The allocation rule is a separate choice.",
    questions: [{ question_ref: "q1", text: allocation, why: "Those limits govern allocation." }],
    next_steps: [{ kind: "action", actor: "consultant", label: "Estimate group effects", scope: "Use development cases only.", scope_ref: scope }]
  } });
  fs.writeFileSync(path.join(f.root, "allocation.md"), "Offer capacity: 37.5%. Cost: 2 points per offer.\n");
  const source = f.user("Here is the office allocation note." + (accepts ? " Please run the group effects analysis." : ""));
  const actual = f.save("reply_recorded", { prepared: offer.entry_ref, before_user: source,
    source: { kind: "assistant_recorded", locator: "synthetic:group-offer" }, items: [
      { kind: "question", label: "Q1", text: allocation, question_ref: "q1" },
      { kind: "option", label: "N1", text: offer.response_markdown.split("[N1] ")[1].trim(), scope_ref: scope }
    ] }).entry_ref;
  const updates = [
    { as: "limits", kind: "evidence", evidence_kind: "file", source_ref: "allocation.md",
      summary: "Capacity is 37.5% and cost is two points per offer." },
    { ...savedUpdate(f.load(), "q1"), status: "answered", reason: "The office note gives both limits.",
      basis_refs: [first, actual, source],
      resolution: { answer_refs: ["@limits"], remaining: [] } },
    { ...savedUpdate(f.load(), "r2"), reason: "Capacity and cost are known; evaluation still needs a plan and access.",
      unmet_requirements: [evaluation], evidence_for: ["@limits"] }
  ];
  const handled = accepts
    ? f.save("decision", { user_message: source, actual_reply: actual, item: "N1", scope, choice: "accept", updates,
      next_action: { kind: "specialist", assignment, scope_ref: scope, decision: "@entry", reason: "Run the group comparison only." } }).entry_ref
    : f.save("knowledge", { user_message: source, updates,
      next_action: { kind: "lead_only", reason: "Use the limits to discuss eventual allocation and retain the unselected analysis." } }).entry_ref;
  const loaded = f.load();
  assert.equal(records.resolve(loaded, "q1").body.status, "answered");
  assert.equal(records.resolve(loaded, "f2").event_ref, handled);
  assert.equal(records.resolve(loaded, "r1").event_ref, initial);
  assert.deepEqual(workflow.scopeFor(loaded, scope), frozen);
  assert.equal(workflow.permission(loaded, scope).status, accepts ? "accepted" : "offered");
  if (!accepts) {
    assert.throws(() => f.save("start-run", { responds_to: handled, scope, decision: handled }), { code: "DIRECTION_CHANGED" });
    assert.equal(f.load().state.runs.length, 0);
    return;
  }
  const started = f.save("start-run", { responds_to: handled, scope, decision: handled }), run = started.entry_ref;
  const plan = JSON.parse(fs.readFileSync(path.join(f.root, started.plan_ref), "utf8"));
  assert.deepEqual(plan.authored_plan, workflow.planFor(loaded, frozen));
  assert.deepEqual(plan.authored_plan.inputs, [{
    source_ref: "f1", path: "development.csv", sha256: sha256(fs.readFileSync(path.join(f.root, "development.csv")))
  }]);
  assert.deepEqual(plan.basis_versions, frozen.basis_versions);
  assert.throws(() => f.save("start-run", { responds_to: handled, scope, decision: handled }), { code: "AUTHORIZATION_USED" });
  f.save("write-run-file", { run, path: "config.txt", content: "Synthetic configuration.\n" });
  f.save("write-run-file", { run, path: "effects.csv", content: "group,difference\nA,2\nB,3\n" });
  f.save("finalize-run", { run, code_paths: ["config.txt"], output_paths: ["effects.csv"],
    diagnostic_paths: [], environment: { node: process.version }, deviations: [] });
  const table = path.join(f.root, "runs", run, "effects.csv");
  const tableLink = "[Group effects](<" + table.replace(/\\/g, "/") + ">)";
  const returned = f.save("reply_prepared", { responds_to: handled, updates: [
    { ...savedUpdate(f.load(), "r1"), reason: "The development comparison is complete.", unmet_requirements: [] }
  ], next_action: { kind: "wait", reason: "Return control before allocation work." }, response: {
    status: "The development comparison is complete. The office note gives capacity and cost; allocation remains a separate decision.",
    findings: { summary: "Offer differences were +2 in A and +3 in B. " + tableLink, diagnostics: [],
      limitations: ["Development only."], work_refs: [run] }
  } });
  assert.ok(returned.response_markdown.includes(tableLink));
  assert.equal(fs.readFileSync(table, "utf8"), "group,difference\nA,2\nB,3\n");
  const reconciled = returned.entry_ref;
  const resumed = f.load(), choices = views.context(resumed).sections.find(section => section.id === "choices").items;
  assert.equal(choices.find(item => item.ref === "r1@" + reconciled).unmet_requirements, undefined);
  assert.deepEqual(choices.find(item => item.ref === "r2@" + handled).unmet_requirements, [evaluation]);
  assert.equal(resumed.entries.filter(entry => entry.type === "decision" && entry.data.choice === "accept").length, 1);
  assert.equal(resumed.state.runs.length, 1);
  assert.equal(resumed.state.runs[0].phase, "completed");
  assert.deepEqual(workflow.scopeFor(resumed, scope), frozen);
  assert.equal(store.verify(f.root).ok, true);
});

test("a source-limited answer keeps the unasked part of a compound question available for local follow-up", t => {
  const f = project(t), first = f.user("Can the tutoring records tell us whether tutoring affects completion?");
  const blanks = "What does a blank completion record mean?";
  const duplicates = "Whether repeated IDs are duplicate rows or separate visits.";
  const compound = "What do blank completion records mean, and why do some IDs recur?";
  const initial = f.save("knowledge", { user_message: first, updates: [
    question(first, compound, { origin: "consultant", category: "measurement_quality",
      resolution: { answer_refs: [], remaining: [blanks, duplicates] } })
  ], next_action: { kind: "lead_only", reason: "Clarify the coverage of the available records." } }).entry_ref;
  const asked = f.save("reply_prepared", { responds_to: initial, response: {
    status: "The roster records participants. We need to clarify the completion data.",
    questions: [{ question_ref: "q1", text: blanks, why: "Blanks affect the completion summary." }]
  } });
  fs.writeFileSync(path.join(f.root, "collection.md"), "Tutor recipients only. Blank means completion could not be ascertained.\n");
  const partial = f.user("The local collection note explains the blanks. I cannot obtain external records or contact staff.");
  const actual = f.save("reply_recorded", { prepared: asked.entry_ref, before_user: partial,
    source: { kind: "assistant_recorded", locator: "synthetic:blanks-only" }, items: [
      { kind: "question", label: "Q1", text: blanks, question_ref: "q1" }
    ] }).entry_ref;
  const handled = f.save("knowledge", { user_message: partial, updates: [
    { as: "collection", kind: "evidence", evidence_kind: "file", source_ref: "collection.md",
      summary: "The roster covers only recipients. Blank completion was unascertained.",
      limitations: ["The collection note does not explain repeated IDs."] },
    { ...savedUpdate(f.load(), "q1"), basis_refs: [first, actual, partial],
      reason: "The blank meaning is established. Staff and external records are unavailable; an existing local export note may explain the repeated IDs.",
      resolution: { answer_refs: ["@collection"], remaining: [duplicates] } }
  ], next_action: { kind: "lead_only", reason: "Give the independent conclusion and ask about an existing local source." } }).entry_ref;
  const followup = "Do you already have export notes showing whether repeated IDs are copies or separate visits?";
  const conclusion = "The recipient roster has no untreated comparison, so it cannot estimate the effect of tutoring.";
  const prepared = f.save("reply_prepared", { responds_to: handled, response: {
    status: "The collection note explains the blanks. An existing export note may clarify the repeated IDs.",
    explanations: [{ text: conclusion, basis_refs: ["f1"] }],
    questions: [{ question_ref: "q1", text: followup, why: "The distinction changes the unit counted in the completion summary." }]
  } });
  const continued = f.load();
  const currentQuestion = loaded => views.context(loaded).sections.find(section => section.id === "questions").items
    .find(item => item.ref.startsWith("q1@"));
  assert.equal(continued.state.questions.length, 1);
  assert.equal(currentQuestion(continued).statement, compound);
  assert.equal(currentQuestion(continued).status, "open");
  assert.deepEqual(currentQuestion(continued).remaining, [duplicates]);
  assert.equal(workflow.currentReply(continued, actual).delivery.items[0].text, blanks);
  assert.ok(prepared.response_markdown.includes(followup));
  assert.ok(prepared.response_markdown.includes(conclusion));

  const unavailable = f.user("I do not have export notes. Please stop looking for an explanation for the repeated IDs.");
  f.save("reply_recorded", { prepared: prepared.entry_ref, before_user: unavailable,
    source: { kind: "assistant_recorded", locator: "synthetic:export-note-followup" }, items: [
      { kind: "question", label: "Q1", text: followup, question_ref: "q1" }
    ] });
  const closed = f.save("knowledge", { user_message: unavailable, updates: [
    { ...savedUpdate(f.load(), "q1"), status: "retired",
      reason: "The researcher has no local export notes and asked to stop. The unit behind repeated IDs remains uncertain.",
      resolution: { answer_refs: ["f1", unavailable], remaining: [duplicates] } }
  ], next_action: { kind: "lead_only", reason: "Give the supported answer without repeating the request." } }).entry_ref;
  const response = f.save("reply_prepared", { responds_to: closed, response: {
    status: "Repeated IDs remain unexplained, so the unit counted in the completion summary is uncertain.",
    explanations: [{ text: conclusion, basis_refs: ["f1"] }]
  } });
  const resumed = f.load();
  assert.equal(currentQuestion(resumed).status, "retired");
  assert.deepEqual(currentQuestion(resumed).remaining, [duplicates]);
  assert.equal(records.resolve(resumed, "q1@" + initial).body.statement, compound);
  assert.equal(response.response_items.some(item => item.kind === "question"), false);
  assert.equal(store.verify(f.root).ok, true);
});

test("a corrected estimate binds new work only after its condition uses the corrected evidence version", t => {
  const f = project(t), source = f.user("The retained mean is 2.9148 points.");
  const original = f.save("knowledge", { user_message: source, updates: [
    { kind: "evidence", evidence_kind: "user_statement", source_ref: source, summary: "Mean 2.92 points.", limitations: ["Reported mean only."] },
    { kind: "assumption", statement: "The sample matches the intended group.", status: "active", basis_refs: [source] }
  ] }).entry_ref;
  const first = f.save("knowledge", { updates: [{ kind: "result_condition", evidence_ref: "f1",
    result_locator: "synthetic:mean", claim: "Reported mean.", target: "Sample mean.", assumption_refs: ["a1"],
    basis_refs: [source], limitations: ["Reported mean only."], inference: { kind: "estimate", target: "Sample mean.", guarantee: "Description." } }] }).entry_ref;
  const prior = savedUpdate(f.load(), "c1");
  f.save("knowledge", { updates: [{ ...savedUpdate(f.load(), "f1"), summary: "Mean 2.91 points." }, prior] });
  const corrected = f.load(), version = records.resolve(corrected, "f1").event_ref;
  assert.notEqual(version, original);
  assert.equal(records.resolve(corrected, "c1").event_ref, first);
  assert.throws(() => workflow.basisBindings(corrected, ["f1"]), { code: "STALE_RESULT_CONDITION" });
  const updated = f.save("knowledge", { updates: [{ ...prior, evidence_ref: "f1@" + version }] }).entry_ref;
  const resumed = f.load(), bindings = workflow.basisBindings(resumed, ["f1"]);
  assert.ok(bindings.some(binding => binding.ref === "c1" && binding.event_ref === updated));
  assert.equal(records.resolveAt(resumed, prior.evidence_ref, first).event_ref, original);
});

test("historical roots remain exact and only explicit assumption or condition roots add current editing candidates", t => {
  const f = project(t), first = f.user("Keep the source qualifications.");
  const initial = f.save("knowledge", { user_message: first, updates: [
    { kind: "evidence", evidence_kind: "user_statement", source_ref: first, summary: "Original source account.", limitations: ["User report only."] },
    { kind: "assumption", statement: "Original measurement assumption.", status: "active", basis_refs: [first] },
    route("Visible route."), route("Never selected irrelevant route.", { status: "not_relevant" }), route("Historical selected route."),
    { kind: "user_context", context_kind: "constraint", statement: "Original access constraint.", basis_refs: [first], status: "current" }
  ] }).entry_ref;
  const condition = f.save("knowledge", { updates: [{ kind: "result_condition", evidence_ref: "f1@" + initial,
    result_locator: "synthetic:claim", claim: "Conditional source claim.", target: "Original target.", assumption_refs: ["a1@" + initial],
    basis_refs: [first], limitations: ["Original source only."], inference: { kind: "estimate", target: "Original quantity.", guarantee: "Conditional description." } }] }).entry_ref;
  const source = f.user("Keep the updated access and qualification.");
  f.save("knowledge", { user_message: source, updates: [
    { entity: "f1", kind: "evidence", evidence_kind: "user_statement", source_ref: source, summary: "Current source account.", limitations: ["Still a user report."] },
    { entity: "a1", kind: "assumption", statement: "Current measurement assumption.", status: "revised", basis_refs: [first, source] },
    route("Historical selected route.", { entity: "r3", status: "not_relevant", reason: "No longer applicable." }),
    { kind: "user_context", context_kind: "constraint", statement: "Current access constraint.", basis_refs: [source], status: "current", supersedes: "p1" },
    { ...savedUpdate(f.load(), "c1"), entity: "c1", limitations: ["Original source only.", "Current interpretation remains qualified."] }
  ], selection: { knowledge_refs: ["r3@" + initial], work_refs: [] } });
  const loaded = f.load(), context = views.context(loaded, { mode: "focused", focus_refs: ["f1@" + initial, initial] }), current = definitions(context);
  assert.equal(context.records.find(item => item.ref === "f1@" + initial).body.summary, "Original source account.");
  assert.ok(context.records.some(item => item.ref === "c1@" + loaded.state.history_index.c1.event_ref));
  assert.ok(context.records.some(item => item.ref === "a1@" + initial));
  assert.deepEqual([...current.keys()].sort(), ["f1", "p2", "r1"]);
  assert.equal(context.continuation.find(section => section.id === "choices").items.find(item => item.ref === "r3@" + initial).version_status,
    "historical_selected_version");
  const explicit = views.context(loaded, { mode: "focused", focus_refs: ["a1@" + initial, "c1@" + condition, "r2", "p1"] });
  assert.deepEqual(explicit.records.find(item => item.ref === "c1@" + condition).body.limitations, ["Original source only."]);
  const focused = definitions(explicit);
  for (const ref of ["a1", "c1", "r2", "p1"]) assert.ok(reasons(focused.get(ref)).includes("focused_entity_current"));
  assert.deepEqual(focused.get("c1").update, savedUpdate(loaded, "c1"));
  assert.equal(focused.get("c1").update.evidence_ref, "f1@" + initial);
  assert.deepEqual(focused.get("c1").update.assumption_refs, ["a1@" + initial]);
  assert.deepEqual(focused.get("a1").update, savedUpdate(loaded, "a1"));
});

test("objective sources use recorded one-hop attribution and remain separate from current owners and handled sources", t => {
  const f = project(t), original = f.user("Answer the original question."), newer = f.user("Also retain the revised target source.");
  const first = f.save("knowledge", { user_message: original, updates: [
    { kind: "evidence", evidence_kind: "user_statement", source_ref: original, summary: "Original target source." },
    question(original, "What does the original target establish?"), target("f1", "Original target.")
  ], overview: { objective: { ref: "d1@e3" } } }).entry_ref;
  f.save("knowledge", { user_message: newer, updates: [
    { entity: "f1", kind: "evidence", evidence_kind: "user_statement", source_ref: newer, summary: "Revised target source." },
    { kind: "evidence", evidence_kind: "user_statement", source_ref: newer, summary: "New user source." },
    question("f2", "What does the revised target establish?"),
    target("f1", "Revised target.", { entity: "d1" })
  ] });
  const unrelated = f.user("Inspect a separate source."), handled = review(f, unrelated, [question(unrelated, "What does the separate source establish?")]);
  f.save("knowledge", { updates: [{ entity: "f2", kind: "evidence", evidence_kind: "user_statement", source_ref: unrelated,
    summary: "Later unrelated attribution." }] });
  const loaded = f.load(), context = views.context(loaded, { mode: "focused", focus_refs: [handled.ref] }), current = definitions(context);
  assert.equal(current.get("d1").update.statement, "Revised target.");
  assert.equal(context.records.find(item => item.ref === "d1@" + first).body.statement, "Original target.");
  for (const ref of ["q1", "q2"]) assert.ok(reasons(current.get(ref)).includes("objective_question_source"));
  assert.ok(reasons(current.get("q3")).includes("handled_question_source"));
  assert.equal(reasons(current.get("q3")).includes("objective_question_link_unrecorded"), false);
  assert.deepEqual(current.get("q2").reasons.find(reason => reason.kind === "objective_question_source").source_refs, [newer]);
});

test("Purpose identifies the bound target's direct researcher messages for exact focused lookup", t => {
  const f = project(t), working = f.user("Separate working evidence.");
  const originalText = "Original researcher wording.\n".repeat(500) + "Original message tail.";
  const attachments = [{ path: "private-attachment.csv" }];
  const original = f.save("user_message", { text: originalText, source: "synthetic:user", complete: true, attachments }).entry_ref;
  const first = f.save("knowledge", { updates: [target(working, "Original target.", { user_contribution_refs: [original] })],
    overview: { causal_target: { ref: "d1" } } }).entry_ref;
  const revisedText = "Researcher wording for the revision.";
  const revised = f.user(revisedText);
  const second = f.save("knowledge", { updates: [target(working, "Revised target.", { entity: "d1", user_contribution_refs: [revised] })] }).entry_ref;
  const purpose = () => views.context(f.load()).sections.find(section => section.id === "purpose").items
    .find(item => item.field === "causal_target");
  const focusedOnPurpose = row => views.context(f.load(), { focus_refs: [row.refs[0]] });
  const latest = purpose();
  assert.deepEqual(latest.refs, ["d1@" + second, second]);
  assert.deepEqual(latest.user_contribution_refs, [revised]);
  const latestRead = focusedOnPurpose(latest);
  assert.equal(latestRead.records.find(record => record.ref === revised).body.text, revisedText);
  assert.equal(latestRead.records.some(record => record.ref === original), false);

  f.save("knowledge", { overview: { causal_target: { ref: "d1@" + first } } });
  const pinned = purpose();
  assert.equal(pinned.text, "Original target.");
  assert.deepEqual(pinned.refs, ["d1@" + first, first]);
  assert.deepEqual(pinned.user_contribution_refs, [original]);
  const pinnedRead = focusedOnPurpose(pinned);
  assert.equal(definitions(pinnedRead).get("d1").ref, "d1@" + second);
  assert.equal(pinnedRead.records.some(record => record.ref === revised), false);
  const message = pinnedRead.records.find(record => record.ref === original);
  assert.equal(message.kind, "user_message");
  assert.equal(message.body.text, originalText);
  assert.deepEqual(message.body.attachments, attachments);
  const saved = bytes(f);
  assert.match(saved["case-brief.md"].toString(), new RegExp("Researcher messages: " + original));
  for (const name of ["case-brief.md", "index.html"]) {
    for (const privateText of ["Original researcher wording.", revisedText, attachments[0].path]) {
      assert.equal(saved[name].includes(privateText), false);
    }
  }

  f.save("knowledge", { overview: { causal_target: { ref: "d1" } },
    updates: [target(working, "Target with working evidence only.", { entity: "d1" })] });
  assert.equal(Object.hasOwn(purpose(), "user_contribution_refs"), false);
  f.save("knowledge", { overview: { causal_target: { ref: "d2" } },
    updates: [target(working, "A boundary decision.", { decision_kind: "boundary", user_contribution_refs: [revised] })] });
  assert.equal(Object.hasOwn(purpose(), "user_contribution_refs"), false);
});

test("an unrelated handled question does not suppress the missing objective-link fallback", t => {
  const f = project(t), original = f.user("Keep my original question."), unrelated = f.user("Inspect this separate source.");
  f.save("knowledge", { user_message: original, updates: [question(original, "What is the original answer?"),
    question(original, "What was withdrawn?", { status: "retired", reason: "Withdrawn at the user's request." }),
    { kind: "question", origin: "consultant", category: "measurement_quality", statement: "Which measurement was used?", status: "open", basis_refs: [original] }] });
  const handled = review(f, unrelated, [question(unrelated, "What does this separate source establish?")]);
  const current = definitions(views.context(f.load(), { mode: "focused", focus_refs: [handled.ref] }));
  assert.deepEqual([...current.keys()].sort(), ["q1", "q4"]);
  for (const ref of ["q1", "q4"]) assert.ok(reasons(current.get(ref)).includes("objective_question_link_unrecorded"));
  assert.ok(reasons(current.get("q4")).includes("handled_question_source"));
});

test("an independent scope question does not suppress an older answered objective with no recorded source link", t => {
  const f = project(t), original = f.user("Can the original route answer my question?");
  fs.writeFileSync(path.join(f.root, "target-note.txt"), "The target is recorded without a user-message attribution.\n");
  const initial = f.save("knowledge", { user_message: original, updates: [
    question(original, "Can the original route answer my question?", { status: "answered", reason: "The route is specified; independent evaluation is pending." }),
    ...["Measurement", "Timing", "Population"].map(name => question(original, name + " clarification.", {
      origin: "consultant", category: "measurement_quality"
    })),
    { kind: "evidence", evidence_kind: "file", source_ref: "target-note.txt", summary: "Original target note." },
    target("f1", "Original target without a recorded user-message link.")
  ], overview: { objective: { ref: "d1" } }, selection: { knowledge_refs: [], work_refs: [] },
  next_action: { kind: "lead_only", reason: "Give the original bounded answer." } }).entry_ref;
  const answer = "The route is specified, and independent evaluation is pending.";
  const prepared = f.save("reply_prepared", { responds_to: initial, response: {
    status: "Your question is whether the original route can address the target recorded in the study note.",
    user_questions: [{ question_ref: "q1", status: "answered", answer, basis_refs: [original] }] } }).entry_ref;
  const independent = f.user("Evaluate this separate supplied contrast.");
  f.save("reply_recorded", { prepared, before_user: independent,
    source: { kind: "assistant_recorded", locator: "synthetic:original-answer" },
    items: [{ kind: "answer", question_ref: "q1", answer_status: "answered", text: answer }] });
  f.save("knowledge", { user_message: independent, updates: [question(independent, "What does the independent contrast establish?")] });
  const run = completedRun(f, independent, [{ question_ref: "q5", status: "pending",
    answer: "The independent contrast is retained for the offered descriptive work.", basis_refs: [independent] }]), loaded = f.load();
  assert.equal(run.targetRef, "d2");
  assert.equal(views.context(loaded).sections.flatMap(section => section.items).some(item => item.ref?.startsWith("q1@")), false);
  const current = definitions(views.context(loaded, { mode: "focused", focus_refs: [run.run] }));
  assert.equal(current.get("q1").update.status, "answered");
  assert.ok(reasons(current.get("q1")).includes("objective_question_link_unrecorded"));
  assert.ok(reasons(current.get("q5")).includes("scope_target_question_source"));
  assert.ok(reasons(current.get("q5")).includes("objective_question_link_unrecorded"));
  assert.equal(reasons(current.get("q5")).some(kind => ["objective_question_source", "objective_question_reference"].includes(kind)), false);
  assert.ok(reasons(current.get("d2")).includes("scope_target_current"));
});

test("a directly assessed work return retains its scope target after later direction clears focus", t => {
  const f = project(t), source = f.user("Independently describe the supplied contrast."), run = completedRun(f, source);
  const returned = f.save("review", { responds_to: run.decision, assignment,
    summary: "The completed descriptive work remains qualified.", question_addressed: "What does the accepted work establish?",
    work_performed: ["Inspected the completed synthetic notes."], findings: ["Only the separate contrast is described."],
    limitations: ["No target estimate or population transport."], work_refs: [run.completed] }).entry_ref;
  f.save("knowledge", { updates: [target(source, "Current target retains the completed work's limitation.", { entity: run.targetRef })] });
  const later = f.user("Explain an unrelated source without doing further work.");
  const handling = f.save("knowledge", { user_message: later,
    next_action: { kind: "specialist", assignment: audit, reason: "Explain the separate supporting input." } }).entry_ref;
  const citationOnly = f.save("review", { responds_to: handling, assignment: audit,
    summary: "A supporting input is cited without assessing its work.", question_addressed: "What source was cited?",
    work_performed: ["Retained the supporting citation."], findings: ["The source was cited."],
    limitations: ["No work assessment."], evidence_refs: [run.completed], work_refs: [] }).entry_ref;
  const loaded = f.load(), before = bytes(f), permission = workflow.permission(loaded, run.scope), frozen = workflow.scopeFor(loaded, run.scope);
  assert.equal(loaded.state.focus_scope_ref, null);
  const context = views.context(loaded, { mode: "focused", focus_refs: [returned] }), current = definitions(context);
  assert.equal(current.get(run.targetRef).update.statement, "Current target retains the completed work's limitation.");
  assert.deepEqual(current.get(run.targetRef).update, savedUpdate(loaded, run.targetRef));
  assert.ok(current.get(run.targetRef).reasons.some(reason => reason.kind === "scope_target_current" && reason.scope_ref === run.scope));
  const binding = frozen.basis_versions.find(value => value.ref === run.targetRef);
  assert.ok(context.records.some(record => record.ref === run.targetRef + "@" + binding.event_ref
    && record.body.statement === "Describe the separate supplied contrast."));
  const cited = definitions(views.context(loaded, { mode: "focused", focus_refs: [citationOnly] }));
  assert.equal(cited.has(run.targetRef), false);
  assert.deepEqual(workflow.permission(loaded, run.scope), permission);
  assert.deepEqual(workflow.scopeFor(loaded, run.scope), frozen);
  assert.deepEqual(bytes(f), before);
});

test("focused reads report one copy of identical gaps while retaining distinct missing references", t => {
  const f = project(t), loaded = f.load(), before = bytes(f);
  const single = views.context(loaded, { mode: "focused", focus_refs: ["q999"] });
  assert.equal(single.gaps.length, 1);
  assert.equal(single.gaps[0].ref, "q999");
  assert.equal(single.gaps[0].code, "UNKNOWN_REFERENCE");
  const several = views.context(loaded, { mode: "focused", focus_refs: ["q999", "q999", "a999"] });
  assert.deepEqual(several.gaps.map(gap => gap.ref).sort(), ["a999", "q999"]);
  assert.equal(new Set(several.gaps.map(canonical)).size, several.gaps.length);
  assert.deepEqual(several.current_definitions, []);
  assert.deepEqual(bytes(f), before);
});

test("focused gaps tolerate incomplete source diagnostics without changing historical evidence or retained state", t => {
  const f = project(t), original = f.user("Retain the original source qualification.");
  const first = f.save("knowledge", { user_message: original, updates: [
    { kind: "evidence", evidence_kind: "user_statement", source_ref: original,
      summary: "Historical source account.", limitations: ["Original user report only."] },
    question("f1", "What does the original source establish?")
  ], overview: { objective: { ref: "q1" } } }).entry_ref;
  const newer = f.user("Retain the revised source without erasing the original.");
  f.save("knowledge", { user_message: newer, updates: [
    { entity: "f1", kind: "evidence", evidence_kind: "user_statement", source_ref: newer,
      summary: "Revised source account.", limitations: ["Revised user report only."] },
    question("f1", "What does the original source establish?", { entity: "q1", reason: "The revised source remains qualified." })
  ], selection: { knowledge_refs: ["f1@" + first], work_refs: [] } });
  const retained = f.load(), incomplete = structuredClone(retained), before = bytes(f);
  // An incomplete imported read snapshot is not a valid fresh submission.
  delete incomplete.entries.at(-1).data.updates.find(update => update.entity === "f1").source_ref;
  delete incomplete.state.evidence.find(evidence => evidence.evidence_id === "f1").source_ref;
  const state = structuredClone(incomplete), historicalRef = "f1@" + first;
  const historical = views.context(retained, { mode: "record", refs: [historicalRef] });
  const request = { mode: "focused", focus_refs: [historicalRef, "q999"] };
  const context = views.context(incomplete, request);
  assert.equal(context.gaps.length, 2);
  assert.ok(context.gaps.some(gap => gap.ref === undefined && gap.code === "INVALID_REFERENCE"));
  assert.ok(context.gaps.some(gap => gap.ref === "q999" && gap.code === "UNKNOWN_REFERENCE"));
  assert.deepEqual(context.records.find(record => record.ref === historicalRef), historical.records[0]);
  assert.deepEqual(definitions(context).get("f1").update, incomplete.entries.at(-1).data.updates.find(update => update.entity === "f1"));
  const resolveAt = records.resolveAt;
  let uncoded;
  try {
    records.resolveAt = (loaded, ref, eventRef) => {
      if (ref === undefined) throw new Error("The imported source lookup is unavailable.");
      return resolveAt(loaded, ref, eventRef);
    };
    uncoded = views.context(incomplete, request);
  } finally { records.resolveAt = resolveAt; }
  assert.equal(uncoded.gaps.length, 2);
  assert.ok(uncoded.gaps.some(gap => gap.ref === undefined && gap.code === undefined
    && gap.message === "The imported source lookup is unavailable."));
  assert.ok(uncoded.gaps.some(gap => gap.ref === "q999" && gap.code === "UNKNOWN_REFERENCE"));
  assert.deepEqual(uncoded.records.find(record => record.ref === historicalRef), historical.records[0]);
  assert.deepEqual(incomplete, state);
  assert.deepEqual(f.load(), retained);
  assert.deepEqual(bytes(f), before);
});

test("saved selections preserve absence, empty lists, order and literal versions without changing exact or status output", t => {
  const f = project(t), source = f.user("Retain my request."), handled = review(f, source, [question(source, "What is retained?")]);
  const other = review(f, f.user("Inspect another independent source."));
  const selected = [{}, { knowledge_refs: [] }, { knowledge_refs: [], work_refs: [] },
    { knowledge_refs: ["q1", source, "q1@" + handled.handling], work_refs: [other.ref, handled.ref] }];
  for (const selection of selected) {
    const loaded = f.load();
    loaded.state.case_brief = structuredClone(selection);
    const state = structuredClone(loaded), markdown = views.build(loaded).markdown, before = bytes(f);
    for (const request of [{}, { mode: "focused", focus_refs: [handled.ref] }]) {
      const context = views.context(loaded, request);
      assert.deepEqual(context.saved_selection, selection);
      assert.notEqual(context.saved_selection, loaded.state.case_brief);
      context.saved_selection.knowledge_refs?.push("f999");
      context.saved_selection.work_refs?.reverse();
    }
    const exact = views.context(loaded, { mode: "record", refs: ["q1@" + handled.handling] });
    assert.deepEqual(Object.keys(exact).sort(), ["case", "format", "journal_snapshot", "links", "mode", "records", "requested"]);
    const status = views.context(loaded, { mode: "status" });
    assert.deepEqual(Object.keys(status).sort(), ["case", "format", "journal_snapshot", "mode", "pending_user_messages", "state", "user_messages"]);
    assert.deepEqual(status.state, loaded.state);
    assert.deepEqual(structuredClone(loaded), state);
    assert.equal(views.build(loaded).markdown, markdown);
    assert.deepEqual(bytes(f), before);
  }
});

test("older uncategorized definitions are returned unchanged and missing saved updates produce a gap", t => {
  const f = project(t), source = f.user("Keep this historical question."), loaded = f.load();
  const update = { entity: "q1", kind: "question", origin: "user", statement: "What is established?", status: "open", basis_refs: [source] };
  const request = { at: store.token(loaded), op: "knowledge", user_message: source, updates: [update] };
  const { at, op, ...data } = request;
  const entry = { id: "e2", recorded_at: "2026-10-27T00:00:00.000Z", type: op, data,
    _meta: { request_hash: sha256(canonical(request)), previous_hash: loaded.entries.at(-1)._meta.integrity_hash } };
  entry._meta.integrity_hash = sha256(canonical(entry));
  fs.appendFileSync(path.join(f.root, "journal.jsonl"), canonical(entry) + "\n");
  const historical = f.load(), context = views.context(historical, { mode: "focused", focus_refs: ["q1"] });
  assert.deepEqual(definitions(context).get("q1").update, update);
  assert.equal(Object.hasOwn(definitions(context).get("q1").update, "category"), false);
  definitions(context).get("q1").update.statement = "Changed returned clone.";
  assert.equal(savedUpdate(historical, "q1").statement, "What is established?");
  const incomplete = structuredClone(historical);
  incomplete.entries.at(-1).data.updates = [];
  const missing = views.context(incomplete, { mode: "focused", focus_refs: ["q1"] });
  assert.equal(definitions(missing).has("q1"), false);
  assert.ok(missing.gaps.some(gap => gap.kind === "current_definition_gap" && gap.ref === "q1@e2"
    && gap.code === "CURRENT_DEFINITION_UNAVAILABLE"));
});
