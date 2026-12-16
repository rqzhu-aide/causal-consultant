"use strict";
// Synthetic committed records exercise interface metadata, not scientific behavior.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const store = require("../scripts/lib/v8/store.cjs"), views = require("../scripts/lib/v8/views.cjs");
const workflow = require("../scripts/lib/v8/workflow.cjs");
const REMAINDER = "How was the outcome defined?";
const QUALIFICATION = "Timing is reported, while measurement meaning remains unknown.";
const SUMMARY = "You reported that the outcome was measured in 2024. Its definition remains unknown.";

function project(t) {
  const base = fs.realpathSync.native(os.tmpdir()), root = fs.mkdtempSync(path.join(base, "cc-v8-guidance-"));
  t.after(() => {
    const resolved = fs.realpathSync.native(root);
    assert.equal(path.dirname(resolved), base);
    assert.ok(path.basename(resolved).startsWith("cc-v8-guidance-"));
    fs.rmSync(resolved, { recursive: true, force: true });
  });
  store.init(root, { case: "closeout-guidance" });
  const load = () => store.read(root);
  const request = (op, content) => ({ at: store.token(load()), op, ...content });
  const save = (op, content) => store.submit(root, request(op, content));
  const user = save("user_message", { text: "Assess the outcome. It was measured in 2024, but I do not know its definition.",
    source: "synthetic:user", complete: true }).entry_ref;
  const handling = save("knowledge", { user_message: user, updates: [
    { as: "target", kind: "scientific_decision", decision_kind: "target", statement: "Assess the synthetic outcome.", status: "current", basis_refs: [user] },
    { as: "source", kind: "evidence", evidence_kind: "user_statement", source_ref: user,
      summary: "The outcome was reportedly measured in 2024.", limitations: [QUALIFICATION] },
    { as: "question", kind: "question", origin: "consultant", category: "measurement_quality",
      statement: "When and how was the outcome measured?", status: "open", reason: QUALIFICATION,
      basis_refs: [user], resolution: { answer_refs: ["@source"], remaining: [REMAINDER] } },
    { as: "route", kind: "route", target: "The synthetic outcome.", approach: "Conditional description.", status: "conditional",
      reason: QUALIFICATION, evidence_for: ["@source"], unmet_requirements: [REMAINDER] }
  ], overview: { objective: { ref: "@target" } },
  selection: { knowledge_refs: ["@source", "@question", "@route"], work_refs: [] },
  next_action: { kind: "lead_only", reason: "Explain the remaining measurement limit." } }).entry_ref;
  const draft = () => request("reply_prepared", { responds_to: handling, response: {
    status: SUMMARY,
    // Exercise an existing nonempty advisory without changing its words or budget.
    explanations: [{ text: "Synthetic diagnostic token ".repeat(18).trim(), basis_refs: ["f1"] }]
  } });
  return { root, load, request, save, user, handling, draft };
}
const journal = f => fs.readFileSync(path.join(f.root, "journal.jsonl"));
const rendered = (f, ref) => workflow.render(f.load(), f.load().entries.find(entry => entry.id === ref));
function unchangedRender(result, expected) {
  for (const [key, value] of Object.entries(expected)) assert.deepEqual(result[key], value);
  assert.ok(expected.response_diagnostics.length);
  assert.doesNotMatch(result.response_markdown, /delivery_guidance|Assistant guidance:|Drafts cannot prove delivery|first diamond/);
  assert.match(result.delivery_guidance, /Send only `response_markdown` or the rendered file contents/);
  assert.match(result.delivery_guidance, /first diamond through the last line\.$/);
}

test("brief guidance is shared metadata while selected content, partial answers and exact lookup stay intact", t => {
  const f = project(t), loaded = f.load(), before = { ...structuredClone(loaded),
    tail: Buffer.from(loaded.tail), committed_bytes: Buffer.from(loaded.committed_bytes) }, bytes = journal(f);
  const context = store.context(f.root), view = views.build(loaded);
  assert.equal(typeof context.assistant_guidance, "string");
  assert.equal(view.markdown.match(/^Assistant guidance: (.+)$/m)[1], context.assistant_guidance);
  assert.ok(view.markdown.indexOf("Journal snapshot:") < view.markdown.indexOf("Assistant guidance:"));
  assert.ok(view.markdown.indexOf("Assistant guidance:") < view.markdown.indexOf("## Purpose"));
  assert.deepEqual(context.sections, view.sections);
  assert.deepEqual(context.sections.map(section => section.id),
    ["purpose", "user_context", "understanding", "questions", "choices", "work"]);
  assert.equal(context.state_token, store.token(loaded));
  assert.equal(context.journal_snapshot, f.handling);
  assert.deepEqual(loaded.state.case_brief, { knowledge_refs: ["f1", "q1", "r1"], work_refs: [] });
  const items = context.sections.flatMap(section => section.items);
  const partial = items.find(item => item.kind === "question");
  assert.equal(partial.ref, "q1@" + f.handling);
  assert.equal(partial.status, "open");
  assert.equal(partial.reason, QUALIFICATION);
  assert.deepEqual(partial.remaining, [REMAINDER]);
  assert.deepEqual(partial.supported_by, [{ ref: "f1@" + f.handling }]);
  assert.deepEqual(partial.basis_refs, [f.user]);
  assert.ok(items.some(item => item.ref === "f1@" + f.handling && item.limitations.includes(QUALIFICATION)));
  assert.ok(items.some(item => item.ref === "r1@" + f.handling && item.unmet_requirements.includes(REMAINDER)));
  assert.equal(JSON.stringify(context.sections).includes(context.assistant_guidance), false);
  for (const request of [{ mode: "record", refs: ["q1@" + f.handling] },
    { mode: "focused", focus_refs: ["q1"] }, { mode: "status" }]) {
    const exact = store.context(f.root, request);
    assert.equal(Object.hasOwn(exact, "assistant_guidance"), false);
    if (exact.records) assert.deepEqual(exact.records.find(item => item.kind === "question").body.resolution,
      { answer_refs: ["f1"], remaining: [REMAINDER] });
  }
  assert.equal(fs.readFileSync(path.join(f.root, "case-brief.md"), "utf8"), view.markdown);
  assert.deepEqual(loaded, before);
  assert.deepEqual(f.load().state, before.state);
  assert.deepEqual(journal(f), bytes);
  assert.equal(journal(f).includes(Buffer.from(context.assistant_guidance)), false);
});

test("settled briefing use and unresolved causal target resume separately from the same handling save", t => {
  const f = project(t);
  const goal = "Did the program improve household welfare across the state?";
  const target = "The statewide household welfare effect remains unresolved.";
  const stale = "The statewide household welfare effect remains unresolved. The briefing framing is still open.";
  const intendedUse = "Brief officials using national evidence with its limits for this state.";
  const original = f.save("user_message", { text: goal, source: "synthetic:original-goal", complete: true }).entry_ref;
  const deferred = f.save("knowledge", { user_message: original, updates: [
    { entity: "d1", kind: "scientific_decision", decision_kind: "target", statement: stale,
      status: "current", basis_refs: [original] },
    { as: "briefing", kind: "question", origin: "consultant", category: "interpretation_alternatives",
      statement: "What should the officials' briefing emphasize?", status: "open", basis_refs: [original] }
  ], overview: { objective: { ref: original, field: "text" }, causal_target: { ref: "d1" } } });
  assert.match(views.build(f.load()).markdown, /briefing framing is still open/);
  const choice = f.save("user_message", { text: "Use the national evidence with that limit. We can leave local analysis for later.",
    source: "synthetic:chosen-framing", complete: true }).entry_ref;
  const before = journal(f);
  const saved = f.save("knowledge", { user_message: choice, updates: [
    { entity: "d1", kind: "scientific_decision", decision_kind: "target", statement: target,
      status: "current", basis_refs: [original] },
    { entity: deferred.authoring_refs.briefing, kind: "question", origin: "consultant", category: "interpretation_alternatives",
      statement: "What should the officials' briefing emphasize?", status: "answered",
      reason: "The researcher selected national evidence with the applicability limit.", basis_refs: [original],
      resolution: { answer_refs: [choice], remaining: [] } },
    { as: "reporting_choice", kind: "scientific_decision", decision_kind: "reporting", statement: intendedUse,
      status: "current", user_contribution_refs: [choice] }
  ], overview: { intended_use: { ref: "@reporting_choice" } } });
  const brief = store.context(f.root), purpose = brief.sections.find(section => section.id === "purpose").items;
  assert.deepEqual(Object.fromEntries(purpose.map(item => [item.field, item.text])),
    { objective: goal, causal_target: target, intended_use: intendedUse });
  assert.ok(purpose.find(item => item.field === "intended_use").refs.includes(saved.authoring_refs.reporting_choice + "@" + saved.entry_ref));
  assert.ok(!brief.sections.find(section => section.id === "questions").items.some(item =>
    item.ref?.startsWith(deferred.authoring_refs.briefing + "@")));
  const markdown = fs.readFileSync(path.join(f.root, "case-brief.md"), "utf8");
  assert.ok(markdown.includes("Intended use: " + intendedUse));
  assert.doesNotMatch(markdown, /briefing framing is still open/);
  assert.deepEqual(journal(f).subarray(0, before.length), before);
  assert.equal(store.context(f.root, { mode: "record", refs: ["d1@" + deferred.entry_ref] }).records[0].body.statement, stale);
  assert.equal(store.status(f.root).state.action_decisions.length, 0);
});

test("prepared receipt preserves rendered bytes and diagnostics, including an old exact retry after a pause", t => {
  const f = project(t), request = f.draft(), result = store.submit(f.root, request), expected = rendered(f, result.entry_ref);
  unchangedRender(result, expected);
  assert.equal(result.committed, true);
  assert.equal(typeof result.delivery_guidance, "string");
  assert.ok(result.delivery_guidance.startsWith("After the Lead closeout readback, if this rendered draft is still the intended reply,"));
  assert.equal(Object.hasOwn(result, "response_export_error"), false);
  assert.equal(result.response_path, path.join(f.root, "replies", result.entry_ref + ".md"));
  assert.equal(fs.readFileSync(result.response_path, "utf8"), expected.response_markdown + "\n");
  const user = f.save("user_message", { text: "Pause here.", source: "synthetic:pause", complete: true }).entry_ref;
  f.save("knowledge", { user_message: user, next_action: { kind: "wait", reason: "The user requested a pause." } });
  const before = f.load(), bytes = journal(f), retry = store.submit(f.root, request);
  unchangedRender(retry, expected);
  assert.equal(retry.replayed, true);
  assert.equal(retry.entry_ref, result.entry_ref);
  assert.equal(retry.delivery_guidance, result.delivery_guidance);
  assert.equal(retry.state_token, store.token(before));
  assert.equal(workflow.latestDirection(f.load()).action.kind, "wait");
  assert.equal(f.load().entries.some(entry => entry.type === "reply_recorded"), false);
  assert.deepEqual(f.load().state, before.state);
  assert.deepEqual(journal(f), bytes);
  assert.equal(bytes.includes(Buffer.from(result.delivery_guidance)), false);
});

test("delivery guidance preserves a historical opening without suggesting a diamond", t => {
  const f = project(t), render = workflow.render;
  t.mock.method(workflow, "render", (loaded, entry) =>
    render(loaded, { ...entry, data: { ...entry.data, renderer: "lead-markdown-v12" } }));
  const result = store.submit(f.root, f.draft());
  assert.doesNotMatch(result.response_markdown, /^🔶/);
  assert.doesNotMatch(result.delivery_guidance, /diamond/);
  assert.equal(fs.readFileSync(result.response_path, "utf8"), result.response_markdown + "\n");
});

for (const failure of ["directory", "write"]) test("rendered receipt retains its guidance and diagnostics after " + failure + " export failure", t => {
  const f = project(t), request = f.draft(), ref = "e" + (f.load().entries.length + 1);
  const replies = path.join(f.root, "replies"), target = path.join(replies, ref + ".md");
  if (failure === "directory") fs.writeFileSync(replies, "A retained file blocks directory creation.\n");
  else fs.mkdirSync(target, { recursive: true });
  const result = store.submit(f.root, request), expected = rendered(f, result.entry_ref), before = f.load(), bytes = journal(f);
  unchangedRender(result, expected);
  assert.equal(result.committed, true);
  assert.equal(typeof result.delivery_guidance, "string");
  assert.equal(Object.hasOwn(result, "response_path"), false);
  assert.equal(typeof result.response_export_error.code, "string");
  assert.ok(result.response_export_error.message);
  if (failure === "directory") assert.match(fs.readFileSync(replies, "utf8"), /retained file/);
  else assert.ok(fs.statSync(target).isDirectory());
  const retry = store.submit(f.root, request);
  assert.equal(retry.replayed, true);
  unchangedRender(retry, expected);
  assert.equal(retry.delivery_guidance, result.delivery_guidance);
  assert.equal(Object.hasOwn(retry, "response_path"), false);
  assert.deepEqual(f.load().state, before.state);
  assert.deepEqual(journal(f), bytes);
  assert.equal(bytes.includes(Buffer.from(result.delivery_guidance)), false);
});

for (const failure of ["throw", "missing Markdown"]) test("a renderer " + failure + " returns no delivery cue and creates no replies directory", t => {
  const f = project(t);
  t.mock.method(workflow, "render", () => {
    if (failure === "throw") throw Object.assign(new Error("Synthetic render failure."), { code: "SYNTHETIC_RENDER_FAILURE" });
    return { response_items: [], response_diagnostics: [{ rule: "synthetic" }] };
  });
  const result = store.submit(f.root, f.draft());
  assert.equal(result.committed, true);
  assert.equal(result.response_export_error.code, failure === "throw" ? "SYNTHETIC_RENDER_FAILURE" : "INVALID_RESPONSE");
  assert.equal(Object.hasOwn(result, "delivery_guidance"), false);
  assert.equal(Object.hasOwn(result, "response_path"), false);
  assert.equal(fs.existsSync(path.join(f.root, "replies")), false);
  assert.equal(f.load().entries.at(-1).type, "reply_prepared");
  assert.doesNotMatch(journal(f).toString("utf8"), /delivery_guidance|assistant_guidance/);
});

test("unknown immediate response keys fail with correction guidance and can be corrected at the same token", t => {
  const f = project(t), request = f.draft(), bytes = journal(f);
  const option = { label: "Discuss the measurement limit", actor: "consultant",
    scope: "Explain what can be concluded while the outcome definition remains unknown." };
  request.response.next_step = [option];
  assert.throws(() => store.submit(f.root, request), error => {
    assert.equal(error.code, "INVALID_INPUT");
    assert.match(error.message, /\bnext_step\b/);
    for (const key of ["user_questions", "explanations", "findings", "status", "questions", "next_steps"])
      assert.ok(error.message.includes(key), "Correction guidance must name " + key);
    return true;
  });
  assert.deepEqual(journal(f), bytes);
  assert.equal(store.token(f.load()), request.at);
  request.response.next_steps = request.response.next_step;
  delete request.response.next_step;
  const result = store.submit(f.root, request);
  assert.equal(result.committed, true);
  assert.equal(result.response_items.find(item => item.display_label === "N1").option_id, "N1");
  assert.equal(f.load().entries.at(-1).data.response.next_steps[0].label, option.label);
});

test("optional question explanations require nonempty text while valid Q and selectable N content is retained", t => {
  const f = project(t), request = f.draft(), bytes = journal(f);
  const question = { question_ref: "q1", text: REMAINDER };
  request.response.questions = [question];
  request.response.next_steps = [{ label: "Discuss the measurement limit", actor: "consultant",
    scope: "Explain what can be concluded while the outcome definition remains unknown." }];
  for (const key of ["why", "needed"]) for (const value of [true, null, [], "", " \t\n"]) {
    question[key] = value;
    assert.throws(() => store.submit(f.root, request), error => {
      assert.equal(error.code, "INVALID_INPUT");
      assert.ok(error.message.includes("question." + key));
      return true;
    });
    assert.deepEqual(journal(f), bytes);
    assert.equal(store.token(f.load()), request.at);
    delete question[key];
  }
  Object.assign(question, { why: "Its definition determines how to interpret the reported timing.",
    needed: "The outcome wording or codebook, if available." });
  const result = store.submit(f.root, request), items = result.response_items;
  assert.equal(result.committed, true);
  assert.deepEqual(f.load().entries.at(-1).data.response.questions, [question]);
  assert.equal(items[0].kind, "summary");
  assert.equal(items[0].text, SUMMARY);
  assert.ok(result.response_markdown.startsWith("🔶 **[What has been done]**\n\n" + SUMMARY + "\n\n"));
  assert.equal(items.find(item => item.display_label === "Q1").text,
    [question.text, question.why, question.needed].join("\n\n"));
  assert.equal(items.find(item => item.display_label === "N1").option_id, "N1");
  assert.match(result.response_markdown, /🔶 \*\*\[Next steps\]\*\*\n\n\[N1\] ➡️ Discuss the measurement limit/);
});
