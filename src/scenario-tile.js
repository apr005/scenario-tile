import { LitElement, css, html, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { styleMap } from "lit/directives/style-map.js";
import {
  isActive,
  isUnavailable,
  matchesState,
  normalizeOpacity,
  resolveHighlightRules,
  resolveLabel,
  splitHighlightedText,
} from "./scenario-tile-utils.js";

const HOLD_DELAY = 500;
const DOUBLE_TAP_DELAY = 250;

class ScenarioTile extends LitElement {
  static properties = {
    hass: { attribute: false },
    _config: { state: true },
  };

  static styles = css`
    :host {
      display: block;
      height: 100%;
      --scenario-tile-color: var(
        --scenario-tile-inactive-color,
        var(--state-inactive-color, var(--secondary-text-color))
      );
    }

    ha-card {
      --ha-card-border-width: 0px;
      box-sizing: border-box;
      height: 100%;
      min-height: 56px;
      overflow: hidden;
      border: var(--scenario-tile-border, none);
      background-color: var(
        --scenario-tile-background-color,
        var(--ha-card-background, var(--card-background-color))
      );
      transition:
        background-color 180ms ease-in-out,
        opacity 180ms ease-in-out;
    }

    .container {
      box-sizing: border-box;
      display: grid;
      grid-template-areas: "icon name";
      grid-template-columns: 36px minmax(0, 1fr);
      align-items: center;
      column-gap: 10px;
      min-height: 56px;
      height: 100%;
      padding: 10px;
      outline: none;
      -webkit-tap-highlight-color: transparent;
      user-select: none;
    }

    .container.actionable {
      cursor: pointer;
    }

    .container:focus-visible {
      box-shadow: inset 0 0 0 2px var(--primary-color);
      border-radius: var(--ha-card-border-radius, 12px);
    }

    .icon-cell {
      grid-area: icon;
      display: flex;
      align-items: center;
      justify-content: center;
      justify-self: start;
      width: 36px;
      height: 36px;
      border-radius: var(--ha-border-radius-pill, 9999px);
      background-color: color-mix(
        in srgb,
        var(--scenario-tile-color) 14%,
        transparent
      );
      color: var(--scenario-tile-color);
      transition:
        background-color 180ms ease-in-out,
        color 180ms ease-in-out;
    }

    ha-state-icon {
      display: block;
      flex: 0 0 24px;
      width: 24px;
      height: 24px;
      line-height: 0;
      vertical-align: middle;
      color: inherit;
      opacity: 1;
      transition:
        color 180ms ease-in-out,
        opacity 180ms ease-in-out;
    }

    .name {
      grid-area: name;
      align-self: center;
      min-width: 0;
      margin: 0;
      justify-self: stretch;
      overflow: hidden;
      color: var(--scenario-tile-text-color, var(--primary-text-color));
      font-size: var(--ha-font-size-s, 12px);
      font-weight: var(--ha-font-weight-medium, 500);
      letter-spacing: 0.1px;
      text-align: left;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .scenario-active {
      --scenario-tile-color: var(--state-icon-color, var(--primary-color));
    }

    .scenario-active ha-state-icon {
      opacity: 1;
    }

    .scenario-disabled,
    .scenario-unavailable {
      cursor: default;
    }

    ha-card.scenario-disabled {
      opacity: var(--scenario-tile-disabled-opacity, 0.45);
    }

    ha-card.scenario-unavailable {
      opacity: var(--scenario-tile-unavailable-opacity, 0.4);
    }

    .scenario-disabled .name,
    .scenario-unavailable .name {
      color: var(
        --scenario-tile-text-color,
        var(--disabled-text-color, var(--secondary-text-color))
      );
    }
  `;

  constructor() {
    super();
    this.hass = undefined;
    this._config = undefined;
    this._holdTimer = undefined;
    this._tapTimer = undefined;
    this._held = false;
  }

  setConfig(config) {
    if (!config || !config.entity) {
      throw new Error("scenario-tile: 'entity' est obligatoire");
    }
    this._config = { ...config };
  }

  getCardSize() {
    return 1;
  }

  getGridOptions() {
    return {
      columns: 12,
      rows: 1,
      min_columns: 3,
      min_rows: 1,
    };
  }

  static getStubConfig() {
    return { entity: "script.exemple", name: "Scénario" };
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._clearTimers();
  }

  render() {
    if (!this.hass || !this._config) return nothing;

    const stateObj = this.hass.states?.[this._config.entity];
    const unavailable = isUnavailable(stateObj);
    const disabled = this._isConfiguredDisabled();
    const active = isActive(stateObj, this._config.active_state);
    const actionable = !disabled && !unavailable && this._hasAnyAction();
    const label = resolveLabel(this.hass, this._config, stateObj);
    const rules = resolveHighlightRules(this.hass, this._config);
    const labelParts = splitHighlightedText(label, rules);
    const classes = {
      "scenario-active": active,
      "scenario-disabled": disabled,
      "scenario-unavailable": unavailable,
    };
    const iconStyles = this._config.icon_color
      ? { "--scenario-tile-color": String(this._config.icon_color) }
      : {};
    const backgroundColor = this._config.background_color
      ? String(this._config.background_color)
      : undefined;
    const backgroundOpacity = normalizeOpacity(this._config.background_opacity);
    const cardStyles = {
      ...(this._config.border_color
        ? { "--scenario-tile-border": `1px solid ${String(this._config.border_color)}` }
        : {}),
      ...(this._config.text_color
        ? { "--scenario-tile-text-color": String(this._config.text_color) }
        : {}),
      ...(backgroundColor
        ? {
            "--scenario-tile-background-color":
              backgroundOpacity === "100%"
                ? backgroundColor
                : `color-mix(in srgb, ${backgroundColor} ${backgroundOpacity}, transparent)`,
          }
        : {}),
    };

    return html`
      <ha-card
        class=${classMap(classes)}
        style=${styleMap(cardStyles)}
        aria-disabled=${disabled || unavailable ? "true" : "false"}
      >
        <div
          class=${classMap({ container: true, actionable, ...classes })}
          role=${actionable ? "button" : nothing}
          tabindex=${actionable ? "0" : "-1"}
          @click=${this._handleClick}
          @dblclick=${this._handleDoubleClick}
          @pointerdown=${this._handlePointerDown}
          @pointerup=${this._cancelHold}
          @pointercancel=${this._cancelHold}
          @pointerleave=${this._cancelHold}
          @keydown=${this._handleKeyDown}
        >
          <div
            class="icon-cell"
            style=${styleMap(iconStyles)}
            aria-hidden="true"
          >
            <ha-state-icon
              .hass=${this.hass}
              .stateObj=${stateObj}
              .icon=${this._config.icon}
            ></ha-state-icon>
          </div>
          <div class="name">
            ${labelParts.map((part) =>
              part.color
                ? html`<span style=${styleMap({ color: part.color })}>${part.text}</span>`
                : part.text,
            )}
          </div>
        </div>
      </ha-card>
    `;
  }

  _isConfiguredDisabled() {
    const condition = this._config?.disable ?? this._config?.disabled;
    if (typeof condition === "boolean") return condition;
    if (!condition || typeof condition !== "object") return false;
    const entityId = condition.entity ?? this._config.entity;
    return matchesState(this.hass.states?.[entityId], condition);
  }

  _hasAnyAction() {
    return ["tap_action", "hold_action", "double_tap_action"].some(
      (key) => this._config?.[key]?.action && this._config[key].action !== "none",
    );
  }

  _canAct() {
    const stateObj = this.hass?.states?.[this._config?.entity];
    return !isUnavailable(stateObj) && !this._isConfiguredDisabled();
  }

  _fireAction(action) {
    if (!this._canAct()) return;
    const actionConfig = this._config?.[`${action}_action`];
    if (!actionConfig?.action || actionConfig.action === "none") return;

    this.dispatchEvent(
      new CustomEvent("hass-action", {
        bubbles: true,
        composed: true,
        detail: { config: this._config, action },
      }),
    );
  }

  _handlePointerDown(event) {
    if (event.button !== 0 || !this._canAct() || !this._config?.hold_action) return;
    this._held = false;
    clearTimeout(this._holdTimer);
    this._holdTimer = window.setTimeout(() => {
      this._held = true;
      this._fireAction("hold");
    }, HOLD_DELAY);
  }

  _cancelHold() {
    clearTimeout(this._holdTimer);
    this._holdTimer = undefined;
  }

  _handleClick(event) {
    if (this._held) {
      this._held = false;
      event.preventDefault();
      return;
    }
    if (!this._canAct()) return;

    if (this._config?.double_tap_action) {
      clearTimeout(this._tapTimer);
      this._tapTimer = window.setTimeout(() => this._fireAction("tap"), DOUBLE_TAP_DELAY);
      return;
    }
    this._fireAction("tap");
  }

  _handleDoubleClick(event) {
    if (!this._canAct() || !this._config?.double_tap_action) return;
    event.preventDefault();
    clearTimeout(this._tapTimer);
    this._tapTimer = undefined;
    this._fireAction("double_tap");
  }

  _handleKeyDown(event) {
    if (!["Enter", " "].includes(event.key) || !this._canAct()) return;
    event.preventDefault();
    this._fireAction("tap");
  }

  _clearTimers() {
    clearTimeout(this._holdTimer);
    clearTimeout(this._tapTimer);
    this._holdTimer = undefined;
    this._tapTimer = undefined;
  }
}

if (!customElements.get("scenario-tile")) {
  customElements.define("scenario-tile", ScenarioTile);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((card) => card.type === "scenario-tile")) {
  window.customCards.push({
    type: "scenario-tile",
    name: "Scenario Tile",
    description: "Tuile de scénario alignée sur le style natif Home Assistant",
    preview: true,
    documentationURL: "https://developers.home-assistant.io/docs/frontend/custom-ui/custom-card",
  });
}

console.info("%c SCENARIO-TILE %c v0.1.10 ", "color: white; background: #03a9f4; font-weight: 700;", "color: #03a9f4; background: white;");

