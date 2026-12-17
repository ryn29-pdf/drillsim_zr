import {
  ACTIVE_BEVEL_BUTTONS,
  COLOR_CLOSED,
  COLOR_OPEN,
  FLANGE_SPECS,
  RESERVE_BEVEL_BUTTONS,
  TRANSFER_PUMP_PARTS,
  VALVE_SPECS,
  type MudPumpBevelButtonSpec,
  type MudPumpFlangeSpec,
  type MudPumpFocusTarget,
  type MudPumpScreenId,
  type MudPumpTankLineUpCallbacks,
  type MudPumpTankLineUpController,
  type MudPumpValveId,
  type MudPumpValveSpec,
  type MudPumpValveState,
} from "./mudPumpTankLineUpConfig";

const SVG_NS = "http://www.w3.org/2000/svg";

function createSvgElement<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
  parent?: Element
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  if (parent) parent.appendChild(el);
  return el;
}

function byId(root: Element | null, id: string): SVGElement | null {
  return root ? root.querySelector<SVGElement>(`[id="${id}"]`) : null;
}

function buildFlangeGroup(f: MudPumpFlangeSpec): SVGGElement {
  const g = createSvgElement("g", { id: f.id });
  const grad = f.o === "h" ? "url(#m_pipeV)" : "url(#m_pipeH)";
  const pw = f.o === "h" ? 24 : 3.2;
  const ph = f.o === "h" ? 3.2 : 24;
  const p2x = f.o === "h" ? f.x : f.x + 3.2;
  const p2y = f.o === "h" ? f.y + 3.2 : f.y;

  const plates: ReadonlyArray<readonly [number, number]> = [
    [f.x, f.y],
    [p2x, p2y],
  ];
  for (const [px, py] of plates) {
    createSvgElement(
      "rect",
      { x: px, y: py, width: pw, height: ph, fill: grad, stroke: "#1A1A1A", "stroke-width": "0.9" },
      g
    );
  }

  if (f.o === "h") {
    for (const dx of [2, 7.5, 13.5, 19]) {
      for (const by of [f.y - 2, f.y + 6.2]) {
        createSvgElement(
          "rect",
          {
            x: f.x + dx,
            y: by,
            width: 3,
            height: 2.2,
            fill: "#D9DFE4",
            stroke: "#1A1A1A",
            "stroke-width": "0.7",
          },
          g
        );
      }
    }
  } else {
    for (const dy of [2, 7.5, 13.5, 19]) {
      for (const bx of [f.x - 2, f.x + 6.2]) {
        createSvgElement(
          "rect",
          {
            x: bx,
            y: f.y + dy,
            width: 2.2,
            height: 3,
            fill: "#D9DFE4",
            stroke: "#1A1A1A",
            "stroke-width": "0.7",
          },
          g
        );
      }
    }
  }

  return g;
}

/** Mounts bolted flanges, screen switching, interactive valves, transfer pump, and tank controls across the 3 Mud Pump SVGs. */
export function mountMudPumpTankLineUpConsole(
  panes: Record<MudPumpScreenId, HTMLDivElement>,
  callbacks?: MudPumpTankLineUpCallbacks
): MudPumpTankLineUpController {
  const ac = new AbortController();
  const listenerOpts = { signal: ac.signal };

  const mainSvg = panes.main.querySelector("svg");
  const activeSvg = panes.active.querySelector("svg");
  const reserveSvg = panes.reserve.querySelector("svg");

  let currentScreen: MudPumpScreenId = "main";
  let transferPumpOn = false;
  let autoDensityOn = false;
  let activeFocus: MudPumpFocusTarget = "weight";

  const valveStates = {} as Record<MudPumpValveId, MudPumpValveState>;
  const valveMap = new Map<MudPumpValveId, MudPumpValveSpec>();
  for (const v of VALVE_SPECS) {
    valveStates[v.id] = v.initial;
    valveMap.set(v.id, v);
  }

  function showScreen(name: MudPumpScreenId): void {
    currentScreen = name;
    (Object.keys(panes) as MudPumpScreenId[]).forEach((key) => {
      if (key === name) {
        panes[key].removeAttribute("hidden");
      } else {
        panes[key].setAttribute("hidden", "");
      }
    });
    callbacks?.onScreenChange?.(name);
  }

  function hydrateFlanges(): void {
    const flangesContainer = byId(mainSvg, "module_flanges");
    if (!flangesContainer) return;

    for (const f of FLANGE_SPECS) {
      const g = buildFlangeGroup(f);
      if (f.p === "module_flanges") {
        flangesContainer.appendChild(g);
      } else {
        const parentEl = byId(mainSvg, f.p);
        if (parentEl) parentEl.insertBefore(g, parentEl.firstChild);
      }
    }
  }

  function renderValve(spec: MudPumpValveSpec): void {
    const root = byId(mainSvg, spec.id);
    if (!root) return;
    const isOpen = valveStates[spec.id] === "open";
    const color = isOpen ? COLOR_OPEN : COLOR_CLOSED;

    root.classList.toggle("is-open", isOpen);
    root.setAttribute("data-state", valveStates[spec.id]);
    root.setAttribute("aria-pressed", isOpen ? "true" : "false");

    const spokesEl = root.querySelector(`#${spec.spokes} path`);
    const ringEl = root.querySelector(`#${spec.ring} path`);
    const hubPaths = root.querySelectorAll(`#${spec.hub} path`);
    if (spokesEl) spokesEl.setAttribute("stroke", color);
    if (ringEl) ringEl.setAttribute("stroke", color);
    if (hubPaths.length > 0) hubPaths[0].setAttribute("fill", color);
  }

  function setValve(id: MudPumpValveId, nextState: MudPumpValveState): void {
    const spec = valveMap.get(id);
    if (!spec) return;
    const normalized: MudPumpValveState = nextState === "open" ? "open" : "closed";
    const changed = valveStates[id] !== normalized;
    valveStates[id] = normalized;
    renderValve(spec);
    if (changed) callbacks?.onValveChange?.(id, normalized);
  }

  function toggleValve(id: MudPumpValveId): void {
    if (!(id in valveStates)) return;
    setValve(id, valveStates[id] === "open" ? "closed" : "open");
  }

  function renderTransferPump(): void {
    const color = transferPumpOn ? COLOR_OPEN : COLOR_CLOSED;
    const pumpRoot = byId(mainSvg, "btn_transfer_pump");
    if (pumpRoot) {
      pumpRoot.setAttribute("data-state", transferPumpOn ? "on" : "off");
      pumpRoot.setAttribute("aria-pressed", transferPumpOn ? "true" : "false");
    }
    for (const partId of TRANSFER_PUMP_PARTS) {
      const part = byId(mainSvg, partId);
      if (!part) continue;
      const coloredPath = part.querySelector("path[fill]:not([fill='none'])");
      if (coloredPath) coloredPath.setAttribute("fill", color);
    }
  }

  function setTransferPump(on: boolean): void {
    const normalized = Boolean(on);
    const changed = transferPumpOn !== normalized;
    transferPumpOn = normalized;
    renderTransferPump();
    if (changed) callbacks?.onTransferPumpChange?.(normalized);
  }

  function renderAutoDensity(): void {
    const statusText = activeSvg?.querySelector("#status_auto_density text");
    const statusSpan = activeSvg?.querySelector("#status_auto_density tspan");
    if (!statusText || !statusSpan) return;
    statusText.setAttribute("fill", autoDensityOn ? "#008000" : "#0000FF");
    statusSpan.setAttribute("x", "100");
    statusSpan.setAttribute("text-anchor", "middle");
    statusSpan.textContent = autoDensityOn ? "ON" : "OFF";
  }

  function setAutoDensity(on: boolean): void {
    const normalized = Boolean(on);
    const changed = autoDensityOn !== normalized;
    autoDensityOn = normalized;
    renderAutoDensity();
    if (changed) callbacks?.onAutoDensityChange?.(normalized);
  }

  function bindBevelButton(scope: Element | null, spec: MudPumpBevelButtonSpec): void {
    const btn = byId(scope, spec.id);
    if (!btn) return;
    const setPressed = (pressed: boolean) => {
      const topLeft = pressed ? "#666666" : "#FFFFFF";
      const botRight = pressed ? "#FFFFFF" : "#666666";
      for (const id of spec.tl) {
        const p = btn.querySelector(`#${id} path`);
        if (p) p.setAttribute("fill", topLeft);
      }
      for (const id of spec.br) {
        const p = btn.querySelector(`#${id} path`);
        if (p) p.setAttribute("fill", botRight);
      }
    };
    btn.addEventListener("pointerdown", () => setPressed(true), listenerOpts);
    btn.addEventListener("pointerup", () => setPressed(false), listenerOpts);
    btn.addEventListener("pointerleave", () => setPressed(false), listenerOpts);
    btn.addEventListener("pointercancel", () => setPressed(false), listenerOpts);
  }

  hydrateFlanges();
  showScreen("main");

  const tankActive = byId(mainSvg, "tank_active");
  const tankReserve = byId(mainSvg, "tank_reserve");
  const btnPrevActive = byId(activeSvg, "btn_previous");
  const btnPrevReserve = byId(reserveSvg, "btn_res_previous");

  tankActive?.addEventListener("click", () => showScreen("active"), listenerOpts);
  tankReserve?.addEventListener("click", () => showScreen("reserve"), listenerOpts);
  btnPrevActive?.addEventListener("click", () => showScreen("main"), listenerOpts);
  btnPrevReserve?.addEventListener("click", () => showScreen("main"), listenerOpts);

  for (const spec of VALVE_SPECS) {
    renderValve(spec);
    const root = byId(mainSvg, spec.id);
    root?.addEventListener("click", () => toggleValve(spec.id), listenerOpts);
  }

  renderTransferPump();
  const transferPumpEl = byId(mainSvg, "btn_transfer_pump");
  transferPumpEl?.addEventListener("click", () => setTransferPump(!transferPumpOn), listenerOpts);

  for (const spec of ACTIVE_BEVEL_BUTTONS) bindBevelButton(activeSvg, spec);
  for (const spec of RESERVE_BEVEL_BUTTONS) bindBevelButton(reserveSvg, spec);

  const btnAutoDensity = byId(activeSvg, "btn_auto_density_control");
  btnAutoDensity?.addEventListener("click", () => setAutoDensity(!autoDensityOn), listenerOpts);

  const btnMudVol = byId(activeSvg, "btn_mud_volume");
  const btnMudWt = byId(activeSvg, "btn_mud_weight");
  const focusRing = byId(activeSvg, "focus_dashed");
  const focusBorder = byId(activeSvg, "border_focus_outer");

  if (btnMudVol && btnMudWt && focusRing && focusBorder) {
    const setFocusTarget = (target: MudPumpFocusTarget) => {
      activeFocus = target;
      const isWeight = target === "weight";
      focusRing.style.display = isWeight ? "" : "none";
      const path = focusBorder.querySelector("path");
      if (path) path.setAttribute("stroke", isWeight ? "#000000" : "#2A2A2A");
    };
    btnMudVol.addEventListener("click", () => setFocusTarget("volume"), listenerOpts);
    btnMudWt.addEventListener("click", () => setFocusTarget("weight"), listenerOpts);
  }

  return {
    showScreen,
    setValve,
    toggleValve,
    setTransferPump,
    setAutoDensity,
    getState() {
      return {
        screen: currentScreen,
        valves: { ...valveStates },
        transferPumpOn,
        autoDensityOn,
        activeFocus,
      };
    },
    destroy() {
      ac.abort();
    },
  };
}
