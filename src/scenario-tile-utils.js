const DEFAULT_INACTIVE_STATES = new Set([
  "closed",
  "disarmed",
  "idle",
  "locked",
  "not_home",
  "off",
  "paused",
  "standby",
]);

export function matchesState(stateObj, condition) {
  if (!condition || typeof condition !== "object") return false;
  if (!stateObj) return false;

  const actual = condition.attribute
    ? stateObj.attributes?.[condition.attribute]
    : stateObj.state;

  if (Object.hasOwn(condition, "state")) {
    const expected = Array.isArray(condition.state)
      ? condition.state
      : [condition.state];
    return expected.map(String).includes(String(actual));
  }

  if (Object.hasOwn(condition, "state_not")) {
    const excluded = Array.isArray(condition.state_not)
      ? condition.state_not
      : [condition.state_not];
    return !excluded.map(String).includes(String(actual));
  }

  return false;
}

export function isUnavailable(stateObj) {
  if (!stateObj || stateObj.state === "unavailable") return true;
  if (stateObj.state !== "unknown") return false;

  const domain = String(stateObj.entity_id ?? "").split(".", 1)[0];
  return !["button", "input_button"].includes(domain);
}

export function normalizeOpacity(value) {
  if (value === undefined || value === null || value === "") return "100%";

  const raw = String(value).trim();
  const numeric = Number(raw.endsWith("%") ? raw.slice(0, -1) : raw);
  if (!Number.isFinite(numeric)) return "100%";

  return `${Math.min(100, Math.max(0, numeric))}%`;
}

export function isActive(stateObj, configuredStates) {
  if (isUnavailable(stateObj)) return false;
  if (configuredStates !== undefined) {
    const states = Array.isArray(configuredStates)
      ? configuredStates
      : [configuredStates];
    return states.map(String).includes(String(stateObj.state));
  }
  return !DEFAULT_INACTIVE_STATES.has(stateObj.state);
}

export function resolveLabel(hass, config, stateObj) {
  if (config.name_attribute) {
    const value = stateObj?.attributes?.[config.name_attribute];
    if (value !== undefined && value !== null) return String(value);
  }
  if (config.name !== undefined && config.name !== null) {
    return String(config.name);
  }
  return String(stateObj?.attributes?.friendly_name ?? config.entity ?? "");
}

export function resolveHighlightRules(hass, config) {
  const configured = config.highlights ?? (config.highlight ? [config.highlight] : []);
  const rules = Array.isArray(configured) ? configured : [configured];

  return rules
    .map((rule) => {
      if (typeof rule === "string") {
        return { text: rule, color: "var(--error-color)" };
      }
      if (!rule || typeof rule !== "object") return undefined;

      let text = rule.text;
      if (rule.attribute) {
        const sourceEntity = rule.entity ?? config.entity;
        text = hass?.states?.[sourceEntity]?.attributes?.[rule.attribute];
      }

      if (text === undefined || text === null || String(text) === "") {
        return undefined;
      }

      return {
        text: String(text),
        color: rule.color ?? "var(--error-color)",
      };
    })
    .filter(Boolean);
}

export function splitHighlightedText(label, rules) {
  if (!label || !rules.length) return [{ text: label, color: undefined }];

  const matches = [];
  rules.forEach((rule, ruleIndex) => {
    let from = 0;
    while (from <= label.length - rule.text.length) {
      const index = label.indexOf(rule.text, from);
      if (index === -1) break;
      matches.push({
        start: index,
        end: index + rule.text.length,
        color: rule.color,
        ruleIndex,
      });
      from = index + Math.max(rule.text.length, 1);
    }
  });

  matches.sort((a, b) => a.start - b.start || a.ruleIndex - b.ruleIndex);

  const parts = [];
  let cursor = 0;
  for (const match of matches) {
    if (match.start < cursor) continue;
    if (match.start > cursor) {
      parts.push({ text: label.slice(cursor, match.start), color: undefined });
    }
    parts.push({ text: label.slice(match.start, match.end), color: match.color });
    cursor = match.end;
  }
  if (cursor < label.length) {
    parts.push({ text: label.slice(cursor), color: undefined });
  }

  return parts.length ? parts : [{ text: label, color: undefined }];
}

