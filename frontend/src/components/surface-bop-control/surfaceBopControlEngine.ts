import {
  ACCUMULATOR_PSI_PER_GAL,
  ACCUMULATOR_RECHARGE_PSI_PER_SEC,
  BTN_PALETTES,
  COMMA_PATH,
  DIGIT_MAP,
  DIGIT_STEP,
  DIGIT_W,
  DOT_PATH,
  LCD_ALIASES,
  LCD_SPECS,
  LIMIT_SWITCH_DEADBAND,
  MIN_ACCUMULATOR_PSI,
  MOMENTARY_BUTTON_IDS,
  NOMINAL_ACCUMULATOR_PSI,
  NOMINAL_AIR_PSI,
  NOMINAL_ANNULAR_PSI,
  NOMINAL_MANIFOLD_PSI,
  PUSH_TO_OPERATE_DURATION_MS,
  SEG_DEFS,
  SURFACE_BOP_CONTROL_VALVES,
  type SurfaceBopControlButtonMode,
  type SurfaceBopControlCallbacks,
  type SurfaceBopControlController,
  type SurfaceBopControlLcdAlias,
  type SurfaceBopControlLcdId,
  type SurfaceBopControlValveDisplayState,
  type SurfaceBopControlValveKey,
  type SurfaceBopControlValveSpec,
  type SurfaceBopControlValveState,
} from "./surfaceBopControlConfig";

const SVG_NS = "http://www.w3.org/2000/svg";

interface ValveRuntimeState {
  pos: number; // 0 = open, 1 = close
  latchedState: SurfaceBopControlValveDisplayState;
}

interface ActiveActuation {
  spec: SurfaceBopControlValveSpec;
  target: SurfaceBopControlValveState;
  targetPos: number;
  buttonId: string;
}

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

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Mounts hydraulic hold-to-operate controls, Push to Operate 5-second interlock,
 * inverted HCR lamp colors, Accumulator Pump toggle, and live LCD readouts.
 */
export function mountSurfaceBopControlConsole(
  svgRoot: SVGSVGElement,
  callbacks?: SurfaceBopControlCallbacks
): SurfaceBopControlController {
  const ac = new AbortController();
  const listenerOpts = { signal: ac.signal };

  const byId = (id: string): SVGElement | null =>
    svgRoot.querySelector<SVGElement>(`[id="${id}"]`);

  const lastLcdValues = new Map<SurfaceBopControlLcdId, string>();

  function renderRedLcd(
    key: SurfaceBopControlLcdAlias | SurfaceBopControlLcdId,
    value: string | number
  ): void {
    const resolvedId: SurfaceBopControlLcdId =
      key in LCD_ALIASES
        ? LCD_ALIASES[key as SurfaceBopControlLcdAlias]
        : (key as SurfaceBopControlLcdId);
    const spec = LCD_SPECS[resolvedId];
    const group = byId(resolvedId);
    if (!spec || !group) return;

    const str = String(value);
    if (lastLcdValues.get(resolvedId) === str) return;
    lastLcdValues.set(resolvedId, str);
    group.dataset.value = str;

    while (group.firstChild) group.removeChild(group.firstChild);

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

  function setButtonVisual(
    baseId: string,
    mode: SurfaceBopControlButtonMode,
    pressed: boolean
  ): void {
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

  // Hydraulic state
  let annularNominalPsi = NOMINAL_ANNULAR_PSI;
  let manifoldNominalPsi = NOMINAL_MANIFOLD_PSI;
  let annularPsi = NOMINAL_ANNULAR_PSI;
  let manifoldPsi = NOMINAL_MANIFOLD_PSI;
  let accumulatorPsi = NOMINAL_ACCUMULATOR_PSI;
  const airPsi = NOMINAL_AIR_PSI;
  let flowMeterGal = 0;

  function syncLcds(): void {
    renderRedLcd("annularPressure", Math.round(annularPsi));
    renderRedLcd("manifoldPressure", Math.round(manifoldPsi));
    renderRedLcd("flowMeter", flowMeterGal.toFixed(2));
    renderRedLcd("accumulatorPressure", Math.round(accumulatorPsi));
    renderRedLcd("airPressure", Math.round(airPsi));
  }

  // Valve runtime states
  const valveStates = {} as Record<SurfaceBopControlValveKey, ValveRuntimeState>;
  for (const v of SURFACE_BOP_CONTROL_VALVES) {
    valveStates[v.key] = {
      pos: v.initial === "close" ? 1 : 0,
      latchedState: v.initial,
    };
  }

  // Interlock, pump, and actuation states
  let accumulatorPumpOn = false;
  let operateArmed = false;
  let armedUntil = 0;
  let armTimer: number | null = null;
  let pressedBtn: string | null = null;
  let activeActuation: ActiveActuation | null = null;
  let rafId = 0;
  let lastTs = 0;

  function clearArmTimer(): void {
    if (armTimer !== null) {
      window.clearTimeout(armTimer);
      armTimer = null;
    }
  }

  function disarmOperate(): void {
    clearArmTimer();
    if (operateArmed) {
      operateArmed = false;
      updateAllButtonVisuals();
    }
  }

  function armOperate(): void {
    clearArmTimer();
    operateArmed = true;
    armedUntil = performance.now() + PUSH_TO_OPERATE_DURATION_MS;
    armTimer = window.setTimeout(() => {
      armTimer = null;
      if (activeActuation === null) {
        operateArmed = false;
        updateAllButtonVisuals();
      }
    }, PUSH_TO_OPERATE_DURATION_MS);
    updateAllButtonVisuals();
  }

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
    const pumpEl = byId("btn_accumulator_pump");
    if (pumpEl) {
      pumpEl.dataset.state = accumulatorPumpOn ? "on" : "off";
    }
    setButtonVisual(
      "btn_accumulator_pump",
      accumulatorPumpOn ? "green" : "neutral",
      pressedBtn === "btn_accumulator_pump"
    );
    updateAccumulatorLabel();

    const ptoEl = byId("btn_push_to_operate");
    if (ptoEl) {
      ptoEl.dataset.armed = operateArmed ? "true" : "false";
    }
    setButtonVisual(
      "btn_push_to_operate",
      operateArmed ? "green" : "neutral",
      pressedBtn === "btn_push_to_operate"
    );

    for (const v of SURFACE_BOP_CONTROL_VALVES) {
      const st = valveStates[v.key];
      const openMode: SurfaceBopControlButtonMode =
        st.latchedState === "open" ? v.openColor : "neutral";
      const closeMode: SurfaceBopControlButtonMode =
        st.latchedState === "close" ? v.closeColor : "neutral";

      const openEl = byId(v.openId);
      const closeEl = byId(v.closeId);
      if (openEl) {
        openEl.dataset.lamp = openMode;
        openEl.dataset.valveState = st.latchedState;
      }
      if (closeEl) {
        closeEl.dataset.lamp = closeMode;
        closeEl.dataset.valveState = st.latchedState;
      }

      setButtonVisual(v.openId, openMode, pressedBtn === v.openId);
      setButtonVisual(v.closeId, closeMode, pressedBtn === v.closeId);
    }

    for (const id of MOMENTARY_BUTTON_IDS) {
      setButtonVisual(id, "neutral", pressedBtn === id);
    }
  }

  function needsLoop(): boolean {
    if (activeActuation !== null) return true;
    if (accumulatorPumpOn && accumulatorPsi < NOMINAL_ACCUMULATOR_PSI) return true;
    const annularTarget = Math.min(accumulatorPsi, annularNominalPsi);
    const manifoldTarget = Math.min(accumulatorPsi, manifoldNominalPsi);
    return (
      Math.abs(annularPsi - annularTarget) >= 0.5 ||
      Math.abs(manifoldPsi - manifoldTarget) >= 0.5
    );
  }

  function tick(now: number): void {
    rafId = 0;
    const dt = lastTs > 0 ? clamp((now - lastTs) / 1000, 0, 0.05) : 0;
    lastTs = now;

    let visualsDirty = false;
    let completedCallback: (() => void) | null = null;
    const activeCircuit = activeActuation?.spec.circuit ?? null;

    if (activeActuation && dt > 0) {
      const { spec, target, targetPos } = activeActuation;
      const st = valveStates[spec.key];
      const prevPos = st.pos;
      const step = dt / (spec.durationMs / 1000);
      const nextPos =
        targetPos > prevPos
          ? Math.min(targetPos, prevPos + step)
          : Math.max(targetPos, prevPos - step);
      st.pos = nextPos;

      const deltaPos = Math.abs(nextPos - prevPos);
      flowMeterGal += deltaPos * spec.gallons;
      accumulatorPsi = Math.max(
        MIN_ACCUMULATOR_PSI,
        accumulatorPsi - deltaPos * spec.gallons * ACCUMULATOR_PSI_PER_GAL
      );

      // Limit switch deadband: extinguish source lamp shortly after leaving end stop
      if (target === "close" && st.latchedState === "open" && nextPos >= LIMIT_SWITCH_DEADBAND) {
        st.latchedState = "transition";
        visualsDirty = true;
      } else if (
        target === "open" &&
        st.latchedState === "close" &&
        nextPos <= 1 - LIMIT_SWITCH_DEADBAND
      ) {
        st.latchedState = "transition";
        visualsDirty = true;
      }

      // Drive active circuit pressure down while fluid flows
      const nominal = spec.circuit === "annular" ? annularNominalPsi : manifoldNominalPsi;
      const dropTarget = Math.max(0, Math.min(accumulatorPsi, nominal) - spec.pressureDropPsi);
      const dropAlpha = 1 - Math.exp(-dt * 14);
      if (spec.circuit === "annular") {
        annularPsi += (dropTarget - annularPsi) * dropAlpha;
      } else {
        manifoldPsi += (dropTarget - manifoldPsi) * dropAlpha;
      }

      if (Math.abs(nextPos - targetPos) <= 0.0001) {
        st.pos = targetPos;
        st.latchedState = target;
        activeActuation = null;
        visualsDirty = true;
        completedCallback = () => callbacks?.onValveChange?.(spec.key, target);
      }
    }

    // Recover any circuit not actively actuating back to nominal pressure
    if (dt > 0) {
      const recoverAlpha = 1 - Math.exp(-dt * 5.5);

      if (activeCircuit !== "annular") {
        const target = Math.min(accumulatorPsi, annularNominalPsi);
        if (Math.abs(target - annularPsi) < 0.5) {
          annularPsi = target;
        } else {
          annularPsi += (target - annularPsi) * recoverAlpha;
        }
      }

      if (activeCircuit !== "manifold") {
        const target = Math.min(accumulatorPsi, manifoldNominalPsi);
        if (Math.abs(target - manifoldPsi) < 0.5) {
          manifoldPsi = target;
        } else {
          manifoldPsi += (target - manifoldPsi) * recoverAlpha;
        }
      }

      if (accumulatorPumpOn && accumulatorPsi < NOMINAL_ACCUMULATOR_PSI) {
        accumulatorPsi = Math.min(
          NOMINAL_ACCUMULATOR_PSI,
          accumulatorPsi + ACCUMULATOR_RECHARGE_PSI_PER_SEC * dt
        );
      }
    }

    syncLcds();
    if (visualsDirty) {
      updateAllButtonVisuals();
    }
    completedCallback?.();

    if (needsLoop()) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      lastTs = 0;
    }
  }

  function ensureLoop(): void {
    if (rafId !== 0) return;
    if (!needsLoop()) return;
    lastTs = performance.now();
    rafId = window.requestAnimationFrame(tick);
  }

  function releasePointerCaptureSafe(group: SVGElement, e?: PointerEvent): void {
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
  }

  function capturePointerSafe(group: SVGElement, e: PointerEvent): void {
    if (group.setPointerCapture && e.pointerId !== undefined) {
      try {
        group.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic pointer events without an active pointer ID do not support capture.
      }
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
      releasePointerCaptureSafe(group, e);
    };

    group.addEventListener(
      "pointerdown",
      (e: PointerEvent) => {
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault();
        capturePointerSafe(group, e);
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

  function bindValveHoldButton(
    spec: SurfaceBopControlValveSpec,
    target: SurfaceBopControlValveState
  ): void {
    const buttonId = target === "open" ? spec.openId : spec.closeId;
    const group = byId(buttonId);
    if (!group) return;
    group.classList.add("interactive-btn");

    const release = (e?: PointerEvent) => {
      let changed = false;
      if (pressedBtn === buttonId) {
        pressedBtn = null;
        changed = true;
      }
      if (activeActuation?.buttonId === buttonId) {
        activeActuation = null;
        changed = true;
      }
      if (operateArmed && performance.now() >= armedUntil && activeActuation === null) {
        clearArmTimer();
        operateArmed = false;
        changed = true;
      }
      if (changed) {
        updateAllButtonVisuals();
        ensureLoop();
      }
      releasePointerCaptureSafe(group, e);
    };

    group.addEventListener(
      "pointerdown",
      (e: PointerEvent) => {
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault();
        capturePointerSafe(group, e);
        pressedBtn = buttonId;
        callbacks?.onButtonPress?.(buttonId);

        if (operateArmed) {
          const targetPos = target === "close" ? 1 : 0;
          const st = valveStates[spec.key];
          if (Math.abs(st.pos - targetPos) > 0.0001) {
            activeActuation = { spec, target, targetPos, buttonId };
            // Immediate pressure dip at t = 0 when hydraulic spool shifts
            if (spec.circuit === "annular") {
              const nominal = Math.min(accumulatorPsi, annularNominalPsi);
              annularPsi = Math.max(0, nominal - spec.pressureDropPsi * 0.45);
            } else {
              const nominal = Math.min(accumulatorPsi, manifoldNominalPsi);
              manifoldPsi = Math.max(0, nominal - spec.pressureDropPsi * 0.45);
            }
            syncLcds();
            ensureLoop();
          }
        }

        updateAllButtonVisuals();
      },
      listenerOpts
    );

    group.addEventListener("pointerup", release, listenerOpts);
    group.addEventListener("pointercancel", release, listenerOpts);
    group.addEventListener("lostpointercapture", () => release(), listenerOpts);
  }

  // Stop any active hold cleanly when window loses focus
  window.addEventListener(
    "blur",
    () => {
      let changed = false;
      if (pressedBtn !== null) {
        pressedBtn = null;
        changed = true;
      }
      if (activeActuation !== null) {
        activeActuation = null;
        changed = true;
      }
      if (operateArmed && performance.now() >= armedUntil) {
        clearArmTimer();
        operateArmed = false;
        changed = true;
      }
      if (changed) {
        updateAllButtonVisuals();
        ensureLoop();
      }
    },
    listenerOpts
  );

  // Initialize LCDs to nominal working pressures & button visuals
  syncLcds();
  updateAllButtonVisuals();

  bindMomentaryButton("btn_accumulator_pump", () => {
    accumulatorPumpOn = !accumulatorPumpOn;
    callbacks?.onAccumulatorPumpChange?.(accumulatorPumpOn);
    ensureLoop();
  });

  bindMomentaryButton("btn_push_to_operate", () => {
    armOperate();
  });

  for (const v of SURFACE_BOP_CONTROL_VALVES) {
    bindValveHoldButton(v, "open");
    bindValveHoldButton(v, "close");
  }

  bindMomentaryButton("btn_annular_pressure_inc", () => {
    annularNominalPsi = clamp(annularNominalPsi + 50, 300, 1500);
    if (activeActuation?.spec.circuit !== "annular") {
      annularPsi = Math.min(accumulatorPsi, annularNominalPsi);
    }
    syncLcds();
  });
  bindMomentaryButton("btn_annular_pressure_dec", () => {
    annularNominalPsi = clamp(annularNominalPsi - 50, 300, 1500);
    if (activeActuation?.spec.circuit !== "annular") {
      annularPsi = Math.min(accumulatorPsi, annularNominalPsi);
    }
    syncLcds();
  });
  bindMomentaryButton("btn_manifold_pressure_inc", () => {
    manifoldNominalPsi = clamp(manifoldNominalPsi + 50, 500, 3000);
    if (activeActuation?.spec.circuit !== "manifold") {
      manifoldPsi = Math.min(accumulatorPsi, manifoldNominalPsi);
    }
    syncLcds();
  });
  bindMomentaryButton("btn_manifold_pressure_dec", () => {
    manifoldNominalPsi = clamp(manifoldNominalPsi - 50, 500, 3000);
    if (activeActuation?.spec.circuit !== "manifold") {
      manifoldPsi = Math.min(accumulatorPsi, manifoldNominalPsi);
    }
    syncLcds();
  });
  bindMomentaryButton("btn_flow_meter_reset", () => {
    flowMeterGal = 0;
    syncLcds();
  });

  return {
    setLCD: renderRedLcd,
    setValve(key: SurfaceBopControlValveKey, state: SurfaceBopControlValveState) {
      if (activeActuation?.spec.key === key) {
        activeActuation = null;
      }
      valveStates[key] = {
        pos: state === "close" ? 1 : 0,
        latchedState: state,
      };
      updateAllButtonVisuals();
      ensureLoop();
    },
    setAccumulatorPump(on: boolean) {
      accumulatorPumpOn = on;
      updateAllButtonVisuals();
      ensureLoop();
    },
    destroy() {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      disarmOperate();
      ac.abort();
    },
  };
}
