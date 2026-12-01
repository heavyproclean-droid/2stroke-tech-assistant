import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { carburetorParts } from "../js/data/carburetorParts.js";
import { shouldOfferCarburetorGuide } from "../js/pro/carburetorGuide.js";

test("carburetor cleaning and rebuild recommendations offer the exploded view", () => {
  assert.equal(
    shouldOfferCarburetorGuide({
      repairs: ["Clean carburetor"]
    }),
    true
  );
  assert.equal(
    shouldOfferCarburetorGuide({
      procedure: {
        title: "Carburetor Cleaning and Inspection",
        steps: []
      }
    }),
    true
  );
  assert.equal(shouldOfferCarburetorGuide({ id: "cloggedCarb" }), true);
});

test("unrelated recommendations do not offer the carburetor exploded view", () => {
  assert.equal(
    shouldOfferCarburetorGuide({
      repairs: ["Replace spark plug", "Inspect ignition module"]
    }),
    false
  );
});

test("diagram callouts correspond to unique explainer parts", () => {
  const partIds = carburetorParts.map(part => part.id);
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const diagramPartIds = [
    ...html.matchAll(/class="carb-diagram-part" data-carb-part-id="([^"]+)"/g)
  ].map(match => match[1]);

  assert.equal(new Set(partIds).size, partIds.length);
  assert.equal(partIds.length, 14);
  assert.deepEqual([...diagramPartIds].sort(), [...partIds].sort());
  assert.ok(carburetorParts.every(part =>
    part.name && part.function && part.serviceNote
  ));
});

test("carburetor view uses drawn layered components instead of labeled boxes", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const svg = html.match(/<svg id="carburetorExplodedDiagram"[\s\S]*?<\/svg>/)?.[0] || "";
  assert.match(svg, /Pump cover/);
  assert.match(svg, /Pump diaphragm/);
  assert.match(svg, /Metering diaphragm/);
  assert.match(svg, /carb-metal/);
  assert.match(svg, /carb-gasket/);
  assert.match(svg, /carb-diaphragm/);
  assert.doesNotMatch(svg, /<rect\b/);
});
