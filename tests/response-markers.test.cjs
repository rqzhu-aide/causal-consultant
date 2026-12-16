"use strict";
// Synthetic renderer/capture records establish mechanical compatibility only.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), crypto = require("node:crypto");
const layout = require("../scripts/lib/response-layout.cjs"), { responseFeedback } = require("../scripts/lib/writing.cjs");
const store = require("../scripts/lib/v8/store.cjs"), workflow = require("../scripts/lib/v8/workflow.cjs");
const records = require("../scripts/lib/v8/records.cjs"), legacy = require("../scripts/lib/exchanges.cjs");
const golden = require("./fixtures/historical-v11-marker-boundary.json");
const historical = require("./fixtures/historical-v11-omitted-renderer.json");
const savedReplies = require("./fixtures/historical-v13-replies.json");
const V14 = "lead-markdown-v14";
const V11 = "lead-markdown-v11", V12 = "lead-markdown-v12", V13 = "lead-markdown-v13";
const sha = bytes => crypto.createHash("sha256").update(bytes).digest("hex");
const words = n => Array(n).fill("word").join(" ");
const exchange = (renderer, response) => ({ renderer, response: { questions: [], next_steps: [], ...response } });
const MARKERS = { A: "💬", Q: "❓", N: "➡️" };
function temporary(t) {
  const base = fs.realpathSync.native(os.tmpdir()), root = fs.mkdtempSync(path.join(base, "cc-response-markers-"));
  t.after(() => {
    const resolved = fs.realpathSync.native(root);
    assert.equal(path.dirname(resolved), base); assert.ok(path.basename(resolved).startsWith("cc-response-markers-"));
    fs.rmSync(resolved, { recursive: true, force: true });
  });
  return root;
}
const journal = root => fs.readFileSync(path.join(root, "journal.jsonl"));
function capturedProject(root, load, save, offer, before, scope) {
  const capture = (text = offer.response_markdown, extra = {}) => {
    fs.writeFileSync(path.join(root, "host.txt"), text);
    return save("reply_recorded", { prepared: offer.entry_ref, before_user: before,
      source: { kind: "host_capture", locator: "synthetic:host-export", message_path: "host.txt" }, items_from_prepared: true, ...extra });
  };
  return { root, load, save, scope, offer, before, capture };
}
function project(t, renderer = V14, answer = "The contrast is descriptive; outcome meaning remains unknown.") {
  const root = temporary(t); store.init(root, { case: "response-markers" });
  const load = () => store.read(root);
  const save = (op, data) => store.submit(root, { at: store.token(load()), op, ...data });
  fs.writeFileSync(path.join(root, "source.csv"), "x,y\n0,1\n1,2\n");
  if (renderer !== V14) {
    // Frozen before switching the default. Only the temporary scope directory varies.
    const fixture = savedReplies.cases.find(item => item.renderer === renderer);
    fs.writeFileSync(path.join(root, "journal.jsonl"), fixture.journal);
    const offer = store.submit(root, fixture.request);
    assert.equal(offer.replayed, true);
    const markdown = offer.response_markdown.replaceAll(root.replaceAll("\\", "/"), "<project>");
    assert.equal(markdown, fixture.markdown);
    assert.equal(sha(markdown), fixture.markdown_sha256);
    assert.equal(journal(root).toString(), fixture.journal);
    return capturedProject(root, load, save, offer, "e5", "e3");
  }
  const user = text => save("user_message", { text, source: "synthetic:user", complete: true }).entry_ref;
  const first = user("Describe the available scope. Timing was 2024; I do not know the outcome definition.");
  const initial = save("knowledge", { user_message: first, updates: [
    { kind: "evidence", evidence_kind: "file", source_ref: "source.csv", summary: "Two synthetic rows." },
    { kind: "evidence", evidence_kind: "user_statement", source_ref: first, summary: "Timing was reported as 2024; the outcome definition is unknown." },
    { kind: "scientific_decision", decision_kind: "target", statement: "Describe these rows with their interpretation limits.", status: "current", basis_refs: [first] },
    { kind: "question", origin: "user", category: "analysis_modeling", statement: "Describe the available scope.", status: "answered", reason: "The available descriptive scope is stated with its limits.", basis_refs: [first] },
    { kind: "question", origin: "consultant", category: "measurement_quality", statement: "When and how was the outcome measured?", status: "open",
      reason: "Timing is reported; measurement meaning remains unknown.", basis_refs: [first], resolution: { answer_refs: ["f2"], remaining: ["How was the outcome defined?"] } }
  ], selection: { knowledge_refs: ["q1", "q2", "f2"], work_refs: [] }, next_action: { kind: "lead_only", reason: "Explain the available scope and remaining limit." } }).entry_ref;
  const scope = save("scope", { action: "analysis",
    terms: { target: "Mean contrast.", population: "Two rows.", evidence: "The supplied file.", approach: "Description.", checks: [], outputs: "Notes.", claim_boundary: "No causal claim." },
    execution: { inputs: [{ source_ref: "f1", path: "source.csv" }], treatment: "x=1", comparator: "x=0", outcome: "y", timing: "Reported 2024 interval", estimand: "Difference", design_id: "descriptive_association", exclusions: [] }, basis_refs: ["d1", "f1"] }).entry_ref;
  const offer = save("reply_prepared", { responds_to: initial, response: {
    user_questions: [{ question_ref: "q1", status: "answered", answer, basis_refs: [first], scope_ref: scope }],
    status: "Reviewed the reported timing and unresolved definition.",
    questions: [{ question_ref: "q2", text: "How was the outcome defined?", why: "Its meaning determines interpretation." }],
    next_steps: [{ label: "Describe the rows", scope: "Retain the stated descriptive limits.", scope_ref: scope }]
  } });
  const before = user("Yes to N1 under its stated limits. I still do not know the definition.");
  return capturedProject(root, load, save, offer, before, scope);
}
const entry = (f, ref) => f.load().entries.find(entry => entry.id === ref);

function freshReply(t, userCount = 0, consultantCount = 0) {
  const root = temporary(t);
  store.init(root, { case: "summary-first" });
  const load = () => store.read(root);
  const save = (op, data) => store.submit(root, { at: store.token(load()), op, ...data });
  const first = save("user_message", { text: "Explain the study limits.", source: "synthetic:user", complete: true }).entry_ref;
  const updates = Array.from({ length: userCount + consultantCount }, (_, i) => ({
    kind: "question", origin: i < userCount ? "user" : "consultant", category: "measurement_quality",
    statement: "How was outcome " + (i + 1) + " defined?", status: i < userCount ? "answered" : "open",
    reason: "Each outcome has a separate definition.", basis_refs: [first]
  }));
  const handling = save("knowledge", { user_message: first, updates,
    next_action: { kind: "lead_only", reason: "Explain the measurement limits." } }).entry_ref;
  const prepare = (response, settings) => save("reply_prepared", { responds_to: handling, response, ...settings });
  return { root, load, save, prepare, first };
}

test("only new drafts require a visible, unnumbered opening of at most 50 words", t => {
  const f = freshReply(t), before = journal(f.root);
  const body = { explanations: [{ text: "The source is still missing.", basis_refs: [f.first] }] };
  for (const status of [undefined, null, "", " \t", "***", "…", "&nbsp;", "<!-- empty -->", "[](https://example.invalid)",
    "![Plot](https://example.invalid/plot)", "<p>One.</p><p>Two.</p>", words(51), "One.\r\n \r\nTwo.", "One.\r\rTwo.",
    "One.\n\nTwo.", "- A list.", "1. A list.", "• A list.", "[A1] An answer.", "[Q1]", "[1] Work.",
    "## Heading", "First.\n[Next steps]", "🔶 **[What has been done]**", "💬 Answer.", "❓ Ask.", "➡️ Offer.",
    "**[A1]** A label.", "*[A1]* Answer.", "**💬** Reviewed.", "**[To answer your question]**",
    "[chart]: https://example.invalid/plot\n![chart]", "First.\n***\nSecond.", "First.\n\u00a0\nSecond."]) {
    assert.throws(() => f.prepare({ ...body, ...(status === undefined ? {} : { status }) }),
      { code: "INVALID_INPUT", message: /response\.status/ }, String(status));
  }
  for (const renderer of [V11, V12, V13, null, ""]) {
    assert.throws(() => f.prepare({ status: "We can pause." }, { renderer }), { code: "UNSUPPORTED_RENDERER" });
  }
  assert.deepEqual(journal(f.root), before);
  const status = "Reviewed\r\n[the data](<https://example.invalid/review>) " + words(47);
  const valid = f.prepare({ status, ...body }, { renderer: V14 });
  assert.equal(layout.visibleWords(status), 50);
  assert.equal(valid.response_items[0].text, status);
  assert.equal(valid.response_diagnostics, undefined);
});

test("the opening precedes all eight subsets of A/Q/N in the draft, metadata and actual capture", t => {
  for (let mask = 0; mask < 8; mask++) {
    const f = freshReply(t, 0, mask & 2 ? 1 : 0);
    const status = mask ? "The measurement date remains uncertain." : "We’ll stop here.";
    const response = { status };
    const blocks = ["🔶 **[What has been done]**", status], labels = [null];
    if (mask & 1) {
      response.explanations = [{ text: "Timing could change the interpretation.", basis_refs: [f.first] }];
      blocks.push("🔶 **[To answer your question]**", "[A1] 💬 Timing could change the interpretation.");
      labels.push("A1");
    }
    if (mask & 2) {
      response.questions = [{ question_ref: "q1", text: "When was the outcome measured?" }];
      blocks.push("🔶 **[Questions for you]**", "[Q1] ❓ When was the outcome measured?");
      labels.push("Q1");
    }
    if (mask & 4) {
      response.next_steps = [{ label: "Check the dates", scope: "Review the collection log." }];
      blocks.push("🔶 **[Next steps]**", "[N1] ➡️ Check the dates", "Review the collection log.");
      labels.push("N1");
    }
    const offer = f.prepare(response);
    assert.equal(offer.response_markdown, blocks.join("\n\n"));
    assert.deepEqual(offer.response_items.map(item => item.display_label), labels);
    assert.equal(offer.response_items[0].position, null);
    assert.equal(offer.response_items[0].source_path, "response.status");
    const before = f.save("user_message", { text: "Thanks.", source: "synthetic:user", complete: true }).entry_ref;
    const recorded = capturedProject(f.root, f.load, f.save, offer, before).capture();
    const items = entry(f, recorded.entry_ref).data.items;
    assert.deepEqual(items.map(item => item.label ?? null), labels);
    assert.deepEqual(items.map(item => item.text), offer.response_items.map(item => item.text));
  }
});

test("editorial counts do not drop questions, create permissions or relax option budgets", t => {
  for (const n of [3, 4]) {
    const f = freshReply(t, 5, n);
    const response = {
      status: "Five outcome definitions are known. The remaining definitions need clarification.",
      user_questions: Array.from({ length: 5 }, (_, i) => ({ question_ref: "q" + (i + 1),
        answer: i ? "Definition " + (i + 1) + "." : words(180), status: "answered", basis_refs: [f.first] })),
      questions: Array.from({ length: n }, (_, i) => ({ question_ref: "q" + (i + 6), text: "How was outcome " + (i + 6) + " defined?" })),
      next_steps: [{ label: "Discuss", scope: words(59) }]
    };
    assert.throws(() => f.prepare({ status: response.status }), { code: "UNANSWERED_USER_QUESTION" });
    const draft = f.prepare(response);
    assert.deepEqual(draft.response_items.map(item => item.display_label),
      [null, "A1", "A2", "A3", "A4", "A5", "Q1", "Q2", "Q3", ...(n === 4 ? ["Q4"] : []), "N1"]);
    const [answer, option] = draft.response_diagnostics;
    assert.equal(answer.words, 180); assert.equal(answer.maximum_budget, 200); assert.equal(answer.review_request, true);
    assert.equal(option.words, 60); assert.equal(option.maximum_budget, 50); assert.equal(option.exceeds_maximum, true);
    assert.equal(f.load().entries.some(row => row.type === "decision"), false);
  }
});

for (const fixture of savedReplies.cases) test(fixture.renderer + " retry and recovery stay stable beside a new v14 draft", t => {
  const f = project(t, fixture.renderer);
  if (fixture.renderer === V13) assert.equal(Object.hasOwn(fixture.request, "renderer"), false);
  f.capture();
  const handling = f.save("knowledge", { user_message: f.before,
    next_action: { kind: "lead_only", reason: "Keep the unresolved definition visible." } }).entry_ref;
  const current = f.save("reply_prepared", { responds_to: handling, response: { status: "The outcome definition is still unknown." } });
  assert.equal(entry(f, current.entry_ref).data.renderer, V14);
  fs.unlinkSync(f.offer.response_path); fs.unlinkSync(current.response_path);
  const before = journal(f.root);
  assert.equal(store.recover(f.root).responses_written, 2);
  for (const draft of [f.offer, current]) assert.equal(fs.readFileSync(draft.response_path, "utf8"), draft.response_markdown + "\n");
  const retry = store.submit(f.root, fixture.request);
  assert.equal(retry.replayed, true);
  assert.equal(retry.response_markdown, f.offer.response_markdown);
  assert.deepEqual(journal(f.root), before);
});

test("frozen v9/v10/v11 bytes, hashes and source identities survive; v12 changes only generated numbered prefixes", () => {
  assert.deepEqual(golden.source_sha256, {
    "scripts/lib/response-layout.cjs": "75aadb7a9b10c7b38f41579d6936e3f477b12b7a847a4f31811fe40579ac510d",
    "scripts/lib/writing.cjs": "02f2d582002e7f884b60b9774e16a852d24450f6c336e406f19ee5ace163e9fe",
    "scripts/lib/v8/workflow.cjs": "acf6ca73c55cc0948d0c2c6cadd30593418333581d80c53ffc6209c6d4140a35",
    "scripts/lib/v8/store.cjs": "1af8b1065eb184bfe8ab21d2085d3a513cb1e149b7550b2190c66081030b4a1d"
  });
  for (const fixture of golden.cases) {
    const before = structuredClone(fixture.exchange), rendered = layout.renderV9Exchange(fixture.exchange);
    assert.equal(rendered, fixture.markdown); assert.equal(sha(rendered), fixture.sha256);
    assert.deepEqual(layout.responseItems(fixture.exchange), fixture.items); assert.deepEqual(fixture.exchange, before);
    if (fixture.exchange.renderer !== V11) continue;
    const current = { ...fixture.exchange, renderer: V12 }, items = layout.responseItems(current);
    assert.deepEqual(items, fixture.items);
    // Replace only actual generated item openings, never code or body markers.
    let expected = fixture.markdown;
    for (const item of items) if (item.position !== null) {
      const opening = `[${item.display_label}] ${item.text}`;
      assert.equal(expected.split(opening).length, 2);
      expected = expected.replace(opening, () => `[${item.display_label}] ${MARKERS[item.display_label[0]]} ${item.text}`);
    }
    assert.equal(layout.renderV12Exchange(current), expected);
    assert.deepEqual(current.response, fixture.exchange.response);
    assert.deepEqual(responseFeedback(current, { optionLimit: 50 }), responseFeedback(fixture.exchange, { optionLimit: 50 }));
  }
  assert.equal(legacy.RENDERER, V11); assert.equal(legacy.RENDERERS.includes(V12), false);
  assert.throws(() => legacy.renderExchange(exchange(V12, { explanations: [{ text: "Explanation.", basis_refs: [] }] })), { code: "UNSUPPORTED_PROTOCOL" });
});

test("v13 decorates only populated section titles and keeps v12 content, labels and budgets", () => {
  const sections = [
    ["To answer your question", { explanations: [{ text: "First.", basis_refs: [] }, { text: "Second.", basis_refs: [] }] }],
    ["What has been done", { status: "Reviewed the dates." }],
    ["Questions for you", { questions: [{ text: "When was severity measured?" }] }],
    ["Next steps", { next_steps: [{ label: "Discuss", actor: "consultant", scope: "Explain the options." }] }]
  ];
  for (let mask = 1; mask < 16; mask++) {
    const included = sections.filter((_, i) => mask & (1 << i));
    const response = Object.assign({}, ...included.map(([, fields]) => fields));
    const old = exchange(V12, response), current = exchange(V13, response);
    const markdown = layout.renderV13Exchange(current);
    assert.deepEqual(markdown.split("\n").filter(line => line.startsWith("🔶")), included.map(([title]) => `🔶 **[${title}]**`));
    assert.equal(markdown.replace(/^🔶 \*\*(\[.*\])\*\*$/gm, "$1"), layout.renderV12Exchange(old));
    assert.deepEqual(layout.responseItems(current), layout.responseItems(old));
    assert.deepEqual(responseFeedback(current), responseFeedback(old));
  }
  const nested = "🔶 **[Questions for you]**";
  assert.deepEqual(layout.authoredStructure(nested, V13), [{ line: 1, marker: "heading" }]);
  assert.deepEqual(layout.authoredStructure(nested, V12), []);
  assert.deepEqual(layout.authoredStructure("```\n" + nested + "\n```", V13), []);
});

test("v12 marker code points are exact, including the arrow variation selector", () => {
  const rendered = layout.renderV12Exchange(exchange(V12, { explanations: [{ text: "Answer.", basis_refs: [] }], questions: [{ text: "Question?" }], next_steps: [{ label: "Discuss", actor: "consultant", scope: "Explain." }] }));
  assert.deepEqual([...rendered.match(/\[A1\] (\S+)/)[1]].map(c => c.codePointAt(0)), [0x1f4ac]);
  assert.deepEqual([...rendered.match(/\[Q1\] (\S+)/)[1]].map(c => c.codePointAt(0)), [0x2753]);
  assert.deepEqual([...rendered.match(/\[N1\] (\S+)/)[1]].map(c => c.codePointAt(0)), [0x27a1, 0xfe0f]);
});

test("49/50/51 visible words and 200/201 requested answers retain the same diagnostics and ceilings", () => {
  for (const count of [49, 50, 51, 200, 201]) {
    const response = { user_questions: [{ question_ref: "q1", answer: words(count), basis_refs: [] }], explanations: [{ text: words(count), basis_refs: [] }],
      status: words(count), questions: [{ text: words(count) }], next_steps: [{ label: "Discuss", actor: "consultant", scope: words(count - 1) }] };
    const current = exchange(V12, response), old = exchange(V11, response);
    assert.deepEqual(responseFeedback(current, { optionLimit: 50 }), responseFeedback(old, { optionLimit: 50 }));
    const diagnostics = responseFeedback(current, { optionLimit: 50 }).response_diagnostics || [];
    assert.equal(diagnostics.length, count > 50 ? 5 : 0);
    assert.ok(diagnostics.every(item => item.words === count && item.budget === 50));
    if (count > 50) {
      const answer = diagnostics.find(item => item.item_kind === "answer"), option = diagnostics.find(item => item.item_kind === "option");
      assert.equal(answer.review_request, true); assert.equal(answer.maximum_budget, 200);
      assert.equal(!!answer.exceeds_maximum, count > 200); assert.equal(option.maximum_budget, 50); assert.equal(option.exceeds_maximum, true);
    }
    assert.ok(layout.responseItems(current).every(item => layout.visibleWords(item.text) === count));
  }
  const text = "See [the study](<https://example.invalid/study>) and citation [12].\n\n$$\n- x + y = 0\n$$\n\n```text\n[Q1] ❓ literal code\n[Next steps]\n```\n\n`[a](literal)` remains code.";
  const response = { explanations: [{ text, basis_refs: [] }], status: "First paragraph.\n\nSecond paragraph." };
  assert.ok(layout.renderV12Exchange(exchange(V12, response)).includes(text));
  assert.deepEqual(responseFeedback(exchange(V12, response)), responseFeedback(exchange(V11, response)));
  assert.equal(responseFeedback(exchange(V12, response)).response_diagnostics[0].rule, "summary_paragraphs");
  assert.deepEqual(layout.authoredStructure("[A2] 💬 Counterfeit item.\n[Q2] ❓ Another item.", V12).map(issue => issue.marker), ["item", "item"]);
});

test("a genuinely pre-upgrade omitted-renderer v11 request replays unchanged and recovery preserves mixed history", t => {
  assert.deepEqual(historical.source_sha256, golden.source_sha256);
  assert.equal(Object.hasOwn(historical.request, "renderer"), false);
  const root = temporary(t); fs.writeFileSync(path.join(root, "journal.jsonl"), historical.journal);
  const before = journal(root), old = store.submit(root, historical.request);
  assert.equal(old.replayed, true); assert.equal(old.entry_ref, historical.entry_ref);
  assert.equal(old.response_markdown, historical.markdown); assert.equal(sha(old.response_markdown), historical.markdown_sha256);
  assert.deepEqual(old.response_items, historical.items); assert.deepEqual(journal(root), before);
  const save = (op, data) => store.submit(root, { at: store.token(store.read(root)), op, ...data });
  const user = save("user_message", { text: "Explain why that limit remains.", source: "synthetic:new-user", complete: true }).entry_ref;
  const handling = save("knowledge", { user_message: user, next_action: { kind: "lead_only", reason: "Explain the qualification." } }).entry_ref;
  const current = save("reply_prepared", { responds_to: handling, response: { status: "You asked why the earlier limit still applies.", explanations: [{ text: "Outcome meaning remains unknown.", basis_refs: [user] }] } });
  assert.equal(store.read(root).entries.at(-1).data.renderer, V14);
  assert.equal(current.response_markdown, "🔶 **[What has been done]**\n\nYou asked why the earlier limit still applies.\n\n🔶 **[To answer your question]**\n\n[A1] 💬 Outcome meaning remains unknown.");
  fs.unlinkSync(old.response_path); fs.unlinkSync(current.response_path);
  const saved = journal(root), recovered = store.recover(root);
  assert.equal(recovered.responses_written, 2); assert.equal(recovered.response_export_errors, undefined);
  assert.equal(fs.readFileSync(old.response_path, "utf8"), historical.markdown + "\n");
  assert.equal(fs.readFileSync(current.response_path, "utf8"), current.response_markdown + "\n");
  assert.equal(store.submit(root, historical.request).response_markdown, historical.markdown); assert.deepEqual(journal(root), saved);
});

for (const renderer of [V11, V12, V13, V14]) for (const crlf of [false, true]) test(renderer + " exact capture keeps original bytes and undecorated identities" + (crlf ? " with CRLF and terminal LF" : ""), t => {
  const f = project(t, renderer), text = crlf ? f.offer.response_markdown.replace(/\n/g, "\r\n") + "\r\n" : f.offer.response_markdown;
  const actual = f.capture(text), data = entry(f, actual.entry_ref).data;
  assert.equal(data.source.sha256, sha(Buffer.from(text))); assert.equal(workflow.captureText(f.load(), data), text);
  const firstTwo = [["answer", "A1"], ["summary", undefined]];
  if (renderer === V14) firstTwo.reverse();
  assert.deepEqual(data.items.map(item => [item.kind, item.label]), [...firstTwo, ["question", "Q1"], ["option", "N1"]]);
  assert.deepEqual(data.items.map(item => item.text), f.offer.response_items.map(item => item.text));
  assert.equal(data.items.find(item => item.label === "A1").scope_ref, f.scope); assert.equal(data.items[2].question_ref, "q2"); assert.equal(data.items[3].scope_ref, f.scope);
  assert.match(data.items[3].text, /Use the complete scope in \[A1\] under \[To answer your question\]\./);
  const confirm = f.save("reply_recorded", { prepared: f.offer.entry_ref, before_user: f.before, capture_ref: actual.entry_ref,
    source: { kind: "host_capture", locator: "synthetic:confirmation", message_path: "host.txt" }, items: [] });
  assert.deepEqual(workflow.currentReply(f.load(), confirm.entry_ref).delivery.items, data.items);
});

test("the current default preserves partial answers, visible scope links and selecting the actual N option", t => {
  const f = project(t), partial = structuredClone(records.resolve(f.load(), "q2").body);
  assert.equal(store.capabilities().public_presentation_renderer, V14);
  assert.equal(entry(f, f.offer.entry_ref).data.renderer, V14);
  assert.match(f.offer.response_markdown, /\[A1\] 💬/); assert.match(f.offer.response_markdown, /\[Q1\] ❓/); assert.match(f.offer.response_markdown, /\[N1\] ➡️/);
  assert.equal(f.offer.response_items[1].scope_ref, f.scope); assert.ok(f.offer.response_items[1].text.includes("No causal claim."));
  assert.equal(f.offer.response_items[3].option_id, "N1"); assert.equal(f.offer.response_items[3].scope_ref, f.scope);
  const actual = f.capture().entry_ref;
  const accepted = f.save("decision", { user_message: f.before, actual_reply: actual, item: "N1", scope: f.scope, choice: "accept",
    next_action: { kind: "lead_only", reason: "Retain the selection and unresolved definition.", scope_ref: f.scope, question_refs: ["q2"], question_timing: [{ question_ref: "q2", timing: "before_work" }] } });
  assert.equal(workflow.permission(f.load(), f.scope).decision_ref, accepted.entry_ref);
  assert.deepEqual(records.resolve(f.load(), "q2").body, partial);
  assert.deepEqual(partial.resolution, { answer_refs: ["f2"], remaining: ["How was the outcome defined?"] });
  assert.equal(partial.status, "open"); assert.equal(f.load().state.runs.length, 0);
});

for (const change of ["heading", "missing", "wrong", "doubled", "selector", "qualification", "old-body-symbol"]) test("changed " + change + " capture keeps exact comparison strict and permits faithful manual recording", t => {
  const f = project(t, change === "old-body-symbol" ? V11 : change === "heading" ? V13 : V12);
  const changed = {
    heading: f.offer.response_markdown.replace("🔶 **[Questions for you]**", "[Questions for you]"),
    missing: f.offer.response_markdown.replace("[A1] 💬 ", "[A1] "),
    wrong: f.offer.response_markdown.replace("[A1] 💬 ", "[A1] ❓ "),
    doubled: f.offer.response_markdown.replace("[A1] 💬 ", "[A1] 💬 💬 "),
    selector: f.offer.response_markdown.replace("➡️", "➡"),
    qualification: f.offer.response_markdown.replace("descriptive;", "causal;"),
    "old-body-symbol": f.offer.response_markdown.replace("[A1] ", "[A1] 💬 ")
  }[change], before = journal(f.root);
  assert.notEqual(changed, f.offer.response_markdown);
  assert.throws(() => f.capture(changed), { code: "CAPTURE_MAPPING_MISMATCH" }); assert.deepEqual(journal(f.root), before);
  const manual = f.save("reply_recorded", { prepared: f.offer.entry_ref, before_user: f.before,
    source: { kind: "host_capture", locator: "synthetic:changed-actual", message_path: "host.txt" }, items: [{ kind: "other", text: changed }] });
  const data = entry(f, manual.entry_ref).data;
  assert.equal(data.items[0].text, changed); assert.equal(workflow.captureText(f.load(), data), changed);
  assert.equal(data.source.sha256, sha(Buffer.from(changed))); assert.equal(f.load().entries.some(row => row.type === "decision"), false);
  assert.equal(workflow.permission(f.load(), f.scope).status, "offered");
});

test("a generated bubble followed by a legitimate identical body character preserves and counts the body", t => {
  const f = project(t, V14, "💬 The contrast remains descriptive.");
  assert.match(f.offer.response_markdown, /\[A1\] 💬 💬 The contrast/);
  assert.ok(f.offer.response_items[1].text.startsWith("💬 The contrast"));
  const actual = f.capture().entry_ref;
  assert.equal(entry(f, actual).data.items[1].text, f.offer.response_items[1].text);
  assert.equal(layout.visibleWords("💬 " + words(49)), 50);
  assert.equal(responseFeedback(exchange(V12, { explanations: [{ text: "💬 " + words(49), basis_refs: [] }] })).response_diagnostics, undefined);
  assert.equal(responseFeedback(exchange(V12, { explanations: [{ text: "💬 " + words(50), basis_refs: [] }] })).response_diagnostics[0].words, 51);
});
