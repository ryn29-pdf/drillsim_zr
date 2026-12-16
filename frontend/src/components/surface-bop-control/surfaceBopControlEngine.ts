import {
  BTN_PALETTES,
  COMMA_PATH,
  DIGIT_MAP,
  DIGIT_STEP,
  DIGIT_W,
  DOT_PATH,
  LCD_ALIASES,
  LCD_SPECS,
  MOMENTARY_BUTTON_IDS,
  SEG_DEFS,
  SURFACE_BOP_CONTROL_VALVES,
  type SurfaceBopControlButtonMode,
  type SurfaceBopControlCallbacks,
  type SurfaceBopControlController,
  type SurfaceBopControlLcdAlias,
  type SurfaceBopControlLcdId,
  type SurfaceBopControlValveKey,
  type SurfaceBopControlValveState,
} from "./surfaceBopControlConfig";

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

/** Mounts interactive button visual feedback and zero-initialized LCD readouts on the Surface BOP Control SVG. */
export function mountSurfaceBopControlConsole(
  svgRoot: SVGSVGElement,
  callbacks?: SurfaceBopControlCallbacks
): SurfaceBopControlController {
  const ac = new AbortController();
  const listenerOpts = { signal: ac.signal };

  const byId = (id: string): SVGElement | null =>
    svgRoot.querySelector<SVGElement>(`[id="${id}"]`);

  function renderRedLcd(key: SurfaceBopControlLcdAlias | SurfaceBopControlLcdId, value: string | number): void {
    const resolvedId: SurfaceBopControlLcdId =
      key in LCD_ALIASES
        ? LCD_ALIASES[key as SurfaceBopControlLcdAlias]
        : (key as SurfaceBopControlLcdId);
    const spec = LCD_SPECS[resolvedId];
    const group = byId(resolvedId);
    if (!spec || !group) return;

    while (group.firstChild) group.removeChild(group.firstChild);

    const str = String(value);
    const placements: Array<
      | { type: "punct"; d: string; x: number; y: number }
      | { type: "digit"; ch: string; x: number; y: number }
    > = [];
    let cursorX = spec.rightX;

    for (let i = str.length - 1; i >= 0; i--) {
      const ch = str[i];
      if (ch === ",") {
        placements.push({ type: "punct", d: COMMA_PATH, x: cursorX - 5.33, y: spec.y0 + 16.89 });
        cursorX -= 3.77;
        continue;
      }
      if (ch === ".") {
        placements.push({ type: "punct", d: DOT_PATH, x: cursorX - 5.11, y: spec.y0 + 17.33 });
        cursorX -= 3.55;
        continue;
      }
      const x0 = cursorX - DIGIT_W;
      placements.push({ type: "digit", ch, x: x0, y: spec.y0 });
      cursorX -= DIGIT_STEP;
    }

    placements.reverse();
    for (const p of placements) {
      if (p.type === "punct") {
        createSvgElement(
          "path",
          {
            transform: `matrix(1 0 0 1 ${p.x.toFixed(2)} ${p.y.toFixed(2)})`,
            d: p.d,
            fill: "#DC4218",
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
            fill: "#DC4218",
          },
          group
        );
      }
    }
  }

  function setButtonVisual(baseId: string, mode: SurfaceBopControlButtonMode, pressed: boolean): void {
    const bgGroup = byId(`${baseId}_bg`);
    const labelGroup = byId(`${baseId}_label`);
    if (!bgGroup) return;

    const palette = pressed ? BTN_PALETTES[mode].pressed : BTN_PALETTES[mode].raised;
    const basePath = bgGroup.querySelector("path");
    const rects = bgGroup.querySelectorAll("rect");
    if (basePath) basePath.setAttribute("fill", palette.base);
    if (rects.length >= 2) {
      rects[0].setAttribute("fill", palette.tl);
      rects[1].setAttribute("fill", palette.br);
    }

    if (labelGroup) {
      if (pressed) {
        labelGroup.setAttribute("transform", "translate(0.6, 0.6)");
      } else {
        labelGroup.removeAttribute("transform");
      }
    }
  }

  const valveStates: Record<SurfaceBopControlValveKey, SurfaceBopControlValveState> = {
    annular: "open",
    upper_rams: "open",
    blind_rams: "open",
    kill_line: "close",
    choke_line: "close",
    lower_rams: "open",
  };
  for (const v of SURFACE_BOP_CONTROL_VALVES) {
    valveStates[v.key] = v.initial;
  }

  let accumulatorPumpOn = false;
  let pressedBtn: string | null = null;

  function updateAccumulatorLabel(): void {
    const labelGroup = byId("btn_accumulator_pump_label");
    if (!labelGroup) return;
    const textEl = labelGroup.querySelector("text");
    const tspanEl = labelGroup.querySelector("tspan");
    if (textEl) textEl.setAttribute("text-anchor", "middle");
    if (tspanEl) {
      tspanEl.setAttribute("x", "29.5");
      tspanEl.textContent = accumulatorPumpOn ? "ON" : "OFF";
    }
  }

  function updateAllButtonVisuals(): void {
    setButtonVisual(
      "btn_accumulator_pump",
      accumulatorPumpOn ? "green" : "neutral",
      pressedBtn === "btn_accumulator_pump"
    );
    updateAccumulatorLabel();

    for (const v of SURFACE_BOP_CONTROL_VALVES) {
      const isOpen = valveStates[v.key] === "open";
      setButtonVisual(v.openId, isOpen ? "green" : "neutral", pressedBtn === v.openId);
      setButtonVisual(v.closeId, isOpen ? "neutral" : "red", pressedBtn === v.closeId);
    }

    for (const id of MOMENTARY_BUTTON_IDS) {
      setButtonVisual(id, "neutral", pressedBtn === id);
    }
  }

  function bindMomentaryButton(baseId: string, onPress?: () => void): void {
    const group = byId(baseId);
    if (!group) return;
    group.classList.add("interactive-btn");

    const release = (e?: PointerEvent) => {
      if (pressedBtn === baseId) {
        pressedBtn = null;
        updateAllButtonVisuals();
      }
      if (
        e &&
        e.pointerId !== undefined &&
        group.hasPointerCapture &&
        group.hasPointerCapture(e.pointerId)
      ) {
        try {
          group.releasePointerCapture(e.pointerId);
        } catch {
          // Pointer capture may already have been released.
        }
      }
    };

    group.addEventListener(
      "pointerdown",
      (e: PointerEvent) => {
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault();
        if (group.setPointerCapture && e.pointerId !== undefined) {
          try {
            group.setPointerCapture(e.pointerId);
          } catch {
            // Synthetic pointer events without an active pointer ID do not support capture.
          }
        }
        pressedBtn = baseId;
        onPress?.();
        callbacks?.onButtonPress?.(baseId);
        updateAllButtonVisuals();
      },
      listenerOpts
    );

    group.addEventListener("pointerup", release, listenerOpts);
    group.addEventListener("pointercancel", release, listenerOpts);
    group.addEventListener("lostpointercapture", () => release(), listenerOpts);
  }

  // Zero-initialize all 5 LCD displays (pure visual buttons do not modify LCD values)
  renderRedLcd("annularPressure", "0");
  renderRedLcd("manifoldPressure", "0");
  renderRedLcd("flowMeter", "0.00");
  renderRedLcd("accumulatorPressure", "0");
  renderRedLcd("airPressure", "0");
  updateAllButtonVisuals();

  bindMomentaryButton("btn_accumulator_pump", () => {
    accumulatorPumpOn = !accumulatorPumpOn;
    callbacks?.onAccumulatorPumpChange?.(accumulatorPumpOn);
  });

  for (const v of SURFACE_BOP_CONTROL_VALVES) {
    bindMomentaryButton(v.openId, () => {
      valveStates[v.key] = "open";
      callbacks?.onValveChange?.(v.key, "open");
    });
    bindMomentaryButton(v.closeId, () => {
      valveStates[v.key] = "close";
      callbacks?.onValveChange?.(v.key, "close");
    });
  }

  for (const id of MOMENTARY_BUTTON_IDS) {
    bindMomentaryButton(id);
  }

  return {
    setLCD: renderRedLcd,
    setValve(key: SurfaceBopControlValveKey, state: SurfaceBopControlValveState) {
      valveStates[key] = state;
      updateAllButtonVisuals();
    },
    setAccumulatorPump(on: boolean) {
      accumulatorPumpOn = on;
      updateAllButtonVisuals();
    },
    destroy() {
      ac.abort();
    },
  };
}
