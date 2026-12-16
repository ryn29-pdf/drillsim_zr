import {
  COLOR_CLOSED,
  COLOR_OPEN,
  COMMA_PATH,
  DEGASSER_FLANGE,
  DIGIT_MAP,
  DIGIT_STEP,
  DIGIT_W,
  DOT_PATH,
  LCD_ALIASES,
  LCD_SPECS,
  LCD_YELLOW,
  PIPE_BOLTED_FLANGES,
  SEG_DEFS,
  VALVE_SPECS,
  type StandpipeAndChokeManifoldsCallbacks,
  type StandpipeAndChokeManifoldsController,
  type StandpipeAndChokeManifoldsTapAlias,
  type StandpipeAndChokeManifoldsTapId,
  type StandpipeAndChokeManifoldsValveId,
  type StandpipeAndChokeManifoldsValveOrientation,
  type StandpipeAndChokeManifoldsValveState,
} from "./standpipeAndChokeManifoldsConfig";

const SVG_NS = "http://www.w3.org/2000/svg";

function createSvgElement<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs?: Record<string, string | number> | null,
  parent?: Element
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
  }
  if (parent) parent.appendChild(el);
  return el;
}

function addInsideRect(
  parent: Element,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  stroke: string,
  sw: number
): void {
  createSvgElement("rect", { x, y, width: w, height: h, fill }, parent);
  if (stroke && sw > 0) {
    createSvgElement(
      "rect",
      {
        x: (x + sw / 2).toFixed(2),
        y: (y + sw / 2).toFixed(2),
        width: (w - sw).toFixed(2),
        height: (h - sw).toFixed(2),
        fill: "none",
        stroke,
        "stroke-width": sw,
      },
      parent
    );
  }
}

function buildBoltedFlange(
  parent: Element,
  x: number,
  y: number,
  orient: StandpipeAndChokeManifoldsValveOrientation,
  size = 24
): SVGGElement {
  const fg = createSvgElement("g", null, parent);
  if (orient === "v") {
    addInsideRect(fg, x, y + 2, 24, 3.2, "url(#pipeV)", "#1A1A1A", 0.9);
    addInsideRect(fg, x, y + 5.2, 24, 3.2, "url(#pipeV)", "#1A1A1A", 0.9);
    for (const bx of [2, 7.5, 13.5, 19]) {
      addInsideRect(fg, x + bx, y, 3, 2.2, "#D9DFE4", "#1A1A1A", 0.7);
      addInsideRect(fg, x + bx, y + 8.2, 3, 2.2, "#D9DFE4", "#1A1A1A", 0.7);
    }
  } else {
    addInsideRect(fg, x + 2, y, 3.2, size, "url(#pipeH)", "#1A1A1A", 0.9);
    addInsideRect(fg, x + 5.2, y, 3.2, size, "url(#pipeH)", "#1A1A1A", 0.9);
    const ys = size === 26 ? [2, 8.3, 14.7, 21] : [2, 7.5, 13.5, 19];
    for (const by of ys) {
      addInsideRect(fg, x, y + by, 2.2, 3, "#D9DFE4", "#1A1A1A", 0.7);
      addInsideRect(fg, x + 8.2, y + by, 2.2, 3, "#D9DFE4", "#1A1A1A", 0.7);
    }
  }
  return fg;
}

/** Mounts bolted flanges, zero-initialized 7-segment LCDs, and interactive valves on the Standpipe and Choke Manifolds SVG. */
export function mountStandpipeAndChokeManifoldsConsole(
  svgRoot: SVGSVGElement,
  callbacks?: StandpipeAndChokeManifoldsCallbacks
): StandpipeAndChokeManifoldsController {
  const ac = new AbortController();
  const listenerOpts = { signal: ac.signal };

  const byId = (id: string): SVGElement | null =>
    svgRoot.querySelector<SVGElement>(`[id="${id}"]`);

  function clearChildren(el: Element | null): void {
    if (!el) return;
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  const tapsState: Record<StandpipeAndChokeManifoldsTapId, number | string> = {
    value_tap1: 0,
    value_tap2: 0,
    value_tap3: 0,
    value_tap4: 0,
  };

  const valveStates = {} as Record<StandpipeAndChokeManifoldsValveId, StandpipeAndChokeManifoldsValveState>;
  const rotations = {} as Record<StandpipeAndChokeManifoldsValveId, number>;
  for (const vs of VALVE_SPECS) {
    valveStates[vs.id] = vs.initial;
    rotations[vs.id] = 0;
  }

  function renderStandaloneFlanges(): void {
    const degV2 = byId("degasser_flange_v2");
    clearChildren(degV2);
    if (degV2) {
      buildBoltedFlange(
        degV2,
        DEGASSER_FLANGE.x,
        DEGASSER_FLANGE.y,
        DEGASSER_FLANGE.orient,
        DEGASSER_FLANGE.size
      );
    }

    const pbf = byId("pipe_bolted_flanges");
    clearChildren(pbf);
    if (pbf) {
      for (const flange of PIPE_BOLTED_FLANGES) {
        buildBoltedFlange(pbf, flange.x, flange.y, flange.orient, flange.size);
      }
    }
  }

  function renderYellowLcd(id: StandpipeAndChokeManifoldsTapId, text: string): void {
    const group = byId(id);
    const spec = LCD_SPECS[id];
    if (!group || !spec) return;
    clearChildren(group);

    const str = String(text);
    const placements: Array<
      | { type: "," | "."; x: number; y: number }
      | { type: "digit"; ch: string; x: number; y: number }
    > = [];
    let cursorX = spec.rightX;

    for (let i = str.length - 1; i >= 0; i--) {
      const ch = str[i];
      if (ch === ",") {
        placements.push({ type: ",", x: cursorX - 5.33, y: spec.y0 + 16.89 });
        cursorX -= 3.77;
        continue;
      }
      if (ch === ".") {
        placements.push({ type: ".", x: cursorX - 5.11, y: spec.y0 + 17.33 });
        cursorX -= 3.55;
        continue;
      }
      const x0 = cursorX - DIGIT_W;
      placements.push({ type: "digit", ch, x: x0, y: spec.y0 });
      cursorX -= DIGIT_STEP;
    }

    placements.reverse();
    for (const p of placements) {
      if (p.type !== "digit") {
        createSvgElement(
          "path",
          {
            transform: `matrix(1 0 0 1 ${p.x.toFixed(2)} ${p.y.toFixed(2)})`,
            d: p.type === "," ? COMMA_PATH : DOT_PATH,
            fill: LCD_YELLOW,
          },
          group
        );
        continue;
      }
      const segs = DIGIT_MAP[p.ch] || [];
      for (const s of segs) {
        const def = SEG_DEFS[s];
        createSvgElement(
          "path",
          {
            transform: `matrix(1 0 0 1 ${(p.x + def.dx).toFixed(2)} ${(p.y + def.dy).toFixed(2)})`,
            d: def.d,
            fill: LCD_YELLOW,
          },
          group
        );
      }
    }
  }

  function updateAllLcdReadouts(): void {
    for (const id of Object.keys(tapsState) as StandpipeAndChokeManifoldsTapId[]) {
      renderYellowLcd(id, String(tapsState[id]));
    }
  }

  function applyValveVisual(id: StandpipeAndChokeManifoldsValveId): void {
    const group = byId(id);
    if (!group) return;
    const isOpen = valveStates[id] === "open";
    const color = isOpen ? COLOR_OPEN : COLOR_CLOSED;

    group.setAttribute("data-state", valveStates[id]);
    group.setAttribute("aria-pressed", isOpen ? "true" : "false");

    const spokes = group.querySelector(".wheel-spokes");
    if (spokes) spokes.setAttribute("stroke", color);

    const ring = group.querySelector(".wheel-ring");
    if (ring) ring.setAttribute("stroke", color);

    const hub = group.querySelector(".wheel-hub");
    if (hub) hub.setAttribute("fill", color);

    const rotor = group.querySelector<SVGGElement>(".valve-wheel-rotor");
    if (rotor) {
      const deg = rotations[id] || 0;
      rotor.style.transform = `rotate(${deg}deg)`;
    }
  }

  function setValve(
    id: StandpipeAndChokeManifoldsValveId,
    nextState: StandpipeAndChokeManifoldsValveState
  ): void {
    if (!(id in valveStates)) return;
    const normalized: StandpipeAndChokeManifoldsValveState = nextState === "open" ? "open" : "closed";
    const changed = valveStates[id] !== normalized;
    valveStates[id] = normalized;
    if (changed) {
      rotations[id] = rotations[id] === 0 ? 60 : 0;
      callbacks?.onValveChange?.(id, normalized);
    }
    applyValveVisual(id);
  }

  function toggleValve(id: StandpipeAndChokeManifoldsValveId): void {
    if (!(id in valveStates)) return;
    const next: StandpipeAndChokeManifoldsValveState = valveStates[id] === "open" ? "closed" : "open";
    valveStates[id] = next;
    rotations[id] = rotations[id] === 0 ? 60 : 0;
    applyValveVisual(id);
    callbacks?.onValveChange?.(id, next);
  }

  function getValveState(
    id: StandpipeAndChokeManifoldsValveId
  ): StandpipeAndChokeManifoldsValveState | null {
    return valveStates[id] ?? null;
  }

  function setLCD(
    tapId: StandpipeAndChokeManifoldsTapAlias | StandpipeAndChokeManifoldsTapId,
    value: string | number
  ): void {
    const resolved: StandpipeAndChokeManifoldsTapId =
      tapId in LCD_ALIASES
        ? LCD_ALIASES[tapId as StandpipeAndChokeManifoldsTapAlias]
        : (tapId as StandpipeAndChokeManifoldsTapId);
    if (!(resolved in tapsState)) return;
    tapsState[resolved] = value;
    const formatted = typeof value === "number" ? String(Math.round(value)) : String(value);
    renderYellowLcd(resolved, formatted);
  }

  function getState() {
    return {
      taps: { ...tapsState },
      valves: { ...valveStates },
    };
  }

  function buildAndBindValves(): void {
    const container = byId("module_valves");
    clearChildren(container);
    if (!container) return;

    for (const vs of VALVE_SPECS) {
      const cx = vs.o === "v" ? vs.x + 12 : vs.x + 21;
      const cy = vs.o === "v" ? vs.y + 21 : vs.y + 12;
      const color = vs.initial === "open" ? COLOR_OPEN : COLOR_CLOSED;

      const vg = createSvgElement(
        "g",
        {
          id: vs.id,
          class: "interactive-valve",
          role: "button",
          "aria-label": vs.id,
        },
        container
      );

      if (vs.o === "v") {
        buildBoltedFlange(vg, vs.x, vs.y - 1.4, "v", 24);
        buildBoltedFlange(vg, vs.x, vs.y + 33.0, "v", 24);
      } else {
        buildBoltedFlange(vg, vs.x - 1.4, vs.y, "h", 24);
        buildBoltedFlange(vg, vs.x + 33.0, vs.y, "h", 24);
      }

      const rotor = createSvgElement(
        "g",
        {
          class: "valve-wheel-rotor",
          style: `transform-origin: ${cx}px ${cy}px;`,
        },
        vg
      );

      const spokeD = `M${cx} ${cy}L${cx} ${cy - 8}M${cx} ${cy}L${(cx + 6.93).toFixed(2)} ${cy + 4}M${cx} ${cy}L${(cx - 6.93).toFixed(2)} ${cy + 4}`;
      createSvgElement(
        "path",
        { d: spokeD, fill: "none", stroke: "#1A1A1A", "stroke-width": "3.8" },
        rotor
      );
      createSvgElement(
        "path",
        {
          class: "wheel-spokes",
          d: spokeD,
          fill: "none",
          stroke: color,
          "stroke-width": "2.2",
        },
        rotor
      );
      createSvgElement(
        "circle",
        {
          class: "wheel-ring",
          cx,
          cy,
          r: "8.6",
          fill: "none",
          stroke: color,
          "stroke-width": "2.8",
        },
        rotor
      );
      createSvgElement(
        "circle",
        { cx, cy, r: "10.5", fill: "none", stroke: "#1A1A1A", "stroke-width": "1" },
        rotor
      );
      createSvgElement(
        "circle",
        { cx, cy, r: "6.75", fill: "none", stroke: "#1A1A1A", "stroke-width": "0.9" },
        rotor
      );
      createSvgElement(
        "circle",
        { class: "wheel-hub", cx, cy, r: "3.9", fill: color },
        rotor
      );
      createSvgElement(
        "circle",
        { cx, cy, r: "3.35", fill: "none", stroke: "#111111", "stroke-width": "1.1" },
        rotor
      );

      createSvgElement("circle", { cx, cy, r: "14", fill: "transparent" }, vg);

      applyValveVisual(vs.id);

      vg.addEventListener(
        "pointerdown",
        (e: PointerEvent) => {
          if (e.button !== undefined && e.button !== 0) return;
          e.preventDefault();
          toggleValve(vs.id);
        },
        listenerOpts
      );
    }
  }

  renderStandaloneFlanges();
  updateAllLcdReadouts();
  buildAndBindValves();

  return {
    setValve,
    toggleValve,
    getValveState,
    setLCD,
    getState,
    destroy() {
      ac.abort();
    },
  };
}
