"use strict";

// Explicit scientific prerequisites travel with their scope across directions.
// The assistant supplies scientific meaning; this module binds that judgment
// to the exact question, sources and delivered offer it relied on.
const { fail, canonical, sha256 } = require("../files.cjs");
const records = require("./records.cjs");
const array = value => value === undefined ? [] : Array.isArray(value) ? value : [value];
const number = ref => Number(String(ref).replace(/^e/, ""));
const exact = record => record.ref === record.event_ref ? record.ref : record.ref + "@" + record.event_ref;
const workflow = () => require("./workflow.cjs");

function order(loaded, entry) {
  try {
    const incoming = entry.data.user_message ? array(entry.data.user_message)
      : records.handling(loaded, entry.data.responds_to).incoming;
    return [Math.max(...incoming.map(number)), number(entry.id)];
  } catch { return [0, number(entry.id)]; }
}
function later(left, right) {
  return left[0] > right[0] || left[0] === right[0] && left[1] >= right[1];
}
function replaced(loaded, binding) {
  const entities = loaded.entries.flatMap(records.definitions)
    .filter(record => Object.hasOwn(records.COLLECTIONS, record.kind)).map(record => record.body);
  return entities.some(record => record.supersedes === binding.ref
    || record.supersedes === binding.ref + "@" + binding.event_ref);
}
function equivalent(loaded, binding) {
  const current = records.resolve(loaded, binding.ref);
  if (replaced(loaded, binding)) return false;
  if (current.event_ref === binding.event_ref) return true;
  return current.kind === "question" && records.questionVersion(loaded, current)
    === records.questionVersion(loaded, records.resolve(loaded, binding.ref + "@" + binding.event_ref));
}
function correctionAfter(loaded, entry, bindings, originalRefs) {
  return loaded.entries.some(value => value.type === "correction" && number(value.id) > number(entry.id)
    && array(value.data.corrects_refs).some(ref => ref === entry.id
      || originalRefs.includes(ref)
      || bindings.some(binding => ref === binding.ref || ref === binding.ref + "@" + binding.event_ref)));
}
function offerBinding(loaded, resolution) {
  const actual = workflow().currentReply(loaded, resolution.actual_reply);
  if (actual.status !== "current") fail("UNRESOLVED_CONDITION", "The actual conditional offer needs reconciliation.");
  const items = actual.delivery.items || [];
  const item = /^items\/\d+$/.test(resolution.item) ? items[Number(resolution.item.split("/")[1])]
    : items.find(value => value.label === resolution.item);
  if (!item || item.kind !== "option" || item.scope_ref !== resolution.scope_ref) {
    fail("UNRESOLVED_CONDITION", "The confirming condition must refer to the actual option for this scope.");
  }
  return { actual_reply: resolution.actual_reply, item: resolution.item,
    sha256: sha256(canonical({ item, answers: items.filter(value => value.kind === "answer" && value.scope_ref === resolution.scope_ref) })) };
}
function resolutionBindings(loaded, refs) {
  const found = new Map(), pending = [...refs];
  while (pending.length) {
    for (const binding of workflow().basisBindings(loaded, [pending.shift()])) {
      const previous = found.get(binding.ref);
      if (previous) {
        if (previous.event_ref !== binding.event_ref) fail("MIXED_BASIS", "A resolution cannot bind different source versions.");
        continue;
      }
      found.set(binding.ref, binding);
      const record = records.resolve(loaded, binding.ref === binding.event_ref ? binding.ref : binding.ref + "@" + binding.event_ref);
      const sources = array(record.body.resolution?.answer_refs);
      if (record.kind === "evidence" && /^e[1-9]\d*$/.test(record.body.source_ref || "")) sources.push(record.body.source_ref);
      pending.push(...sources);
    }
  }
  return [...found.values()];
}
function currentResolution(loaded, entry, resolution) {
  try {
    if (!resolution.basis_versions?.length || !resolution.basis_versions.every(binding => equivalent(loaded, binding))) return false;
    const original = workflow().scopeFor(loaded, resolution.scope_ref).basis_versions
      .find(binding => binding.ref === resolution.question_ref.split("@")[0]);
    if (correctionAfter(loaded, entry, resolution.basis_versions,
      [resolution.question_ref, ...(original ? [exact(original)] : [])])) return false;
    const answered = records.resolve(loaded, resolution.answer_ref.split("@")[0]);
    if (answered.body.status !== "answered" || array(answered.body.resolution?.remaining).length) return false;
    if (resolution.offer_binding && canonical(offerBinding(loaded, resolution)) !== canonical(resolution.offer_binding)) return false;
    return true;
  } catch { return false; }
}
function resolutions(loaded, scopeRef) {
  const selected = new Map();
  for (const entry of loaded.entries) for (const resolution of array(entry.data.scope_resolutions)) {
    if (resolution.scope_ref !== scopeRef) continue;
    const key = resolution.question_ref.split("@")[0], found = selected.get(key), currentOrder = order(loaded, entry);
    if (!found || later(currentOrder, found.order)) {
      selected.set(key, { ...resolution, entry_ref: entry.id, order: currentOrder,
        valid: currentResolution(loaded, entry, resolution) });
    }
  }
  return [...selected.values()];
}
function prepare(loaded, context, type, data, id) {
  if (data.scope_resolutions === undefined) return;
  if (!["knowledge", "interpretation", "decision", "correction"].includes(type)
      || !Array.isArray(data.scope_resolutions) || !data.scope_resolutions.length) {
    fail("INVALID_INPUT", "Scope resolutions belong to the ordinary sourced handling save.");
  }
  const incoming = data.user_message ? array(data.user_message)
    : data.responds_to ? records.handling(context, data.responds_to).incoming : [];
  if (!incoming.length) fail("MISSING_HANDLING", "A scope resolution needs its source handling.");
  const seen = new Set();
  for (const resolution of data.scope_resolutions) {
    if (!resolution || typeof resolution !== "object" || Array.isArray(resolution)) fail("INVALID_INPUT", "Invalid scope resolution.");
    const allowed = new Set(["scope_ref", "question_ref", "answer_ref", "basis_refs", "reason", "condition", "actual_reply", "item"]);
    if (Object.keys(resolution).some(key => !allowed.has(key))) fail("INVALID_INPUT", "Resolution bindings are supplied by the utility.");
    const scope = workflow().scopeFor(loaded, resolution.scope_ref);
    const before = records.resolve(loaded, resolution.question_ref), answered = records.resolve(context, resolution.answer_ref);
    if (before.kind !== "question" || answered.kind !== "question" || before.ref !== answered.ref
        || answered.body.status !== "answered" || array(answered.body.resolution?.remaining).length) {
      fail("UNRESOLVED_CONDITION", "Resolve the same question with support and no remaining prerequisite.");
    }
    if (before.body.statement !== answered.body.statement || before.body.origin !== answered.body.origin) {
      fail("UNRESOLVED_CONDITION", "A condition resolution must preserve the original question.");
    }
    if (typeof resolution.reason !== "string" || !resolution.reason.trim()
        || !Array.isArray(resolution.basis_refs) || !resolution.basis_refs.length) {
      fail("MISSING_SOURCE", "A scope resolution needs its scientific consequence and supporting sources.");
    }
    const support = [...resolution.basis_refs, ...array(answered.body.basis_refs), ...array(answered.body.resolution?.answer_refs)];
    const supportBindings = resolutionBindings(context, support);
    if (!supportBindings.some(binding => incoming.includes(binding.ref))) {
      fail("MISSING_SOURCE", "The resolution must be supported by the message being handled.");
    }
    const key = scope.ref + "/" + before.ref;
    if (seen.has(key)) fail("INVALID_INPUT", "Resolve each scope/question pair once per save.");
    seen.add(key);
    const bound = scope.basis_versions.find(binding => binding.ref === before.ref);
    if (bound) {
      if (records.questionVersion(loaded, before) !== records.questionVersion(loaded,
          records.resolve(loaded, bound.ref + "@" + bound.event_ref))) {
        fail("UNRESOLVED_CONDITION", "The resolution must start from the question bound in the actual offered scope.");
      }
      if (before.body.status === "answered" || typeof resolution.condition !== "string" || !resolution.condition.trim()
          || !Object.values(scope.terms).flat().some(value => typeof value === "string" && value.includes(resolution.condition))) {
        fail("UNRESOLVED_CONDITION", "Name the confirming condition explicitly included in the offered terms.");
      }
      resolution.offer_binding = offerBinding(context, resolution);
      const offer = workflow().currentReply(context, resolution.actual_reply);
      if (!offer.delivery.before_user || incoming.some(ref => number(ref) < number(offer.delivery.before_user))) {
        fail("EARLY_AUTHORIZATION", "The confirming judgment must follow the actual conditional offer.");
      }
    } else {
      const hold = prerequisites(loaded, scope.ref).find(value => value.question_ref === before.ref);
      if (!hold) fail("UNRESOLVED_CONDITION", "The question is neither a bound condition nor a recorded scope prerequisite.");
      if (number(before.event_ref) < number(hold.question_version.split("@")[1])) {
        fail("UNRESOLVED_CONDITION", "Resolve the current recorded hold.");
      }
    }
    resolution.question_ref = exact(before);
    resolution.answer_ref = exact(answered);
    resolution.basis_versions = resolutionBindings(context, [resolution.answer_ref, ...support,
      ...(resolution.actual_reply ? [resolution.actual_reply] : [])]);
  }
}
function timings(action) {
  return array(action.question_timing).flatMap(item => typeof item === "string"
    ? array(action.question_refs).map(question_ref => ({ question_ref, timing: item })) : [item]);
}
function scopeAt(loaded, entry, action, questionRef) {
  if (action.scope_ref || /^e[1-9]\d*$/.test(action.scope || "")) return action.scope_ref || action.scope;
  if (action.decision) {
    try { return records.resolve(loaded, action.decision).body.scope; } catch { return null; }
  }
  if (entry.type === "decision" && entry.data.scope) return entry.data.scope;
  // A sourced recording correction can recover the scope of an older unscoped
  // hold. Keep the original hold inspectable without holding unrelated scopes.
  let corrected;
  for (const value of loaded.entries) {
    const next = value.data.next_action;
    if (value.type !== "correction" || !array(value.data.corrects_refs).includes(entry.id)
        || !next || !(next.scope_ref || /^e[1-9]\d*$/.test(next.scope || ""))
        || !timings(next).some(item => item.timing === "before_work"
          && item.question_ref?.split("@")[0] === questionRef.split("@")[0])) continue;
    const currentOrder = order(loaded, value);
    if (currentOrder[0] && later(currentOrder, order(loaded, entry))
        && (!corrected || later(currentOrder, corrected.order))) {
      corrected = { scope: next.scope_ref || next.scope, order: currentOrder };
    }
  }
  if (corrected) return corrected.scope;
  // Older scalar/unscoped holds can be attached only when prior acceptance
  // identifies a single active scope. Fresh authors use scope_ref explicitly.
  const choices = new Map();
  for (const previous of loaded.entries) {
    if (number(previous.id) >= number(entry.id)) break;
    if (previous.type === "decision") {
      const next = { choice: previous.data.choice, order: order(loaded, previous) }, old = choices.get(previous.data.scope);
      if (!old || later(next.order, old.order)) choices.set(previous.data.scope, next);
    }
  }
  const accepted = [...choices].filter(([, value]) => value.choice === "accept");
  return accepted.length === 1 ? accepted[0][0] : accepted.length ? accepted.map(([ref]) => ref) : null;
}
function prerequisites(loaded, scopeRef) {
  const holds = new Map();
  for (const entry of loaded.entries) {
    const action = entry.data.next_action;
    if (!action) continue;
    for (const item of timings(action)) {
      if (item.timing !== "before_work" || !item.question_ref) continue;
      const scope = scopeAt(loaded, entry, action, item.question_ref);
      if (Array.isArray(scope) ? !scope.includes(scopeRef) : scope !== scopeRef) continue;
      const question = records.resolveAt(loaded, item.question_ref, entry.id), currentOrder = order(loaded, entry);
      const prior = holds.get(question.ref);
      if (!prior || later(currentOrder, prior.order)) holds.set(question.ref, {
        question_ref: question.ref, question_version: exact(question), hold_ref: entry.id, order: currentOrder,
        ...(Array.isArray(scope) ? { scope_ambiguous: true, candidate_scope_refs: scope } : {}) });
    }
  }
  const answers = resolutions(loaded, scopeRef);
  return [...holds.values()].filter(hold => !answers.some(answer => answer.valid
    && answer.question_ref.split("@")[0] === hold.question_ref && later(answer.order, hold.order)))
    .map(hold => { const question = records.resolve(loaded, hold.question_ref); return {
      ...hold, reason: question.body.reason || question.body.statement, status: question.body.status }; });
}
function scopeBindings(loaded, scope) {
  const answers = resolutions(loaded, scope.ref), expected = new Map(scope.basis_versions.map(binding => [binding.ref, binding]));
  for (const answer of answers.filter(value => value.valid)) {
    const question = answer.question_ref.split("@")[0], original = expected.get(question);
    if (original && records.questionVersion(loaded, records.resolve(loaded, answer.question_ref))
        !== records.questionVersion(loaded, records.resolve(loaded, original.ref + "@" + original.event_ref))) continue;
    for (const binding of answer.basis_versions) {
      const old = expected.get(binding.ref);
      if (old && binding.ref !== question && !equivalent(loaded, old)) {
        fail("STALE_SCOPE", "A confirming answer cannot replace another governing record: " + binding.ref);
      }
      if (!old || binding.ref === question) expected.set(binding.ref, binding);
    }
  }
  for (const binding of expected.values()) if (!equivalent(loaded, binding)) {
    fail("STALE_SCOPE", "A bound scientific record changed or was superseded: " + binding.ref);
  }
  const current = workflow().basisBindings(loaded, scope.basis_versions.map(binding => binding.ref));
  for (const binding of current) {
    const prior = expected.get(binding.ref);
    if (!prior || !equivalent(loaded, prior)) fail("STALE_SCOPE", "The scope's scientific support changed.");
  }
  return { basis_versions: [...expected.values()], resolution_refs: answers.filter(value => value.valid).map(value => value.entry_ref) };
}
module.exports = { prepare, prerequisites, resolutions, scopeBindings, equivalent, replaced };
