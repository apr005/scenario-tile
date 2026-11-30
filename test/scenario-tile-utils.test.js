import test from "node:test";
import assert from "node:assert/strict";
import {
  isActive,
  isUnavailable,
  matchesState,
  normalizeOpacity,
  resolveHighlightRules,
  resolveLabel,
  splitHighlightedText,
} from "../src/scenario-tile-utils.js";

test("normalizes background opacity as a clamped percentage", () => {
  assert.equal(normalizeOpacity(undefined), "100%");
  assert.equal(normalizeOpacity("10%"), "10%");
  assert.equal(normalizeOpacity(25), "25%");
  assert.equal(normalizeOpacity("-5%"), "0%");
  assert.equal(normalizeOpacity("150%"), "100%");
  assert.equal(normalizeOpacity("invalide"), "100%");
});

test("matches binary sensor states and inverse states", () => {
  const stateObj = { state: "on", attributes: { enabled: true } };
  assert.equal(matchesState(stateObj, { state: "on" }), true);
  assert.equal(matchesState(stateObj, { state: "off" }), false);
  assert.equal(matchesState(stateObj, { state_not: "off" }), true);
  assert.equal(matchesState(stateObj, { attribute: "enabled", state: true }), true);
});

test("recognizes unavailable and active states", () => {
  assert.equal(isUnavailable(undefined), true);
  assert.equal(isUnavailable({ entity_id: "sensor.exemple", state: "unknown" }), true);
  assert.equal(isUnavailable({ entity_id: "button.exemple", state: "unknown" }), false);
  assert.equal(isUnavailable({ entity_id: "input_button.exemple", state: "unknown" }), false);
  assert.equal(isUnavailable({ entity_id: "button.exemple", state: "unavailable" }), true);
  assert.equal(isActive({ state: "off" }), false);
  assert.equal(isActive({ state: "on" }), true);
  assert.equal(isActive({ state: "custom" }, ["custom"]), true);
});

test("resolves labels from attributes before configured names", () => {
  const stateObj = {
    state: "on",
    attributes: { friendly_name: "Volets", scenario_label: "Volets (ouverts)" },
  };
  assert.equal(resolveLabel({}, { entity: "sensor.volets", name: "Fixe", name_attribute: "scenario_label" }, stateObj), "Volets (ouverts)");
  assert.equal(resolveLabel({}, { entity: "sensor.volets", name: "Fixe" }, stateObj), "Fixe");
});

test("resolves a dynamic highlighted fragment from an entity attribute", () => {
  const hass = {
    states: {
      "sensor.volets": { attributes: { scenario_highlight: "(ouverts)" } },
    },
  };
  const rules = resolveHighlightRules(hass, {
    entity: "sensor.volets",
    highlight: { attribute: "scenario_highlight", color: "red" },
  });
  assert.deepEqual(rules, [{ text: "(ouverts)", color: "red" }]);
});

test("highlights fragments wherever they appear and ignores overlaps", () => {
  assert.deepEqual(splitHighlightedText("TEST milieu XXXX", [
    { text: "XXXX", color: "red" },
    { text: "TEST", color: "orange" },
  ]), [
    { text: "TEST", color: "orange" },
    { text: " milieu ", color: undefined },
    { text: "XXXX", color: "red" },
  ]);

  assert.deepEqual(splitHighlightedText("XXXX XXXX", [{ text: "XXXX", color: "red" }]), [
    { text: "XXXX", color: "red" },
    { text: " ", color: undefined },
    { text: "XXXX", color: "red" },
  ]);
});

