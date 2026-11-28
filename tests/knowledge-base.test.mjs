import assert from "node:assert/strict";
import test from "node:test";
import { knowledgeBaseParts } from "../js/data/knowledgeBase.js";
import { searchKnowledgeBaseParts } from "../js/pro/knowledgeBase.js";
import { hasFeature } from "../js/pro/proManager.js";

test("parts search matches names, functions, and reference numbers", () => {
  assert.deepEqual(
    searchKnowledgeBaseParts("carburetor").map(part => part.id),
    ["carburetor"]
  );
  assert.deepEqual(
    searchKnowledgeBaseParts("screens dirt").map(part => part.id),
    ["fuel-filter"]
  );
  assert.deepEqual(
    searchKnowledgeBaseParts("kb-03").map(part => part.id),
    ["primer-bulb"]
  );
  assert.deepEqual(
    searchKnowledgeBaseParts("oem-123", [
      {
        id: "model-part",
        name: "Part",
        system: "Engine",
        function: "Example",
        referenceNumber: "KB-07",
        partNumber: "OEM-123"
      }
    ]).map(part => part.id),
    ["model-part"]
  );
});

test("blank searches return all parts and unmatched searches return none", () => {
  assert.equal(searchKnowledgeBaseParts("  ").length, knowledgeBaseParts.length);
  assert.deepEqual(searchKnowledgeBaseParts("not a part"), []);
});

test("Pro-only features follow the saved Pro activation state", () => {
  let activation = null;
  globalThis.localStorage = {
    getItem: key => key === "proActivated" ? activation : null
  };

  assert.equal(hasFeature("Knowledge Base"), false);
  activation = "true";
  assert.equal(hasFeature("Knowledge Base"), true);

  delete globalThis.localStorage;
});
