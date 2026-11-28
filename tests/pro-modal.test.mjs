import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  initializeUpgradeModal,
  showUpgradeModal
} from "../js/pro/upgradeModal.js";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function installDocumentMock() {
  const elements = new Map();
  const listeners = new Map();

  for (const id of [
    "proModal",
    "proFeatureName",
    "upgradeBtn",
    "closeModalBtn"
  ]) {
    const classes = new Set(["hidden"]);
    elements.set(id, {
      classList: {
        add: name => classes.add(name),
        remove: name => classes.delete(name),
        contains: name => classes.has(name)
      },
      textContent: "",
      addEventListener: (type, listener) => {
        listeners.set(`${id}:${type}`, listener);
      }
    });
  }

  globalThis.document = {
    getElementById: id => elements.get(id),
    addEventListener: (type, listener) => {
      listeners.set(`document:${type}`, listener);
    }
  };

  return { elements, listeners };
}

test("Maybe Later, backdrop clicks, and Escape dismiss the Pro modal", () => {
  const { elements, listeners } = installDocumentMock();
  initializeUpgradeModal();
  showUpgradeModal("Advanced Diagnostics");

  assert.equal(elements.get("proFeatureName").textContent, "Advanced Diagnostics");
  assert.equal(elements.get("proModal").classList.contains("hidden"), false);

  listeners.get("closeModalBtn:click")();
  assert.equal(elements.get("proModal").classList.contains("hidden"), true);

  showUpgradeModal();
  listeners.get("proModal:click")({ target: elements.get("proModal") });
  assert.equal(elements.get("proModal").classList.contains("hidden"), true);

  showUpgradeModal();
  listeners.get("document:keydown")({ key: "Escape" });
  assert.equal(elements.get("proModal").classList.contains("hidden"), true);
});

test("Upgrade invokes the configured unavailable-purchase handling", () => {
  const { listeners } = installDocumentMock();
  let upgradeRequested = false;
  initializeUpgradeModal({
    onUpgrade: () => {
      upgradeRequested = true;
    }
  });

  listeners.get("upgradeBtn:click")();

  assert.equal(upgradeRequested, true);
});

test("the modal hidden class overrides its visible modal display style", () => {
  const css = readFileSync(resolve(repositoryRoot, "css/style.css"), "utf8");

  assert.match(css, /\.modal\.hidden\s*\{\s*display:\s*none;/);
});
