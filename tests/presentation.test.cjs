"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { sha256 } = require("../scripts/lib/files.cjs");
const { render, verify } = require("../scripts/lib/presentation.cjs");

function fixture(t, format = "html") {
  const parent = fs.realpathSync.native(os.tmpdir());
  const root = fs.mkdtempSync(path.join(parent, "cc-presentation-"));
  t.after(() => {
    assert.equal(path.dirname(fs.realpathSync.native(root)), parent);
    assert.ok(path.basename(root).startsWith("cc-presentation-"));
    fs.rmSync(root, { recursive: true, force: true });
  });
  const bytes = JSON.stringify({ utility: { rule: 1.7539 }, bootstrap: { rule: [1.5235, 1.9837] },
    gain: 0.7792, gain_ci: [0.5956, 0.9607], "a/b": { "~value": -0.001 } });
  fs.writeFileSync(path.join(root, "results.json"), bytes);
  const spec = { format, sources: [{ source_id: "validation", path: "results.json", sha256: sha256(bytes) }],
    quantities: [{ quantity_id: "rule_value", label: "Frozen rule utility", units: "assessment points per learner",
      population: "Eligible learners in the study frame", comparison: "Policy level after the 2-point offer cost",
      source_id: "validation", value: "/utility/rule", interval: { lower: "/bootstrap/rule/0", upper: "/bootstrap/rule/1", level: .95, method: "stratified percentile bootstrap" }, digits: 2, sign: true },
    { quantity_id: "gain", label: "Rule advantage", units: "assessment points per learner", population: "Eligible learners in the study frame",
      comparison: "Frozen rule minus no offers", source_id: "validation", value: "/gain", interval: { lower: "/gain_ci/0", upper: "/gain_ci/1", level: .95, method: "stratified percentile bootstrap" } }],
    blocks: [{ block_id: "values", kind: "table", quantity_ids: ["rule_value", "gain"] },
      { block_id: "findings", kind: "headlines", quantity_ids: ["rule_value"] }] };
  return { root, spec, config: { baseDir: root } };
}

function countFixture(t, format) {
  const result = fixture(t, format), { root, spec } = result;
  const bytes = JSON.stringify({ count: 450, zero: 0, maximum: Number.MAX_SAFE_INTEGER,
    negative: -1, fractional: 1.5, unsafe: Number.MAX_SAFE_INTEGER + 1, bounds: [400, 500] });
  fs.writeFileSync(path.join(root, "counts.json"), bytes);
  spec.sources = [{ source_id: "counts", path: "counts.json", sha256: sha256(bytes) }];
  spec.quantities = ["count", "zero", "maximum"].map((key, index) => {
    const quantity = { ...spec.quantities[0], quantity_id: key, label: "Observed " + key,
      source_id: "counts", value: "/" + key, digits: index + 2 };
    delete quantity.interval;
    return quantity;
  });
  spec.blocks = [{ block_id: "values", kind: "table", quantity_ids: ["count", "zero", "maximum"] }];
  return result;
}

function tableParts(content, format) {
  if (format === "html") return {
    note: content.match(/<caption>([\s\S]*?)<\/caption>/)?.[1] || "",
    headings: [...content.matchAll(/<th scope="col">(.*?)<\/th>/g)].map(match => match[1]),
    rows: [...content.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].filter(match => match[1].includes("<td>"))
      .map(match => [...match[1].matchAll(/<td>([\s\S]*?)<\/td>/g)].map(cell => cell[1]))
  };
  const lines = content.split("\n"), tables = lines.filter(line => line.startsWith("| "));
  const cells = line => line.slice(2, -2).split(" | ");
  return { note: lines[1].startsWith("| ") ? "" : lines[1], headings: cells(tables[0]), rows: tables.slice(2).map(cells) };
}

test("legacy HTML and Markdown tables and headlines retain their original complete-block hashes", t => {
  // Captured from the actual pre-layout library and this unchanged fixture.
  const hashes = {
    html: ["e7246dac993f8a342034ee69e077e645412c6a3849ae2965baf20a9b6d873c53", "4f192e638a957814bd846e869ea7b3b30bec62d38af02e9919e95464d6bfdbfc"],
    markdown: ["b5093b1160669113955305d14eee384da170861af5416eaae010786df3eb4503", "916fdd2c8b80ccd57892082af063714dfc3c50d4df7e3033c904e6688890d864"]
  };
  for (const format of Object.keys(hashes)) {
    const { spec, config } = fixture(t, format), result = render(spec, config);
    assert.deepEqual(result.blocks.map(block => sha256(block.content)), hashes[format]);
    assert.deepEqual(result.blocks.map(block => block.sha256), hashes[format]);
    assert.equal(verify(spec, result.fragment, config).ok, true);
  }
});

test("opt-in layouts factor only exactly shared fields, preserve row order and handle a single row", t => {
  const fields = ["units", "population", "comparison"], labels = ["Units", "Population", "Comparison"];
  for (const format of ["html", "markdown"]) for (const layout of ["compact", "counts"]) {
    for (const shared of [[], ["units"], ["units", "population"], fields, "single"]) {
      const { spec, config } = layout === "counts" ? countFixture(t, format) : fixture(t, format);
      if (shared === "single") spec.quantities = spec.quantities.slice(0, 1);
      for (const key of fields) spec.quantities[0][key] = "Selected " + key;
      if (shared !== "single") for (const [index, quantity] of spec.quantities.entries()) for (const key of fields) {
        quantity[key] = spec.quantities[0][key] + (index && !shared.includes(key) ? " " : "");
      }
      spec.blocks = [{ block_id: "values", kind: "table", layout,
        quantity_ids: spec.quantities.map(quantity => quantity.quantity_id).reverse() }];
      const table = render(spec, config).blocks[0], { note, headings, rows } = tableParts(table.content, format);
      const common = shared === "single" ? fields : shared;
      assert.deepEqual(headings, ["Quantity", layout === "counts" ? "Count" : "Estimate",
        ...(layout === "compact" ? ["Uncertainty"] : []), ...labels.filter((_, index) => !common.includes(fields[index]))]);
      assert.deepEqual(rows.map(row => row[0]), [...spec.quantities].reverse().map(quantity => quantity.label));
      for (const [index, key] of fields.entries()) {
        assert.equal(note.includes(labels[index] + ": "), common.includes(key));
        if (common.includes(key)) assert.ok(note.includes(labels[index] + ": " + spec.quantities[0][key]));
        else assert.deepEqual(rows.map(row => row[headings.indexOf(labels[index])]), [...spec.quantities].reverse().map(quantity => quantity[key]));
      }
      assert.ok(rows.every(row => row.length === headings.length));
      const positions = labels.filter((_, index) => common.includes(fields[index])).map(label => note.indexOf(label + ": "));
      assert.deepEqual(positions, [...positions].sort((a, b) => a - b));
      if (layout === "compact") assert.ok(note.indexOf("Uncertainty: ") > (positions.at(-1) ?? -1));
      if (!note) assert.ok(!table.content.includes("<caption>"));
      assert.equal(verify(spec, table.content, config).ok, true);
    }
  }
});

test("compact shared intervals retain endpoints and source metadata inside the existing envelopes", t => {
  for (const format of ["html", "markdown"]) {
    const { spec, config } = fixture(t, format), legacy = render(spec, config);
    spec.blocks[0].layout = "compact";
    const result = render(spec, config), { note, headings, rows } = tableParts(result.blocks[0].content, format);
    assert.deepEqual(result.sources, legacy.sources);
    assert.deepEqual(result.quantities, legacy.quantities);
    assert.deepEqual(Object.keys(result), Object.keys(legacy));
    assert.deepEqual(Object.keys(result.blocks[0]), Object.keys(legacy.blocks[0]));
    assert.equal(result.blocks[1].content, legacy.blocks[1].content);
    assert.deepEqual(headings, ["Quantity", "Estimate", "Uncertainty", "Comparison"]);
    assert.match(note, /Uncertainty: 95% interval.*stratified percentile bootstrap/);
    assert.equal((result.blocks[0].content.match(/stratified percentile bootstrap/g) || []).length, 1);
    assert.equal(rows[0][2], format === "html" ? "[+1.52, +1.98]" : "\\[\\+1.52, \\+1.98\\]");
    assert.equal(rows[1][2], format === "html" ? "[0.60, 0.96]" : "\\[0.60, 0.96\\]");
    const checked = verify(spec, result.fragment, config);
    assert.deepEqual(checked.checked_blocks, result.blocks.map(({ block_id, sha256 }) => ({ block_id, sha256 })));
    assert.deepEqual(checked.checked_quantities, ["rule_value", "gain"]);
    assert.equal(checked.artifact_sha256, sha256(result.fragment));
    assert.equal(checked.presentation_version, legacy.presentation_version);
  }
});

test("compact mixed interval methods, levels and availability remain attached to their rows", t => {
  for (const format of ["html", "markdown"]) for (const changed of ["method", "level", "absent"]) {
    const { spec, config } = fixture(t, format);
    spec.blocks[0].layout = "compact";
    if (changed === "absent") delete spec.quantities[1].interval;
    else spec.quantities[1].interval[changed] = changed === "method" ? "profile likelihood" : .9;
    const { note, headings, rows } = tableParts(render(spec, config).blocks[0].content, format);
    assert.ok(headings.includes("Uncertainty"));
    assert.ok(!note.includes("Uncertainty: "));
    assert.match(rows[0][2], /95% interval.*stratified percentile bootstrap/);
    if (changed === "absent") assert.equal(rows[1][2], "Not supplied");
    else assert.match(rows[1][2], changed === "method" ? /95% interval.*profile likelihood/ : /90% interval.*stratified percentile bootstrap/);
    assert.equal(verify(spec, render(spec, config).fragment, config).ok, true);
  }
});

test("compact tables with no intervals state absence once and omit the uncertainty column", t => {
  for (const format of ["html", "markdown"]) {
    const { spec, config } = fixture(t, format);
    for (const quantity of spec.quantities) delete quantity.interval;
    spec.blocks[0].layout = "compact";
    const content = render(spec, config).blocks[0].content, { note, headings, rows } = tableParts(content, format);
    assert.ok(note.includes("Uncertainty: Not supplied"));
    assert.equal((content.match(/Not supplied/g) || []).length, 1);
    assert.deepEqual(headings, ["Quantity", "Estimate", "Comparison"]);
    assert.ok(rows.every(row => row.length === 3));
  }
});

test("count formatting is block-local, accepts zero and safe integers and preserves quantity precision", t => {
  for (const format of ["html", "markdown"]) {
    const { spec, config } = countFixture(t, format), legacy = render(spec, config);
    spec.blocks[0].layout = "counts";
    spec.blocks.push({ block_id: "legacy", kind: "table", quantity_ids: ["count"] },
      { block_id: "compact", kind: "table", layout: "compact", quantity_ids: ["count"] },
      { block_id: "finding", kind: "headlines", quantity_ids: ["count"] });
    const result = render(spec, config), { headings, rows, note } = tableParts(result.blocks[0].content, format);
    assert.deepEqual(headings, ["Quantity", "Count"]);
    assert.deepEqual(rows.map(row => row[1]), ["450", "0", "9007199254740991"]);
    assert.ok(!note.includes("Uncertainty"));
    assert.ok(!result.blocks[0].content.includes("Not supplied"));
    for (const block of result.blocks.slice(1)) assert.ok(block.content.includes(format === "html" ? "+450.00" : "\\+450.00"));
    assert.deepEqual(result.quantities, legacy.quantities);
    assert.deepEqual(result.sources, legacy.sources);
    const checked = verify(spec, result.fragment, config);
    assert.deepEqual(checked.checked_quantities, ["count", "zero", "maximum"]);
    assert.deepEqual(checked.checked_blocks, result.blocks.map(({ block_id, sha256 }) => ({ block_id, sha256 })));
    for (const block of result.blocks) assert.equal(block.sha256, sha256(block.content));
  }
});

test("HTML line-ending equivalence holds across count, legacy table and headline blocks sharing a label", t => {
  const { spec, config } = countFixture(t);
  spec.quantities[0].label = "Completed\r\nrecords";
  spec.blocks[0].layout = "counts";
  spec.blocks.push({ block_id: "legacy", kind: "table", quantity_ids: ["count"] },
    { block_id: "finding", kind: "headlines", quantity_ids: ["count"] });
  const result = render(spec, config);
  assert.ok(result.blocks[1].content.includes("Completed\r\nrecords"));
  const lf = result.fragment.replace(/\r\n/g, "\n");
  for (const artifact of [result.fragment, lf, lf.replace(/\n/g, "\r\n")]) {
    const receipt = verify(spec, artifact, config);
    assert.equal(receipt.artifact_sha256, sha256(artifact));
    assert.deepEqual(receipt.checked_blocks, result.blocks.map(({ block_id, sha256 }) => ({ block_id, sha256 })));
  }
  assert.throws(() => verify(spec, lf.replaceAll("Completed\nrecords", "All\nrecords"), config), /Actual labeled block differs/);
});

test("opt-in notes and cells are escaped, correctly placed and verified as complete blocks", t => {
  for (const format of ["html", "markdown"]) for (const layout of ["compact", "counts"]) {
    const { spec, config } = layout === "counts" ? countFixture(t, format) : fixture(t, format);
    for (const quantity of spec.quantities) quantity.units = '<script>"units"</script> | **literal** &#39;\r\nnext';
    spec.quantities[0].label = "Learner's <label> | **name**";
    spec.blocks = [spec.blocks[0]];
    spec.blocks[0].layout = layout;
    const result = render(spec, config), content = result.blocks[0].content, { note, headings, rows } = tableParts(content, format);
    assert.ok(!content.includes("<script>"));
    assert.ok(!content.includes("<label>"));
    assert.ok(note.includes("&lt;script&gt;&quot;units&quot;&lt;/script&gt;"));
    assert.ok(note.includes("&amp;#39;"));
    assert.ok(rows[0][0].includes("Learner&#39;s &lt;label&gt;"));
    assert.ok(rows.every(row => row.length === headings.length));
    if (format === "html") assert.match(content, /<table>\n<caption>[\s\S]*<\/caption>\n<thead>/);
    else {
      assert.ok(note.includes("\\| \\*\\*literal\\*\\*"));
      assert.ok(note.includes("<br>next"));
      assert.ok(content.includes(note + "\n\n| "));
    }
    assert.equal(verify(spec, result.fragment.replace(/\r\n/g, "\n").replace(/\n/g, "\r\n"), config).ok, true);
    for (const original of [note, rows[0][0], rows[0][1]]) {
      const incorrect = result.fragment.replace(content, content.replace(original, "Changed verified content"));
      assert.notEqual(incorrect, result.fragment);
      assert.throws(() => verify(spec, incorrect + "\nCorrect reference: " + original, config), /Actual labeled block differs/);
    }
    const checked = verify(spec, '<h2 id="results">Results</h2>\n' + result.fragment, config);
    assert.match(checked.coverage, /Surrounding prose.*were not verified/);
  }
});

test("opt-in tables omit an empty note when every context and interval description varies", t => {
  for (const format of ["html", "markdown"]) for (const layout of ["compact", "counts"]) {
    const { spec, config } = layout === "counts" ? countFixture(t, format) : fixture(t, format);
    for (const [index, quantity] of spec.quantities.entries()) for (const field of ["units", "population", "comparison"]) quantity[field] += " " + index;
    if (layout === "compact") spec.quantities[1].interval.method = "profile likelihood";
    spec.blocks[0].layout = layout;
    const content = render(spec, config).blocks[0].content;
    assert.equal(tableParts(content, format).note, "");
    assert.ok(!content.includes("<caption>"));
    assert.ok(content.split("\n")[1].startsWith(format === "html" ? "<table>" : "| "));
  }
});

test("layouts reject unknown values and all supplied headline layouts", t => {
  for (const format of ["html", "markdown"]) {
    const { spec, config } = fixture(t, format);
    for (const layout of ["wide", "", null, undefined, false, 1, {}]) {
      const changed = structuredClone(spec); changed.blocks[0].layout = layout;
      assert.throws(() => render(changed, config), error => error.code === "INVALID_PRESENTATION");
    }
    for (const layout of ["compact", "counts", null, undefined]) {
      const changed = structuredClone(spec); changed.blocks[1].layout = layout;
      assert.throws(() => render(changed, config), error => error.code === "INVALID_PRESENTATION");
    }
  }
});

test("count layouts reject intervals and negative, fractional or unsafe values at every selected locator", t => {
  for (const format of ["html", "markdown"]) {
    const { spec, config } = countFixture(t, format);
    spec.blocks[0].layout = "counts";
    for (const locator of ["/negative", "/fractional", "/unsafe"]) {
      const changed = structuredClone(spec); changed.quantities[1].value = locator;
      assert.throws(() => render(changed, config), error => error.code === "INVALID_PRESENTATION");
    }
    spec.quantities[1].interval = { lower: "/bounds/0", upper: "/bounds/1", level: .95, method: "percentile bootstrap" };
    assert.throws(() => render(spec, config), error => error.code === "INVALID_PRESENTATION");
    delete spec.blocks[0].layout;
    assert.equal(render(spec, config).ok, true, "The source quantity remains usable as an estimate.");
  }
});

test("resolved quantities preserve their source, interval and visible scientific context", t => {
  const { spec, config } = fixture(t);
  const result = render(spec, config);
  assert.equal(result.quantities[0].value, 1.7539);
  assert.deepEqual(result.quantities[0].interval, { lower: 1.5235, upper: 1.9837, level: .95, method: "stratified percentile bootstrap" });
  assert.deepEqual(result.quantities[0].source.interval_locators, { lower: "/bootstrap/rule/0", upper: "/bootstrap/rule/1" });
  for (const key of ["units", "population", "comparison"]) assert.ok(result.blocks.every(b => b.content.includes(spec.quantities[0][key])));
  const table = result.blocks[0].content;
  assert.equal((table.match(/<th scope=/g) || []).length, 6);
  for (const row of table.matchAll(/<tr>(.*?)<\/tr>/g)) if (row[1].includes("<td>")) assert.equal((row[1].match(/<td>/g) || []).length, 6);
  assert.equal(verify(spec, "<html><body>" + result.fragment + "</body></html>", config).ok, true);
});

test("Markdown preserves apostrophes and literal entities without breaking HTML character references", t => {
  const { spec, config } = fixture(t, "markdown");
  spec.quantities[0].label = "Learners' score and literal &#39;";
  spec.quantities[0].comparison = 'Program "offer" #1';
  const result = render(spec, config);
  // Valid entities render an apostrophe or quote. Escaping their # would instead
  // expose the entity's spelling to the reader; an original entity stays literal.
  assert.ok(result.fragment.includes("Learners&#39; score and literal &amp;#39;"));
  assert.ok(result.fragment.includes("Program &quot;offer&quot; #1"));
  assert.ok(!result.fragment.includes("&\\#"));
  assert.equal(verify(spec, result.fragment, config).ok, true);
});

test("actual wrong interval fails even when the correct numbers remain elsewhere", t => {
  const { spec, config } = fixture(t);
  const generated = render(spec, config);
  const incorrect = generated.fragment.replace("[+1.52, +1.98]", "[+1.62, +1.89]") + "\nCorrect values elsewhere: [+1.52, +1.98]";
  assert.throws(() => verify(spec, incorrect, config), /Actual labeled block differs/);
  const outside = generated.fragment + "\nUnverified prose with an incorrect interval [1.62,1.89].";
  const coverage = verify(spec, outside, config);
  assert.equal(coverage.ok, true);
  assert.match(coverage.coverage, /Surrounding prose.*were not verified/);
});

test("header changes and shifted cells fail whole-block verification", t => {
  const { spec, config } = fixture(t);
  const generated = render(spec, config).fragment;
  assert.throws(() => verify(spec, generated.replace("<th scope=\"col\">Estimate</th>", ""), config), /Actual labeled block differs/);
  assert.throws(() => verify(spec, generated.replace("<td>+1.75</td>", "<td>109</td><td>+1.75</td>"), config), /Actual labeled block differs/);
  assert.throws(() => verify(spec, generated.replace("Frozen rule minus no offers", "No offers minus frozen rule"), config), /Actual labeled block differs/);
});

test("source modification, unresolved sources and invalid JSON cannot produce validated blocks", t => {
  const { root, spec, config } = fixture(t);
  const generated = render(spec, config).fragment;
  fs.appendFileSync(path.join(root, "results.json"), " ");
  assert.throws(() => verify(spec, generated, config), /Source hash mismatch/);
  spec.sources[0].path = "absent.json";
  assert.throws(() => render(spec, config), /Could not read source/);
  fs.writeFileSync(path.join(root, "invalid.json"), "not JSON");
  spec.sources[0].path = "invalid.json"; spec.sources[0].sha256 = sha256("not JSON");
  assert.throws(() => render(spec, config), /Source is not valid JSON/);
});

test("numbers must come from exact existing JSON pointers, with escaped keys supported", t => {
  const { spec, config } = fixture(t);
  for (const locator of [1.75, "/absent", "/bootstrap/rule/01", "/bootstrap/rule/length", "/a~2b", "/constructor"]) {
    const changed = structuredClone(spec); changed.quantities[0].value = locator;
    assert.throws(() => render(changed, config), error => error.code === "INVALID_PRESENTATION");
  }
  spec.quantities[0].value = "/a~1b/~0value";
  delete spec.quantities[0].interval;
  const result = render(spec, config);
  assert.equal(result.quantities[0].value, -.001);
  assert.ok(result.fragment.includes("<td>0.00</td>"));
  assert.ok(!result.fragment.includes("<td>-0.00</td>"));
});

test("rejects nonnumbers, nonfinite estimates and reversed intervals without imposing interval centering", t => {
  const { root, spec, config } = fixture(t);
  for (const token of ['"1.75"', "null", "1e999"]) {
    const bytes = '{"estimate":' + token + '}';
    fs.writeFileSync(path.join(root, "bad.json"), bytes);
    const changed = structuredClone(spec);
    changed.sources.push({ source_id: "bad", path: "bad.json", sha256: sha256(bytes) });
    changed.quantities[0].source_id = "bad"; changed.quantities[0].value = "/estimate"; delete changed.quantities[0].interval;
    assert.throws(() => render(changed, config), /finite JSON number/);
  }
  const reversed = structuredClone(spec);
  [reversed.quantities[0].interval.lower, reversed.quantities[0].interval.upper] = [reversed.quantities[0].interval.upper, reversed.quantities[0].interval.lower];
  assert.throws(() => render(reversed, config), /endpoints are reversed/);
  spec.quantities[0].value = "/gain";
  assert.equal(render(spec, config).quantities[0].value, .7792, "A valid asymmetric/bias-corrected interval need not contain its point estimate; metadata suitability requires review.");
});

test("HTML and Markdown data cells are escaped and cannot insert columns or markup", t => {
  const { spec, config } = fixture(t);
  spec.quantities[0].label = '<script>alert("bad")</script> | **label** [link](url)\nnext';
  const htmlResult = render(spec, config);
  assert.ok(!htmlResult.fragment.includes("<script>"));
  assert.ok(htmlResult.fragment.includes("&lt;script&gt;"));
  spec.format = "markdown";
  const md = render(spec, config).fragment;
  assert.ok(md.includes("\\| \\*\\*label\\*\\* \\[link\\](url)".replace("(url)", "\\(url\\)")));
  assert.ok(md.includes("<br>next"));
  assert.equal(verify(spec, md.replace(/\n/g, "\r\n"), config).ok, true);
});

test("verification rejects missing, duplicated and unselected generated blocks", t => {
  const { spec, config } = fixture(t);
  const generated = render(spec, config);
  assert.throws(() => verify(spec, generated.blocks[0].content, config), /Missing or duplicated/);
  assert.throws(() => verify(spec, generated.fragment + generated.blocks[0].content, config), /Missing or duplicated/);
  assert.throws(() => verify(spec, generated.fragment + "<!-- cc-presentation:unknown:start -->", config), /unselected presentation block/);
  spec.blocks[0].quantity_ids.push("missing");
  assert.throws(() => render(spec, config), /Unknown quantity/);
});

test("standalone CLI resolves inputs beside the spec, returns fragments and never creates files", t => {
  const { root, spec } = fixture(t, "markdown");
  const specPath = path.join(root, "presentation.json");
  fs.writeFileSync(specPath, JSON.stringify(spec));
  const cli = path.resolve(__dirname, "../scripts/present.cjs");
  const before = fs.readdirSync(root);
  const invoke = args => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", windowsHide: true });
  const rendered = invoke(["render", "--input", specPath]);
  assert.equal(rendered.status, 0, rendered.stdout + rendered.stderr);
  const result = JSON.parse(rendered.stdout);
  assert.deepEqual(fs.readdirSync(root), before);
  const artifact = path.join(root, "actual.md");
  fs.writeFileSync(artifact, result.fragment);
  const verified = invoke(["verify", "--input", specPath, "--artifact", artifact]);
  assert.equal(verified.status, 0, verified.stdout + verified.stderr);
  assert.deepEqual(JSON.parse(verified.stdout).checked_quantities, ["rule_value", "gain"]);
  fs.writeFileSync(artifact, result.fragment.replace("Frozen rule utility", "Attendance effect"));
  assert.equal(invoke(["verify", "--input", specPath, "--artifact", artifact]).status, 1);
  assert.equal(invoke(["render", "--input", specPath, "--output", "bypass.html"]).status, 1);
  assert.ok(!fs.existsSync(path.join(root, "bypass.html")));
});
