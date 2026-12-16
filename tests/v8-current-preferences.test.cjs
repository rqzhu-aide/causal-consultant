"use strict";
// Synthetic journal saves exercise resume projections; no live consultation.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const store = require("../scripts/lib/v8/store.cjs"), views = require("../scripts/lib/v8/views.cjs");

function project(t) {
  const base = fs.realpathSync.native(os.tmpdir()), root = fs.mkdtempSync(path.join(base, "cc-v8-preferences-"));
  t.after(() => {
    const resolved = fs.realpathSync.native(root);
    assert.equal(path.dirname(resolved), base);
    assert.ok(path.basename(resolved).startsWith("cc-v8-preferences-"));
    fs.rmSync(resolved, { recursive: true, force: true });
  });
  store.init(root, { case: "current-preferences" });
  const load = () => store.read(root);
  const save = (op, content) => store.submit(root, { at: store.token(load()), op, ...content });
  const user = text => save("user_message", { text, source: "synthetic:user", complete: true }).entry_ref;
  const preference = (source, statement, extra = {}) => ({ kind: "user_context", context_kind: "communication",
    statement, basis_refs: [source], status: "current", ...extra });
  const adopt = (source, updates) => save("knowledge", { user_message: source, updates }).entry_ref;
  return { root, load, save, user, preference, adopt };
}
const profiles = f => views.context(f.load()).sections.find(section => section.id === "user_context").items;
const communication = f => profiles(f).find(item => item.label === "Communication preferences").facts || [];
const statements = f => communication(f).map(item => item.statement);

test("resume keeps the replacement preference and independent context after 28 intervening events", t => {
  const f = project(t), first = f.user("Use equations, retain numerical precision, and note my clinical background.");
  const original = f.adopt(first, [f.preference(first, "Use equations."),
    f.preference(first, "Retain meaningful numerical precision."),
    f.preference(first, "I work in clinical medicine.", { context_kind: "domain_expertise" }),
    f.preference(first, "Prioritize the original causal target.", { context_kind: "preference" })]);
  const changed = f.user("Keep answers brief instead of routinely using equations.");
  const replacement = f.adopt(changed, [f.preference(changed, "Keep answers brief.", { supersedes: "p1" })]);
  for (let index = 0; index < 14; index++) {
    const source = f.user("Synthetic unrelated clarification " + index + ".");
    f.adopt(source, []);
  }
  const before = fs.readFileSync(path.join(f.root, "journal.jsonl"));
  assert.deepEqual(statements(f), ["Retain meaningful numerical precision.", "Keep answers brief."]);
  assert.deepEqual(communication(f).map(item => item.ref), ["p2@" + original, "p5@" + replacement]);
  assert.equal(profiles(f).find(item => item.label === "Domain expertise").facts[0].statement, "I work in clinical medicine.");
  assert.ok(views.context(f.load()).sections.find(section => section.id === "purpose").items
    .some(item => item.kind === "preference" && item.statement === "Prioritize the original causal target."));
  const historical = views.context(f.load(), { mode: "record", refs: ["p1@" + original] }).records[0];
  assert.equal(historical.body.statement, "Use equations.");
  assert.deepEqual(fs.readFileSync(path.join(f.root, "journal.jsonl")), before);
});

for (const target of ["bare", "exact_current", "exact_historical"]) test(target + " replacement respects the version it names", t => {
  const f = project(t), first = f.user("Use equations.");
  const original = f.adopt(first, [f.preference(first, "Use equations.")]);
  const next = f.user("Use equations when they explain the result.");
  const revised = f.adopt(next, [f.preference(next, "Use equations when useful.", { entity: "p1" })]);
  assert.deepEqual(statements(f), ["Use equations when useful."]);
  const changed = f.user("Keep answers brief.");
  const supersedes = target === "bare" ? "p1" : "p1@" + (target === "exact_current" ? revised : original);
  f.adopt(changed, [f.preference(changed, "Keep answers brief.", { supersedes })]);
  assert.deepEqual(statements(f), target === "exact_historical"
    ? ["Use equations when useful.", "Keep answers brief."] : ["Keep answers brief."]);
});

test("replacement chains do not revive predecessors when their replacement is revised", t => {
  const f = project(t), first = f.user("Use equations.");
  const original = f.adopt(first, [f.preference(first, "Use equations.")]);
  const second = f.user("Keep answers brief.");
  const replaced = f.adopt(second, [f.preference(second, "Keep answers brief.", { supersedes: "p1@" + original })]);
  const third = f.user("Use brief answers with explicit limitations.");
  const revised = f.adopt(third, [f.preference(third, "Use brief answers with explicit limitations.", { entity: "p2" })]);
  assert.deepEqual(statements(f), ["Use brief answers with explicit limitations."]);
  const fourth = f.user("Explain in plain language.");
  f.adopt(fourth, [f.preference(fourth, "Explain in plain language.", { supersedes: "p2@" + revised })]);
  assert.deepEqual(statements(f), ["Explain in plain language."]);
  const fifth = f.user("Use plain language and keep causal qualifications.");
  f.adopt(fifth, [f.preference(fifth, "Use plain language and keep causal qualifications.", { entity: "p3" })]);
  assert.deepEqual(statements(f), ["Use plain language and keep causal qualifications."]);
  assert.equal(views.context(f.load(), { mode: "record", refs: ["p2@" + replaced] }).records[0].body.supersedes,
    "p1@" + original);
});

test("generic preferences and constraints use the same current replacement rule", t => {
  const f = project(t), first = f.user("Prioritize speed and use the original data access restriction.");
  f.adopt(first, [f.preference(first, "Prioritize speed.", { context_kind: "preference" }),
    f.preference(first, "Original data access restriction.", { context_kind: "constraint" })]);
  const changed = f.user("Prioritize precision and use the corrected access restriction.");
  f.adopt(changed, [f.preference(changed, "Prioritize precision.", { context_kind: "preference", supersedes: "p1" }),
    f.preference(changed, "Corrected data access restriction.", { context_kind: "constraint", supersedes: "p2" })]);
  const context = views.context(f.load()).sections.find(section => section.id === "purpose").items
    .filter(item => ["preference", "constraint"].includes(item.kind));
  assert.deepEqual(context.map(item => item.statement), ["Prioritize precision.", "Corrected data access restriction."]);
  assert.equal(communication(f).length, 0);
});
