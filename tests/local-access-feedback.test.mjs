import assert from "node:assert/strict";
import test from "node:test";
import {
  createFeedbackExport,
  getFeedbackEntries,
  saveFeedbackEntry
} from "../js/feedback.js";
import {
  isProUser,
  setLocalOwnerAccessEnabled
} from "../js/pro/proManager.js";

function installStorage() {
  const values = new Map();
  globalThis.localStorage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key)
  };
  return values;
}

test("owner/test access grants Pro features only on the current browser", () => {
  const values = installStorage();

  assert.equal(isProUser(), false);
  setLocalOwnerAccessEnabled(true);
  assert.equal(isProUser(), true);
  assert.equal(values.get("localOwnerAccess"), "true");

  setLocalOwnerAccessEnabled(false);
  assert.equal(isProUser(), false);
  values.set("proActivated", "true");
  assert.equal(isProUser(), true);
  delete globalThis.localStorage;
});

test("feedback is saved locally and exported as a shareable JSON report", () => {
  installStorage();

  assert.equal(
    saveFeedbackEntry({
      category: "Diagnostics",
      message: "  The symptom flow needs a compression step.  "
    }),
    1
  );
  assert.equal(getFeedbackEntries()[0].message, "The symptom flow needs a compression step.");

  const report = JSON.parse(createFeedbackExport());
  assert.equal(report.app, "2-Stroke Tech Assistant");
  assert.equal(report.feedback.length, 1);
  assert.equal(report.feedback[0].category, "Diagnostics");
  delete globalThis.localStorage;
});

test("feedback cannot be saved without a topic and a message", () => {
  installStorage();
  assert.throws(
    () => saveFeedbackEntry({ category: "Other", message: "  " }),
    /Choose a topic and enter feedback/
  );
  delete globalThis.localStorage;
});
