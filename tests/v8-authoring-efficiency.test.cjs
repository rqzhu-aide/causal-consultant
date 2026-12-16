"use strict";
// Real v8 saves with synthetic scientific records, without a model or analysis.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const store = require("../scripts/lib/v8/store.cjs"), records = require("../scripts/lib/v8/records.cjs");
const workflow = require("../scripts/lib/v8/workflow.cjs"), views = require("../scripts/lib/v8/views.cjs");
const ASSIGNMENT = { specialist_id: "design_worker", operation: "execution", design_id: "descriptive_association" };
const OFFER_SUMMARY = "You supplied two rows and made the contrast conditional on knowing the outcome definition.";
function project(t, { status = "open", conditional = false, assignment, composed = false } = {}) {
  const base = fs.realpathSync.native(os.tmpdir()), root = fs.mkdtempSync(path.join(base, "cc-authoring-efficient-"));
  t.after(() => {
    const resolved = fs.realpathSync.native(root);
    assert.equal(path.dirname(resolved), base); assert.ok(path.basename(resolved).startsWith("cc-authoring-efficient-"));
    fs.rmSync(resolved, { recursive: true, force: true });
  });
  store.init(root, { case: "authoring-efficiency" });
  const load = () => store.read(root), requests = [];
  const save = (op, data) => { const request = { at: store.token(load()), op, ...data }; requests.push(request); return store.submit(root, request); };
  const user = text => save("user_message", { text, source: "synthetic:user", complete: true }).entry_ref;
  const first = user("What can these two rows establish? Describe the contrast only if the outcome is defined.");
  fs.writeFileSync(path.join(root, "source.csv"), "x,y\n0,1\n1,2\n");
  const initial = save("knowledge", { user_message: first, updates: [
    { kind: "question", origin: "user", category: "analysis_modeling", statement: "What can these two rows establish?", status, reason: "Retain the qualified answer.", basis_refs: [first] },
    { kind: "question", origin: "consultant", category: "measurement_quality", statement: "How is the outcome defined?", status: "open", basis_refs: [first] },
    { kind: "scientific_decision", decision_kind: "target", statement: "Describe these rows with the stated limits.", status: "current", basis_refs: [first] },
    { kind: "evidence", evidence_kind: "file", source_ref: "source.csv", summary: "Two synthetic rows." }
  ], selection: { knowledge_refs: ["q1"], work_refs: [] }, next_action: { kind: "lead_only", reason: "Offer bounded work." } }).entry_ref;
  const scopeData = { action: "analysis", ...(assignment !== undefined ? { assignment } : {}),
    terms: { target: "Mean contrast.", population: "Two rows.", evidence: "The supplied file.", approach: "Description.", checks: [], outputs: "Notes.", claim_boundary: conditional ? "Only if the outcome is defined; no causal claim." : "No causal claim." },
    execution: { inputs: [{ source_ref: "f1", path: "source.csv" }], treatment: "x=1", comparator: "x=0", outcome: "y", timing: "Synthetic interval", estimand: "Difference", design_id: "descriptive_association", exclusions: [],
      ...(composed ? { additional_design_ids: ["single_time_observational"], identification_basis: { argument: "Combine descriptive and observational summaries.", assumptions: ["The rows use a common definition."], source_refs: ["f1"] } } : {}) }, basis_refs: ["d1", "f1"] };
  const scope = save("scope", scopeData).entry_ref;
  const prepare = (extra = {}) => save("reply_prepared", { responds_to: initial, response: {
    status: OFFER_SUMMARY,
    user_questions: [{ question_ref: "q1", status: { open: "pending", answered: "answered", retired: "withdrawn" }[status], answer: "The observed contrast is descriptive; the scientific interpretation remains limited.", basis_refs: [first], ...(status === "answered" ? { scope_ref: scope } : {}) }],
    questions: [{ question_ref: "q2", text: "How is the outcome defined?", why: "The definition determines interpretation." }],
    next_steps: [{ label: "Describe the rows", scope: conditional ? "Only after the outcome definition is established." : "Use the stated descriptive limits.", scope_ref: scope }], ...extra
  } });
  const offer = prepare(), before = user("Yes to N1 under the stated conditions.");
  const capture = (extra = {}, text = offer.response_markdown) => {
    fs.writeFileSync(path.join(root, "host.txt"), text);
    return save("reply_recorded", { prepared: offer.entry_ref, before_user: before, source: { kind: "host_capture", locator: "synthetic:host-export", message_path: "host.txt" }, items_from_prepared: true, ...extra });
  };
  return { root, load, save, user, first, initial, scopeData, scope, prepare, offer, before, capture, requests };
}
const journal = f => fs.readFileSync(path.join(f.root, "journal.jsonl"));
const entry = (f, ref) => f.load().entries.find(row => row.id === ref);

for (const composed of [false, true]) test("omitted analysis assignment equals the forced explicit assignment and can start authorized work" + (composed ? " with composed designs" : ""), t => {
  const f = project(t, { composed }), scope = entry(f, f.scope).data;
  assert.deepEqual(scope.assignment, { ...ASSIGNMENT, ...(composed ? { additional_design_ids: ["single_time_observational"] } : {}) });
  const explicit = structuredClone(f.scopeData); explicit.assignment = structuredClone(scope.assignment);
  assert.deepEqual(workflow.prepare(f.load(), "scope", explicit, "e100"), workflow.prepare(f.load(), "scope", f.scopeData, "e100"));
  const actual = f.capture().entry_ref;
  assert.notEqual(workflow.permission(f.load(), f.scope).status, "accepted");
  const decision = f.save("decision", { user_message: f.before, actual_reply: actual, item: "N1", scope: f.scope, choice: "accept",
    next_action: { kind: "specialist", scope_ref: f.scope, decision: "@entry", reason: "Execute selected bounded description." } }).entry_ref;
  assert.deepEqual(entry(f, decision).data.next_action.assignment, scope.assignment);
  assert.ok(f.save("start-run", { responds_to: decision, scope: f.scope, decision }).entry_ref);
});

test("omitted assignment resumes an unchanged accepted scope after an independent direction", t => {
  const full = { ...ASSIGNMENT, support_ids: ["statistical-validity"], strategy_ids: [] }, f = project(t, { assignment: full });
  const frozen = structuredClone(workflow.scopeFor(f.load(), f.scope)), actual = f.capture().entry_ref;
  const decision = f.save("decision", { user_message: f.before, actual_reply: actual, item: "N1", scope: f.scope, choice: "accept",
    next_action: { kind: "specialist", scope_ref: f.scope, decision: "@entry", reason: "Execute selected description." } }).entry_ref;
  const independentUser = f.user("First consider the scientific interpretation independently of the accepted description.");
  const independent = f.save("knowledge", { user_message: independentUser, next_action: { kind: "specialist",
    assignment: { specialist_id: "domain_expert", operation: "review" }, reason: "Consider an independent interpretation question." } }).entry_ref;
  assert.equal(workflow.latestDirection(f.load()).ref, independent);
  const resumeUser = f.user("Resume the original accepted description under its unchanged terms.");
  const resumed = f.save("knowledge", { user_message: resumeUser, next_action: { kind: "specialist", scope_ref: f.scope,
    decision, reason: "Resume the original accepted work." } }).entry_ref;
  assert.deepEqual(entry(f, resumed).data.next_action.assignment, full);
  assert.equal(entry(f, resumed).data.next_action.decision, decision);
  assert.equal(workflow.permission(f.load(), f.scope).decision_ref, decision);
  assert.equal(workflow.permission(f.load(), f.scope).status, "accepted");
  assert.deepEqual(workflow.scopeFor(f.load(), f.scope), frozen);
  const run = f.save("start-run", { responds_to: resumed, scope: f.scope, decision });
  const plan = JSON.parse(fs.readFileSync(path.join(f.root, run.plan_ref), "utf8"));
  assert.equal(plan.responds_to, resumed); assert.equal(plan.scope, f.scope); assert.equal(plan.decision, decision);
  assert.deepEqual(plan.basis_versions, frozen.basis_versions);
  assert.equal(f.load().entries.filter(row => row.type === "decision").length, 1);
  assert.deepEqual(workflow.scopeFor(f.load(), f.scope), frozen);
});

test("whole omitted direction and review assignments copy optional details without adding a permission gate", t => {
  const full = { ...ASSIGNMENT, support_ids: ["statistical-validity", "heterogeneous-effects"], strategy_ids: [] }, f = project(t, { assignment: full });
  const deferred = f.save("knowledge", { user_message: f.before, next_action: { kind: "specialist", scope_ref: f.scope, reason: "Record prospective work while selection is deferred." } }).entry_ref;
  assert.deepEqual(entry(f, deferred).data.next_action.assignment, full);
  assert.notEqual(workflow.permission(f.load(), f.scope).status, "accepted");
  const reviewData = { responds_to: deferred, summary: "Assess the descriptive plan.", question_addressed: "What would this description establish?", work_performed: ["Read the supplied plan."], findings: ["The plan makes no causal claim."] };
  const review = f.save("review", reviewData).entry_ref;
  assert.deepEqual(entry(f, review).data.assignment, full);
  assert.equal(entry(f, review).data.responds_to, deferred);
  assert.throws(() => f.save("review", reviewData), { code: "REVIEW_LIMIT" });
  const report = f.save("scope", { action: "report", terms: f.scopeData.terms, execution: { inputs: [], evidence_refs: ["f1"], format: "markdown" }, findings_refs: [review], basis_refs: ["d1"] }).entry_ref;
  assert.deepEqual(entry(f, report).data.assignment, { specialist_id: "report_writer", operation: "reporting" });
});

test("assignment shortcuts leave explicit assignments and ambiguous or indirect selection untouched", t => {
  const f = project(t), data = { ...f.scopeData, assignment: null };
  for (const assignment of [null, {}, { specialist_id: "design_worker" }, { ...ASSIGNMENT, design_id: "randomized_assignment" }]) {
    const before = journal(f); assert.throws(() => f.save("scope", { ...data, assignment })); assert.deepEqual(journal(f), before);
  }
  const missingDesign = structuredClone(f.scopeData); delete missingDesign.execution.design_id;
  const beforeMissingDesign = journal(f);
  assert.throws(() => f.save("scope", missingDesign), { code: "INVALID_INPUT", message: "execution.design_id must be nonempty text." });
  assert.deepEqual(journal(f), beforeMissingDesign);
  for (const design of [null, "", "unknown_design"]) {
    const value = structuredClone(f.scopeData); value.execution.design_id = design;
    assert.throws(() => f.save("scope", value));
  }
  for (const additional of [null, "randomized_assignment", ["single_time_observational", "single_time_observational"], ["unknown_design"]]) {
    const value = structuredClone(f.scopeData); value.execution.additional_design_ids = additional; assert.throws(() => f.save("scope", value));
  }
  assert.throws(() => f.save("scope", { ...f.scopeData, action: "discovery" }));
  assert.throws(() => f.save("knowledge", { user_message: f.before, next_action: { kind: "specialist", scope_ref: "@entry", reason: "Uncommitted scope." } }));
  assert.throws(() => f.save("knowledge", { user_message: f.before, next_action: { kind: "specialist", reason: "No selected scope." } }));
  const one = f.save("knowledge", { user_message: f.before, next_action: { kind: "specialist", assignment: ASSIGNMENT, reason: "One assignment." } }).entry_ref;
  const two = f.save("knowledge", { user_message: f.before, next_action: { kind: "specialist", assignment: { specialist_id: "domain_expert", operation: "review" }, reason: "Another assignment." } }).entry_ref;
  const review = { summary: "Read the plan.", question_addressed: "What is established?", work_performed: ["Read."], findings: ["Descriptive only."] };
  for (const responds_to of [f.initial, [one, two], f.offer.entry_ref]) assert.throws(() => f.save("review", { ...review, responds_to }));
  assert.throws(() => f.save("review", { ...review, responds_to: one, assignment: null }));
  assert.throws(() => f.save("review", { ...review, responds_to: one, assignment: { specialist_id: "domain_expert", operation: "review" } }), { code: "ASSIGNMENT_MISMATCH" });
  assert.throws(() => f.save("knowledge", { user_message: f.before, next_action: { kind: "specialist", scope_ref: f.scope, assignment: null, reason: "Explicit invalid value." } }));
});

for (const status of ["open", "answered", "retired"]) test("exact attributed capture maps the saved " + status + " disposition and survives an empty linked confirmation", t => {
  const f = project(t, { status }), first = f.capture().entry_ref, mapped = entry(f, first).data;
  assert.equal(Object.hasOwn(mapped, "items_from_prepared"), false);
  assert.equal(mapped.source.provenance, "attributed-host-export");
  assert.deepEqual(mapped.items.map(item => item.kind), ["summary", "answer", "question", "option"]);
  assert.deepEqual(mapped.items.map(item => item.label), [undefined, "A1", "Q1", "N1"]);
  const [summary, answer, question, option] = mapped.items;
  assert.deepEqual(summary, { kind: "summary", text: OFFER_SUMMARY });
  assert.ok(f.offer.response_markdown.startsWith("🔶 **[What has been done]**\n\n" + OFFER_SUMMARY + "\n\n"));
  assert.equal(answer.answer_status, { open: "pending", answered: "answered", retired: "withdrawn" }[status]);
  assert.equal(question.question_ref, "q2"); assert.equal(option.scope_ref, f.scope);
  assert.ok(mapped.items.every(item => !Object.hasOwn(item, "refs") && !Object.hasOwn(item, "source_path")));
  if (status === "answered") {
    assert.equal(answer.scope_ref, f.scope); assert.match(answer.text, /Full saved scope/);
    assert.match(option.text, /\[A1\]/);
  }
  const second = f.save("reply_recorded", { prepared: f.offer.entry_ref, before_user: f.before, capture_ref: first,
    source: { kind: "host_capture", locator: "synthetic:second-export", message_path: "host.txt" }, items: [] }).entry_ref;
  const resolved = workflow.currentReply(f.load(), second);
  assert.equal(resolved.status, "current"); assert.equal(resolved.delivery.ref, first); assert.deepEqual(resolved.delivery.items, mapped.items);
  const communicated = views.build(f.load()).sections.flatMap(section => section.items).find(item => item.kind === "question" && item.ref.startsWith("q1@"));
  assert.equal(communicated.communication.status, answer.answer_status);
});

test("native exact capture retains provenance and exact retry does not reopen its host transcript", t => {
  const f = project(t), transcript = path.join(f.root, "native.jsonl");
  fs.writeFileSync(transcript, JSON.stringify({ type: "assistant", sessionId: "session", uuid: "message", isSidechain: false,
    message: { role: "assistant", content: [{ type: "text", text: f.offer.response_markdown }] } }) + "\n");
  const actual = f.capture({ source: { kind: "host_capture", claude_capture: { transcript_path: transcript, session_id: "session", message_uuid: "message" } } });
  const request = f.requests.at(-1), saved = entry(f, actual.entry_ref).data;
  assert.equal(saved.source.provenance, "claude-code-record-v1"); assert.ok(saved.source.native_order_ref);
  fs.unlinkSync(transcript); const before = journal(f);
  assert.equal(store.submit(f.root, request).replayed, true); assert.deepEqual(journal(f), before);
  assert.throws(() => store.submit(f.root, { ...request, at: store.token(f.load()) }));
});

test("attributed exact retry retains its saved mapping even after source removal", t => {
  const f = project(t), actual = f.capture(), request = f.requests.at(-1); fs.unlinkSync(path.join(f.root, "host.txt"));
  assert.equal(store.submit(f.root, request).entry_ref, actual.entry_ref); assert.equal(store.submit(f.root, request).replayed, true);
  assert.throws(() => store.submit(f.root, { ...request, at: store.token(f.load()) }));
});

test("whole equality permits CRLF and one terminal LF but keeps ordinary per-item verbatim checks", t => {
  const f = project(t), shorthand = f.capture({}, f.offer.response_markdown.replace(/\n/g, "\r\n") + "\r\n").entry_ref;
  const ordinary = f.save("reply_recorded", { prepared: f.offer.entry_ref, before_user: f.before, capture_ref: shorthand,
    source: { kind: "host_capture", locator: "synthetic:ordinary-terminal-lf", message_path: "host.txt" }, items: structuredClone(entry(f, shorthand).data.items) }).entry_ref;
  assert.equal(workflow.currentReply(f.load(), ordinary).status, "current");
  assert.deepEqual(entry(f, ordinary).data.items, entry(f, shorthand).data.items);
  const g = project(t), trailing = g.save("reply_prepared", { responds_to: g.initial, response: {
    status: OFFER_SUMMARY,
    user_questions: [{ question_ref: "q1", status: "pending", answer: "A qualified answer.\n", basis_refs: [g.first] }] } });
  const trailingAnchor = g.user("Continue after the qualified answer.");
  fs.writeFileSync(path.join(g.root, "trailing.txt"), trailing.response_markdown.slice(0, -1)); const before = journal(g);
  assert.throws(() => g.save("reply_recorded", { prepared: trailing.entry_ref, before_user: trailingAnchor, source: { kind: "host_capture", locator: "synthetic:trailing", message_path: "trailing.txt" }, items_from_prepared: true }), { code: "CAPTURE_MAPPING_MISMATCH" });
  assert.deepEqual(journal(g), before);
});

for (const change of ["qualification", "paragraph", "link", "order", "two-lfs"]) test("changed " + change + " uses the manual actual-item path without appending the shortcut", t => {
  const f = project(t), changed = {
    qualification: f.offer.response_markdown.replace("descriptive;", "causal;"), paragraph: f.offer.response_markdown + "\n\nAnother claim.",
    link: f.offer.response_markdown.replace(/\[Full saved scope\]\(<[^>]+>\)/, "Scope link omitted"),
    order: f.offer.response_markdown.replace("[Q1]", "[Q2]"), "two-lfs": f.offer.response_markdown + "\n\n"
  }[change], before = journal(f);
  assert.throws(() => f.capture({}, changed), { code: "CAPTURE_MAPPING_MISMATCH" }); assert.deepEqual(journal(f), before);
  const actual = f.save("reply_recorded", { prepared: f.offer.entry_ref, before_user: f.before, source: { kind: "host_capture", locator: "synthetic:changed-actual", message_path: "host.txt" }, items: [{ kind: "other", text: changed }] });
  assert.equal(entry(f, actual.entry_ref).data.items[0].text, changed);
});

test("bad shorthand, item conflicts, unsupported sources and generated draft sources append nothing", t => {
  const f = project(t), before = journal(f);
  for (const extra of [{ items_from_prepared: false }, { items_from_prepared: "true" }, { items: [] },
    { source: { kind: "assistant_recorded", locator: "synthetic:attribution" } },
    { source: { kind: "host_capture", locator: "synthetic:draft", message_path: "replies/" + f.offer.entry_ref + ".md" } }]) {
    assert.throws(() => f.capture(extra)); assert.deepEqual(journal(f), before);
  }
  for (const [missing, code, message] of [
    ["prepared", "UNKNOWN_REFERENCE", "items_from_prepared requires an explicitly named saved prepared reply. Use an explicit item map otherwise."],
    ["before_user", "INVALID_INPUT", "items_from_prepared before_user must be nonempty text."]
  ]) {
    const request = { prepared: f.offer.entry_ref, before_user: f.before,
      source: { kind: "host_capture", locator: "synthetic:missing-anchor", message_path: "host.txt" }, items_from_prepared: true };
    delete request[missing];
    assert.throws(() => f.save("reply_recorded", request), { code, message }); assert.deepEqual(journal(f), before);
  }
  fs.unlinkSync(path.join(f.root, "host.txt"));
  assert.throws(() => f.save("reply_recorded", { prepared: f.offer.entry_ref, before_user: f.before, source: { kind: "host_capture", locator: "synthetic:missing", message_path: "host.txt" }, items_from_prepared: true }));
  const actual = f.save("reply_recorded", { before_user: f.before, source: { kind: "assistant_recorded", locator: "synthetic:actual-paraphrase" },
    items: [{ kind: "other", text: "The observed contrast remains descriptive, and the outcome definition remains unknown.", question_ref: "q1", answer_status: "pending" }] });
  assert.ok(actual.entry_ref);
});

test("saved answer disposition is retained when a later source changes the canonical question", t => {
  const f = project(t), { question_id, ...body } = records.resolve(f.load(), "q1").body;
  const update = f.save("knowledge", { user_message: f.before, updates: [{ entity: question_id, kind: "question", ...body, status: "answered", reason: "A later answer changes the current question disposition." }], next_action: { kind: "lead_only", reason: "Record the later answer." } });
  const actual = f.capture().entry_ref;
  const answer = entry(f, actual).data.items.find(item => item.kind === "answer" && item.question_ref === question_id);
  assert.equal(answer.answer_status, "pending");
  assert.equal(records.resolve(f.load(), "q1").event_ref, update.entry_ref);
  assert.equal(records.resolve(f.load(), "q1@" + f.initial).body.status, "open");
});

test("capture continuity does not fulfill an unresolved offered scientific condition or create permission", t => {
  const f = project(t, { conditional: true }), actual = f.capture().entry_ref;
  const condition = "Only if the outcome is defined";
  const waiting = f.save("decision", { user_message: f.before, actual_reply: actual, item: "N1", scope: f.scope, choice: "accept",
    next_action: { kind: "lead_only", scope_ref: f.scope, reason: "Retain selection while the outcome definition is missing.", question_refs: ["q2"], question_timing: [{ question_ref: "q2", timing: "before_work" }] } }).entry_ref;
  const held = workflow.scopePrerequisites(f.load(), f.scope); assert.ok(held.length);
  const before = journal(f); f.save("reply_recorded", { capture_ref: actual, prepared: f.offer.entry_ref, before_user: f.before,
    source: { kind: "host_capture", locator: "synthetic:confirm", message_path: "host.txt" }, items: [] });
  assert.deepEqual(workflow.scopePrerequisites(f.load(), f.scope), held);
  assert.throws(() => f.save("start-run", { responds_to: waiting, scope: f.scope, decision: waiting }));
  assert.equal(f.load().state.runs.length, 0); assert.ok(journal(f).length > before.length);
  assert.ok(workflow.currentReply(f.load(), actual).delivery.items.at(-1).text.includes(condition));
});

test("answer then stop retains qualified findings and work refs through capture confirmation", t => {
  const f = project(t), source = f.user("Assess the two supplied rows from 2026, tell me what they establish, then stop.");
  const handling = f.save("knowledge", { user_message: source,
    next_action: { kind: "specialist", assignment: { specialist_id: "domain_expert", operation: "review" }, reason: "Assess interpretation limits." } }).entry_ref;
  const assessed = f.save("review", { responds_to: handling, summary: "The file supports description only.", question_addressed: "What does the file establish?",
    work_performed: ["Read the file description."], findings: ["No causal effect is established."] }).entry_ref;
  const status = "I reviewed the file description and its limits as requested.";
  const finding = "The two supplied rows from 2026 support description only.";
  const draft = f.save("reply_prepared", { responds_to: handling,
    next_action: { kind: "wait", reason: "The researcher asked to stop after the answer." },
    response: { status, findings: { summary: finding, diagnostics: ["No allocation mechanism supplied."],
      limitations: ["No causal effect is established."], work_refs: [assessed] } } });
  assert.equal(workflow.latestDirection(f.load()).action.kind, "wait");
  const text = finding + "\n\nChecks: No allocation mechanism supplied.\n\nLimits: No causal effect is established.";
  assert.equal(draft.response_markdown,
    "🔶 **[What has been done]**\n\n" + status + "\n\n🔶 **[To answer your question]**\n\n[A1] 💬 " + text);
  const anchor = f.user("Continue discussing those findings."); fs.writeFileSync(path.join(f.root, "findings.txt"), draft.response_markdown);
  const mapped = f.save("reply_recorded", { prepared: draft.entry_ref, before_user: anchor, source: { kind: "host_capture", locator: "synthetic:findings", message_path: "findings.txt" }, items_from_prepared: true }).entry_ref;
  const second = f.save("reply_recorded", { capture_ref: mapped, source: { kind: "host_capture", locator: "synthetic:findings-confirmation", message_path: "findings.txt" } }).entry_ref;
  assert.deepEqual(workflow.currentReply(f.load(), second).delivery.items, [
    { kind: "summary", text: status }, { kind: "findings", text, label: "A1", work_refs: [assessed] }
  ]);
});

test("assistant interpretation, explicit corrections, capture conflicts and capture-only fallback keep their resolver rules", t => {
  const f = project(t), host = f.capture().entry_ref;
  const assistant = f.save("reply_recorded", { prepared: f.offer.entry_ref, before_user: f.before, capture_ref: host,
    source: { kind: "assistant_recorded", locator: "synthetic:assistant-map" }, items: [{ kind: "other", text: "The observed contrast is descriptive; the scientific interpretation remains limited.", question_ref: "q1", answer_status: "pending" }] }).entry_ref;
  const second = f.save("reply_recorded", { capture_ref: host, source: { kind: "host_capture", locator: "synthetic:confirm", message_path: "host.txt" }, items: [] }).entry_ref;
  assert.equal(workflow.currentReply(f.load(), second).delivery.ref, assistant);
  const correction = f.save("reply_recorded", { capture_ref: host, supersedes_recording_ref: assistant, source: { kind: "assistant_recorded", locator: "synthetic:corrected-map" },
    before_user: f.before, items: [{ kind: "answer", label: "A1", text: "The observed contrast is descriptive; the scientific interpretation remains limited.", question_ref: "q1", answer_status: "pending" }] }).entry_ref;
  assert.equal(workflow.currentReply(f.load(), second).delivery.ref, correction);
  fs.writeFileSync(path.join(f.root, "conflict.txt"), "Different captured actual wording.");
  const conflict = f.save("reply_recorded", { capture_ref: host, source: { kind: "host_capture", locator: "synthetic:conflict", message_path: "conflict.txt" }, items: [] }).entry_ref;
  assert.equal(workflow.currentReply(f.load(), conflict).status, "conflict");
  const g = project(t); fs.writeFileSync(path.join(g.root, "empty.txt"), g.offer.response_markdown);
  const empty = g.save("reply_recorded", { source: { kind: "host_capture", locator: "synthetic:unmapped", message_path: "empty.txt" }, items: [] }).entry_ref;
  assert.deepEqual(workflow.currentReply(g.load(), empty).delivery.items, []);
});
