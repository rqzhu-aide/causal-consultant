"use strict";
// Isolated authoring and generated-export fixtures. No model or estimator runs.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const { main } = require("../scripts/project.cjs");
const store = require("../scripts/lib/v8/store.cjs"), workflow = require("../scripts/lib/v8/workflow.cjs");
const { CATALOG } = require("../scripts/lib/model.cjs");
const { sha256 } = require("../scripts/lib/files.cjs");

function project(t, initialize = true) {
  const base = fs.realpathSync.native(os.tmpdir()), root = fs.mkdtempSync(path.join(base, "cc-v8-help-exports-"));
  t.after(() => {
    const resolved = fs.realpathSync.native(root);
    assert.equal(path.dirname(resolved), base);
    assert.ok(path.basename(resolved).startsWith("cc-v8-help-exports-"));
    fs.rmSync(resolved, { recursive: true, force: true });
  });
  if (!initialize) return { root };
  store.init(root, { case: "help-exports" });
  const load = () => store.read(root);
  const request = (op, content) => ({ at: store.token(load()), op, ...content });
  const save = (op, content) => store.submit(root, request(op, content));
  const user = text => save("user_message", { text, source: "synthetic:user", complete: true }).entry_ref;
  const first = user("Describe this synthetic source and its recorded outcome contrast without a causal interpretation.");
  fs.writeFileSync(path.join(root, "source.csv"), "x,y\n0,1\n1,2\n");
  const initial = save("knowledge", { user_message: first, updates: [
    { kind: "scientific_decision", decision_kind: "target", statement: "Describe the synthetic source and its recorded outcome contrast.", status: "current", basis_refs: [first] },
    { kind: "evidence", evidence_kind: "file", source_ref: "source.csv", source_sha256: sha256(fs.readFileSync(path.join(root, "source.csv"))), summary: "Two synthetic rows with x and y.", limitations: ["No treatment assignment or outcome timing is independently established."] }
  ], next_action: { kind: "lead_only", reason: "Offer bounded descriptive work." } }).entry_ref;
  return { root, load, request, save, user, first, initial };
}
function help(op, action) {
  return main(["help", "submit", "--op", op, ...(action ? ["--action", action] : [])]);
}
function complete(example, replacements) {
  const visit = value => {
    if (Array.isArray(value)) return value.map(visit);
    if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, visit(child)]));
    if (typeof value === "string" && /^<[^>]+>$/.test(value)) {
      assert.ok(Object.hasOwn(replacements, value), "Unfilled help placeholder: " + value);
      return structuredClone(replacements[value]);
    }
    return value;
  };
  return visit(example);
}
function scopeRequest(f, action = "analysis", options = {}) {
  return complete(help("scope", action).example_input, {
    "<state_token>": store.token(f.load()), "<explicit scientific target>": "Describe the synthetic recorded outcome contrast.",
    "<target population>": "The two supplied synthetic rows.", "<available evidence and limits>": "source.csv contains x and y; the timing is synthetic.",
    "<chosen estimator or synthesis approach>": action === "analysis" ? "Difference of recorded group means." : "Summarize the source inspection and its limits.",
    "<scientific check>": "Check row counts and missing x or y.", "<intended outputs>": "A qualified descriptive note.",
    "<permitted interpretation and limits>": "Association in the supplied synthetic rows only; no causal claim.",
    "<input-evidence>": "f1", "<input-source-locator>": "source.csv", "<source-path-from-case-root>": options.sourcePath || "source.csv",
    "<treatment definition>": "x=1", "<comparator definition>": "x=0", "<outcome definition>": "Recorded y",
    "<measurement and follow-up timing>": "Synthetic same-time measurements.", "<estimand>": "Difference of recorded group means.",
    "<chosen-design-from-allowed-catalog>": "descriptive_association", "<current-source-linked-target-decision>": "d1",
    "<report format>": "markdown", "<existing-assessed-work>": options.findings
  });
}
function submitExample(f, request) {
  const input = path.join(f.root, "request.json");
  fs.writeFileSync(input, JSON.stringify(request));
  return main(["submit", "--project-root", f.root, "--input", input]);
}
function rejectUnchanged(f, action, code) {
  const before = fs.readFileSync(path.join(f.root, "journal.jsonl"));
  assert.throws(action, code ? { code } : undefined);
  assert.deepEqual(fs.readFileSync(path.join(f.root, "journal.jsonl")), before);
}
function inspection(f) {
  const assignment = { specialist_id: "data_audit", operation: "review" };
  const source = f.user("Inspect the source rows and assess their descriptive limitations.");
  const handling = f.save("knowledge", { user_message: source,
    next_action: { kind: "specialist", assignment, reason: "Inspect the source rather than estimate an effect." } }).entry_ref;
  const run = f.save("start-run", { responds_to: handling, plan: {
    kind: "audit", objective: "Inspect the supplied synthetic rows.", claim_boundary: "Source inspection only.",
    inputs: [{ source_ref: "f1", path: "source.csv" }], question: "How many records are supplied and what do they establish?", diagnostics: ["Count rows."]
  } }).entry_ref;
  const rows = fs.readFileSync(path.join(f.root, "source.csv"), "utf8").trim().split("\n").length - 1;
  f.save("write-run-file", { run, path: "inspection.txt", content: rows + " synthetic records; no causal conclusion.\n" });
  f.save("write-run-file", { run, path: "row-count.json", content: JSON.stringify({ rows }) + "\n" });
  f.save("finalize-run", { run, code_paths: [], output_paths: ["inspection.txt"], diagnostic_paths: ["row-count.json"], environment: { node: process.version }, deviations: [] });
  const request = complete(help("review").example_input, {
    "<state_token>": store.token(f.load()), "<selected-specialist-handling-entry>": handling,
    "<bounded assessment and its main qualification>": "Two synthetic records support source description only.",
    "<question actually assessed>": "How many source records are supplied and what do they establish?",
    "<work actually performed>": "Read the source and assessed the retained row-count inspection.",
    "<finding supported by that work>": "The source contains two synthetic records.", "<remaining scientific limitation>": "No assignment or timing conclusion.",
    "<supporting-evidence>": "f1", "<assessed-run>": run
  });
  const review = submitExample(f, request).entry_ref;
  return { handling, run, review, assignment, request };
}
function replacementsDuring(action) {
  const rename = fs.renameSync, destinations = [];
  fs.renameSync = function (from, to) { destinations.push(String(to)); return rename.apply(this, arguments); };
  try { return { result: action(), destinations }; }
  finally { fs.renameSync = rename; }
}
const scopeWrites = result => result.destinations.filter(destination => path.basename(path.dirname(destination)) === "scopes");

test("selected v8 submit help is project-free, catalog-backed and compatible with existing help", t => {
  const exists = fs.existsSync;
  fs.existsSync = () => { throw new Error("Help attempted a project lookup."); };
  try {
    for (const [op, action] of [["scope", "analysis"], ["scope", "report"], ["review"]]) {
      const selected = help(op, action);
      assert.equal(selected.journal_format, store.FORMAT);
      assert.deepEqual(selected.allowed_catalog, CATALOG);
      assert.equal(selected.example_input.op, op);
      assert.match(selected.source_paths, /case root/);
    }
    for (const argv of [
      ["help", "submit", "--op", "scope"], ["help", "submit", "--op", "scope", "--action", "discovery"],
      ["help", "submit", "--op", "review", "--action", "report"], ["help", "submit", "--op", "unknown"],
      ["help", "status", "--op", "review"], ["help", "submit", "--op"],
      ["help", "submit", "--op", "review", "--op", "review"], ["help", "submit", "--action", "analysis"],
      ["help", "submit", "--op", "review", "--project-root", "not-a-project"]
    ]) assert.throws(() => main(argv), { code: "INVALID_INPUT" });
  } finally { fs.existsSync = exists; }
  const selected = help("scope", "analysis");
  selected.allowed_catalog.designs.length = 0;
  assert.ok(help("scope", "analysis").allowed_catalog.designs.length);
  for (const command of main(["help"]).commands) assert.deepEqual(main(["help", command]), main([command, "--help"]));
  assert.equal(main(["help", "observe-exchange"]).reference, "references/delivery.md");
  assert.deepEqual(main(["--help"]), main(["help"]));
  const f = project(t, false), input = path.join(f.root, "init.json");
  fs.writeFileSync(input, JSON.stringify({ format: "v7", project_id: "legacy-help", event_id: "event-init" }));
  assert.equal(main(["init", "--project-root", f.root, "--input", input]).ok, true);
  assert.equal(store.formatAt(f.root), "v7");
  assert.equal(main(["status", "--project-root", f.root]).project.state_meta.project_id, "legacy-help");
  assert.equal(main(["help", "submit"]).legacy_v7_example.op, "memory_updated");
});

for (const absolute of [false, true]) test("completed analysis help validates with " + (absolute ? "absolute" : "case-relative") + " sources", t => {
  const f = project(t), request = scopeRequest(f, "analysis", { sourcePath: absolute ? path.join(f.root, "source.csv") : "source.csv" });
  const scope = submitExample(f, request).entry_ref, saved = workflow.scopeFor(f.load(), scope);
  assert.deepEqual(saved.assignment, { specialist_id: "design_worker", operation: "execution", design_id: "descriptive_association" });
  assert.equal(saved.terms.outputs, request.terms.outputs);
  assert.equal(saved.execution.inputs[0].path, request.execution.inputs[0].path);
  assert.match(saved.execution.inputs[0].sha256, /^[a-f0-9]{64}$/);
  assert.equal(workflow.permission(f.load(), scope).status, "offered");
  rejectUnchanged(f, () => f.save("start-run", { responds_to: f.initial, scope, decision: f.initial }));
  assert.equal(f.load().state.runs.length, 0);
});

test("accepted analysis help retains its frozen source and rejects changed originals after start", t => {
  const f = project(t), scope = submitExample(f, scopeRequest(f, "analysis")).entry_ref;
  const frozen = structuredClone(workflow.scopeFor(f.load(), scope));
  assert.equal(frozen.execution.inputs[0].source_ref, "source.csv");
  const offer = f.save("reply_prepared", { responds_to: f.initial, response: {
    status: "You asked for a description of the two supplied rows and their outcome contrast.",
    next_steps: [{ kind: "action", actor: "consultant", label: "Describe rows", scope: "Proceed under the saved descriptive terms.", scope_ref: scope }]
  } });
  const accepted = f.user("Yes to N1 under the saved descriptive terms.");
  const actual = f.save("reply_recorded", { prepared: offer.entry_ref, before_user: accepted,
    source: { kind: "assistant_recorded", locator: "synthetic:analysis-offer" }, items: [
      { kind: "option", label: "N1", text: offer.response_markdown.split("[N1] ")[1].trim(), scope_ref: scope }
    ] }).entry_ref;
  const decision = f.save("decision", { user_message: accepted, actual_reply: actual, item: "N1", scope, choice: "accept",
    next_action: { kind: "specialist", scope_ref: scope, decision: "@entry", reason: "Execute the accepted description." } }).entry_ref;
  const run = f.save("start-run", { responds_to: decision, scope, decision });
  const planPath = path.join(f.root, run.plan_ref), planBytes = fs.readFileSync(planPath), plan = JSON.parse(planBytes);
  assert.equal(plan.inputs[0].source_ref, "source.csv");
  assert.equal(plan.inputs[0].source_sha256, frozen.execution.inputs[0].sha256);
  fs.writeFileSync(path.join(f.root, "source.csv"), "x,y\n0,9\n1,8\n");
  rejectUnchanged(f, () => f.save("write-run-file", { run: run.entry_ref, path: "changed-source.txt", content: "Must not be saved.\n" }), "SOURCE_CHANGED");
  assert.equal(fs.existsSync(path.join(f.root, "runs", run.entry_ref, "changed-source.txt")), false);
  assert.deepEqual(fs.readFileSync(planPath), planBytes);
  assert.deepEqual(workflow.scopeFor(f.load(), scope), frozen);
});

test("completed review and report help retain selected assessment, findings and permission boundaries", t => {
  const f = project(t), assessed = inspection(f), savedReview = f.load().entries.find(entry => entry.id === assessed.review);
  assert.deepEqual(savedReview.data.assignment, assessed.assignment);
  assert.deepEqual(savedReview.data.work_refs, [assessed.run]);
  assert.equal(savedReview.data.responds_to, assessed.handling);
  fs.writeFileSync(path.join(f.root, "different.csv"), "x,y\n0,9\n1,8\n");
  rejectUnchanged(f, () => submitExample(f, scopeRequest(f, "report", { findings: assessed.review, sourcePath: "different.csv" })), "SOURCE_CHANGED");
  const scope = submitExample(f, scopeRequest(f, "report", { findings: assessed.review })).entry_ref;
  assert.deepEqual(workflow.scopeFor(f.load(), scope).assignment, { specialist_id: "report_writer", operation: "reporting" });
  assert.deepEqual(workflow.scopeFor(f.load(), scope).findings_refs, [assessed.review]);
  assert.equal(workflow.scopeFor(f.load(), scope).execution.inputs[0].source_ref, "source.csv");
  assert.equal(workflow.scopeFor(f.load(), scope).execution.inputs[0].sha256, f.load().state.evidence[0].source_sha256);
  assert.equal(workflow.permission(f.load(), scope).status, "offered");
  assert.equal(f.load().state.runs.length, 1, "Saving review/report help creates no report run.");
  rejectUnchanged(f, () => f.save("review", { ...assessed.request, at: store.token(f.load()), summary: "A second assessment of the same round." }), "REVIEW_LIMIT");
});

test("help examples keep ordinary shape, source and scientific-basis rejections", t => {
  const f = project(t);
  for (const [mutate, code] of [
    [request => { request.terms.outputs = []; }, "INVALID_INPUT"],
    [request => { request.terms.checks = "Count rows."; }, "INVALID_INPUT"],
    [request => { request.execution.exclusions = "None."; }, "INVALID_INPUT"],
    [request => { request.execution.design_id = "invented_design"; }, "INVALID_INPUT"],
    [request => { request.basis_refs = ["f1"]; }, "MISSING_TARGET_BINDING"],
    [request => { request.execution.inputs[0].path = "not-the-source.csv"; }, "ENOENT"],
    [request => { request.execution.population = request.terms.population; }, "DUPLICATE_SCOPE_TERM"]
  ]) {
    const request = scopeRequest(f); mutate(request);
    rejectUnchanged(f, () => submitExample(f, request), code);
  }
  const report = scopeRequest(f, "report", { findings: "f1" });
  rejectUnchanged(f, () => submitExample(f, report), "INVALID_FINDINGS");
  assert.equal(f.load().state.action_scopes.length, 0);
});

test("equal scope exports avoid replacement while new, missing and corrupt exports are written", t => {
  const f = project(t), first = submitExample(f, scopeRequest(f)).entry_ref;
  const destination = path.join(f.root, "scopes", first + ".md"), frozen = structuredClone(f.load().state.action_scopes);
  // Preserve existing serialization: first replay may reorder JSON object keys.
  // The optimization applies only once full expected bytes are already equal.
  store.recover(f.root);
  const expected = fs.readFileSync(destination);
  const unrelated = replacementsDuring(() => f.user("Explain the descriptive interpretation."));
  assert.deepEqual(scopeWrites(unrelated), []);
  assert.deepEqual(unrelated.destinations.map(file => path.basename(file)).sort(), ["case-brief.md", "index.html", "project.yaml"]);
  assert.deepEqual(f.load().state.action_scopes, frozen);
  const second = replacementsDuring(() => submitExample(f, scopeRequest(f)));
  assert.deepEqual(scopeWrites(second), [path.join(f.root, "scopes", second.result.entry_ref + ".md")]);
  store.recover(f.root);
  fs.unlinkSync(destination);
  const missing = replacementsDuring(() => f.user("Retain the original scope."));
  assert.deepEqual(scopeWrites(missing), [destination]);
  assert.ok(fs.readFileSync(destination).equals(expected));
  fs.writeFileSync(destination, "Corrupted generated content.\n");
  const beforeRecovery = fs.readFileSync(path.join(f.root, "journal.jsonl"));
  const repaired = replacementsDuring(() => store.recover(f.root));
  assert.deepEqual(scopeWrites(repaired), [destination]);
  assert.ok(fs.readFileSync(destination).equals(expected));
  assert.deepEqual(fs.readFileSync(path.join(f.root, "journal.jsonl")), beforeRecovery);
  assert.deepEqual(scopeWrites(replacementsDuring(() => store.recover(f.root))), []);
});

for (const unsafe of ["hardlink", "directory"]) test("equal-looking " + unsafe + " scope paths retain committed warnings and recovery", t => {
  const f = project(t), scope = submitExample(f, scopeRequest(f)).entry_ref;
  store.recover(f.root);
  const destination = path.join(f.root, "scopes", scope + ".md"), expected = fs.readFileSync(destination), frozen = structuredClone(f.load().state.action_scopes);
  fs.unlinkSync(destination);
  const linked = path.join(f.root, "equal-scope.md");
  if (unsafe === "hardlink") { fs.writeFileSync(linked, expected); fs.linkSync(linked, destination); }
  else fs.mkdirSync(destination);
  const request = f.request("user_message", { text: "An unrelated valid retained message.", source: "synthetic:user", complete: true });
  const outcome = replacementsDuring(() => store.submit(f.root, request));
  assert.equal(outcome.result.committed, true);
  assert.equal(outcome.result.scope_export_error.code, "UNSAFE_PATH");
  assert.match(outcome.result.warning, /History is committed/);
  assert.deepEqual(scopeWrites(outcome), []);
  assert.deepEqual(f.load().state.action_scopes, frozen);
  const committed = fs.readFileSync(path.join(f.root, "journal.jsonl"));
  if (unsafe === "hardlink") { assert.ok(fs.readFileSync(linked).equals(expected)); fs.unlinkSync(destination); }
  else fs.rmdirSync(destination);
  const retry = replacementsDuring(() => store.submit(f.root, request));
  assert.equal(retry.result.replayed, true);
  assert.equal(retry.result.scope_export_error, undefined);
  assert.deepEqual(scopeWrites(retry), [destination]);
  assert.ok(fs.readFileSync(destination).equals(expected));
  assert.deepEqual(fs.readFileSync(path.join(f.root, "journal.jsonl")), committed);
});

test("scope read errors other than ENOENT preserve warnings without replacing bytes", t => {
  const f = project(t), scope = submitExample(f, scopeRequest(f)).entry_ref;
  store.recover(f.root);
  const destination = path.join(f.root, "scopes", scope + ".md"), expected = fs.readFileSync(destination), read = fs.readFileSync;
  fs.readFileSync = function (file) {
    if (String(file) === destination) { const error = new Error("Synthetic inaccessible scope export."); error.code = "EACCES"; throw error; }
    return read.apply(this, arguments);
  };
  let outcome;
  try { outcome = replacementsDuring(() => f.save("user_message", { text: "Keep this source message despite the export error.", source: "synthetic:user", complete: true })); }
  finally { fs.readFileSync = read; }
  assert.equal(outcome.result.committed, true);
  assert.equal(outcome.result.scope_export_error.code, "EACCES");
  assert.deepEqual(scopeWrites(outcome), []);
  assert.ok(fs.readFileSync(destination).equals(expected));
  assert.equal(store.recover(f.root).scope_export_error, undefined);
});
