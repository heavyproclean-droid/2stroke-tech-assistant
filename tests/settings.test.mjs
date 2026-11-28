import assert from "node:assert/strict";
import test from "node:test";
import {
  applySettings,
  getSettings,
  initializeSettingsUI
} from "../js/settings.js";

function installBrowserMocks(initialSettings = null) {
  const storage = new Map();
  if (initialSettings) {
    storage.set("twoStrokeSettings", JSON.stringify(initialSettings));
  }

  globalThis.localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value)
  };

  const classes = new Set();
  globalThis.document = {
    body: {
      classList: {
        toggle: (name, enabled) => {
          if (enabled) classes.add(name);
          else classes.delete(name);
        }
      }
    },
    getElementById: id => elements.get(id)
  };

  const elements = new Map();
  const listeners = new Map();
  [
    "darkModeToggle",
    "gloveModeToggle",
    "oneHandModeToggle",
    "largeTextToggle",
    "highContrastToggle"
  ].forEach(id => {
    elements.set(id, {
      checked: false,
      addEventListener: (type, listener) => {
        listeners.set(`${id}:${type}`, listener);
      }
    });
  });

  return { classes, elements, listeners, storage };
}

test("settings load defaults and persist changes to the page", () => {
  const { classes, elements, listeners, storage } = installBrowserMocks();

  assert.deepEqual(getSettings(), {
    darkMode: false,
    gloveMode: false,
    oneHandMode: false,
    largeText: false,
    highContrast: false
  });
  assert.ok(storage.has("twoStrokeSettings"));

  initializeSettingsUI();
  const darkModeToggle = elements.get("darkModeToggle");
  assert.equal(darkModeToggle.checked, false);

  listeners.get("darkModeToggle:change")({ target: { checked: true } });

  assert.equal(JSON.parse(storage.get("twoStrokeSettings")).darkMode, true);
  assert.ok(classes.has("dark-mode"));
});

test("saved settings initialize all controls and body classes", () => {
  const savedSettings = {
    darkMode: true,
    gloveMode: true,
    oneHandMode: false,
    largeText: true,
    highContrast: false
  };
  const { classes, elements } = installBrowserMocks(savedSettings);

  initializeSettingsUI();
  applySettings();

  assert.equal(elements.get("darkModeToggle").checked, true);
  assert.equal(elements.get("gloveModeToggle").checked, true);
  assert.equal(elements.get("oneHandModeToggle").checked, false);
  assert.equal(elements.get("largeTextToggle").checked, true);
  assert.equal(elements.get("highContrastToggle").checked, false);
  assert.deepEqual([...classes].sort(), ["dark-mode", "glove-mode", "large-text"]);
});
