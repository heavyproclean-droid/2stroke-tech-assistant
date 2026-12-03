import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { scoreEngine } from "../js/engine/scoreEngine.js";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = path => readFileSync(resolve(repositoryRoot, path), "utf8");
const existsFromRoot = path =>
  existsSync(resolve(repositoryRoot, path.replace(/^\.\//, "")));

test("HTML loads the diagnostic tree before the app as an ES module", () => {
  const html = read("index.html");
  const app = read("js/app.js");

  assert.match(html, /<script src="js\/engine\/diagnostics\.js"><\/script>/);
  assert.match(html, /<script type="module" src="js\/app\.js"><\/script>/);
  assert.ok(
    html.indexOf("js/engine/diagnostics.js") < html.indexOf("js/app.js")
  );
  assert.match(app, /scoreEngine\(state\)/);
  assert.match(app, /Possible causes, ranked by matching evidence/);
  assert.match(app, /\.register\("\.\/service-worker\.js"\)/);
});

test("guided checks avoid generic compression and overheating diagnoses", () => {
  const app = read("js/app.js");
  const diagnostics = read("js/engine/diagnostics.js");
  const procedures = read("js/data/procedures.js");

  assert.match(read("js/guidedDiagnostics.js"), /overheat: "overheat_cooling"/);
  assert.match(diagnostics, /compression_spec_check/);
  assert.match(diagnostics, /overheat_unresolved/);
  assert.doesNotMatch(diagnostics, /probability:\s*\d+/);
  assert.doesNotMatch(procedures, /10 turns from thread engagement/);
});

test("every guided answer points to a real step and unknown model is supported", () => {
  const source = read("js/engine/diagnostics.js");
  const context = { window: {} };
  runInNewContext(source, context);
  const tree = context.window.diagnosticTree;
  for (const [nodeId, node] of Object.entries(tree)) {
    for (const option of node.options || []) {
      assert.ok(tree[option.next], `${nodeId} points to missing step ${option.next}`);
    }
  }
  assert.match(read("index.html"), /<option value="unsure">/);
  assert.match(read("js/guidedDiagnostics.js"), /unsure: "not_sure_start"/);
  assert.match(read("js/guidedDiagnostics.js"), /I.m not sure yet/);
});

test("loud noise path offers stop and shop referral without diagnosing the cause", () => {
  const context = { window: {} };
  runInNewContext(read("js/engine/diagnostics.js"), context);
  const tree = context.window.diagnosticTree;
  assert.match(read("index.html"), /value="engineNoise"/);
  assert.match(read("js/guidedDiagnostics.js"), /engineNoise: "engine_noise_triage"/);
  assert.equal(tree.engine_noise_triage.options[0].next, "engine_noise_stop");
  assert.equal(tree.engine_noise_triage.options[2].next, "engine_noise_pause");
  assert.match(tree.engine_noise_stop.repairs.join(" "), /experienced small-engine shop or authorized dealer/);
  assert.match(tree.engine_noise_stop.repairs.join(" "), /one piece of evidence, not a complete inspection/);
  assert.match(tree.engine_noise_pause.safety.join(" "), /overwhelming/);
  assert.match(tree.engine_noise_stop.repairs.join(" "), /150 PSI reading makes a large through-hole less likely/);
  assert.match(tree.engine_noise_stop.repairs.join(" "), /does not prove the piston is undamaged/);
});

test("runs-and-idles with another problem routes to focused symptom checks", () => {
  const context = { window: {} };
  runInNewContext(read("js/engine/diagnostics.js"), context);
  const tree = context.window.diagnosticTree;
  assert.match(read("index.html"), /value="runsOther"/);
  assert.match(read("js/guidedDiagnostics.js"), /runsOther: "runs_other_triage"/);
  assert.equal(tree.runs_other_triage.options[0].next, "engine_noise_triage");
  assert.equal(tree.runs_other_triage.options[1].next, "bog_wot_filter");
  assert.equal(tree.runs_other_triage.options[2].next, "overheat_cooling");
  assert.equal(tree.runs_other_triage.options[3].next, "smoke_mix");
});

test("complaint field text follows the active readable text and control colors", () => {
  const styles = read("css/style.css");
  assert.match(styles, /#diagnosticsView input, #diagnosticsView select, #diagnosticsView textarea/);
  assert.match(styles, /color: var\(--text-color, #1a1a1a\); background: var\(--control-bg, #fff\)/);
  assert.match(styles, /body\.dark-mode[\s\S]*--control-bg: #20282c/);
});

test("all local page, manifest, and service-worker resources exist", () => {
  const html = read("index.html");
  const manifest = JSON.parse(read("manifest.json"));
  const worker = read("service-worker.js");
  const cachedBlock = worker.match(/const FILES_TO_CACHE = \[([\s\S]*?)\];/);

  assert.ok(cachedBlock, "service worker cache list exists");

  const references = [
    ...[...html.matchAll(/(?:href|src)="([^"#]+)"/g)].map(match => match[1]),
    ...manifest.icons.map(icon => icon.src),
    ...[...cachedBlock[1].matchAll(/["']([^"']+)["']/g)].map(match => match[1])
  ].filter(reference => !/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(reference));

  for (const reference of references) {
    assert.ok(existsFromRoot(reference), `missing local resource: ${reference}`);
  }
});

test("the included Node server binds to localhost and defaults to port 8000", () => {
  const server = read("dev-server.mjs");
  assert.match(server, /host = "127\.0\.0\.1"/);
  assert.match(server, /port = 8000/);
  assert.match(server, /Content-Type/);
  assert.match(server, /2-Stroke Tech Assistant: http:\/\/localhost:8000/);
});

test("the service worker caches all first-release modules and refreshes the app cache", () => {
  const worker = read("service-worker.js");

  assert.match(worker, /const CACHE_NAME = "2stroke-tech-v17"/);
  assert.match(worker, /"\.\/js\/guidedDiagnostics\.js"/);
  assert.match(worker, /"\.\/js\/equipmentWorkspace\.js"/);
  assert.match(worker, /"\.\/js\/storage\/records\.js"/);
  assert.match(worker, /"\.\/js\/storage\/database\.js"/);
  assert.match(worker, /"\.\/js\/storage\/photos\.js"/);
  assert.match(worker, /"\.\/js\/settings\.js"/);
  assert.match(worker, /"\.\/js\/pro\/upgradeModal\.js"/);
  assert.match(worker, /"\.\/js\/pro\/knowledgeBase\.js"/);
  assert.match(worker, /"\.\/js\/pro\/localAccess\.js"/);
  assert.match(worker, /"\.\/js\/pro\/carburetorGuide\.js"/);
  assert.match(worker, /"\.\/js\/feedback\.js"/);
  assert.match(worker, /"\.\/js\/data\/carburetorParts\.js"/);
  assert.match(worker, /"\.\/js\/data\/knowledgeBase\.js"/);
});

test("technician tools are mode-gated while equipment records and references are available", () => {
  const html = read("index.html");

  assert.match(html, /id="advancedView"[^>]*data-technician-only/);
  assert.doesNotMatch(html, /id="serviceLogView"[^>]*data-pro-only/);
  assert.doesNotMatch(html, /id="knowledgeView"[^>]*data-pro-only/);
  assert.match(html, /id="equipmentView"/);
  assert.match(html, /id="technicianModeToggle"/);
  assert.match(read("js/equipmentWorkspace.js"), /MAX_FREE_EQUIPMENT = 1/);
  assert.match(read("js/equipmentWorkspace.js"), /equipmentHistory/);
});

test("repair jobs can be saved as waiting and resumed before completion", () => {
  const html = read("index.html");
  const workspace = read("js/equipmentWorkspace.js");
  assert.match(html, /id="serviceStatus"/);
  assert.match(html, /value="waiting-for-parts"/);
  assert.match(html, /id="serviceNextStep"/);
  assert.match(workspace, /Resume this job/);
  assert.match(workspace, /Update repair progress/);
  assert.match(workspace, /status === "completed"/);
});

test("prior repair history is surfaced as context without changing evidence ranking", () => {
  const app = read("js/app.js");
  assert.match(app, /Recent work to keep in mind/);
  assert.match(app, /does not confirm the cause or change the ranked evidence score/);
  assert.deepEqual(
    scoreEngine({ noStart: true }),
    scoreEngine({ noStart: true, priorWork: [{ system: "recoil-starter", description: "Replaced recoil" }] })
  );
});

test("equipment form labels and examples remain readable in dark mode", () => {
  const html = read("index.html");
  const styles = read("css/style.css");
  for (const id of ["equipmentNickname", "equipmentType", "equipmentMake", "equipmentModel", "equipmentYear", "equipmentEngineModel", "equipmentCarburetorModel", "equipmentSerialNumber"]) {
    assert.match(html, new RegExp(`<label for="${id}">`));
  }
  assert.match(html, /class="field-help"/);
  assert.match(styles, /\.equipment-modal-content[^\{]*\{[^}]*background: var\(--surface-color, #fff\); color: var\(--text-color, #1a1a1a\)/);
});

test("the unused audio-analysis placeholder is removed", () => {
  const html = read("index.html");
  const app = read("js/app.js");
  const styles = read("css/style.css");
  const features = read("js/pro/proFeatures.js");

  assert.doesNotMatch(html, /audioView|Audio Diagnostics|Audio Analysis/);
  assert.doesNotMatch(app, /startAudioBtn|stopAudioBtn|audioVisualizer/);
  assert.doesNotMatch(styles, /#audioResults|#audioVisualizer/);
  assert.doesNotMatch(features, /AUDIO_DIAGNOSTICS|audioDiagnostics/);
});

test("diagnostic scoring ranks matching causes without false low-compression evidence", () => {
  const results = scoreEngine({ noStart: true, compression: null });

  assert.equal(results[0].id, "fuelDelivery");
  assert.equal(results[0].score, 10);
  assert.ok(
    results.every((result, index) =>
      index === 0 || results[index - 1].score >= result.score
    )
  );
  assert.equal(results.find(result => result.id === "lowCompression").score, 6);
  assert.equal(results[0].procedure.title, "Fuel System Inspection and Repair");
});

test("compression is scored against the entered model-specific minimum", () => {
  const results = scoreEngine({ compression: 80, compressionMinimum: 100 });

  assert.equal(results[0].id, "lowCompression");
  assert.equal(results[0].score, 30);
});

test("compression without a model-specific minimum does not imply low compression", () => {
  const results = scoreEngine({ compression: 80 });

  assert.equal(results.some(result => result.id === "lowCompression"), false);
});
