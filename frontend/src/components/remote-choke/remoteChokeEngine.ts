import {
  DIGIT_SEGMENTS,
  HOLD_LEVER_BUTTONS,
  KNOB_SPECS,
  LCD_ALIASES,
  LCD_SPECS,
  SEG_MAP,
  SILVER_BUTTON_SPECS,
  SWITCH_SPECS,
  type KnobId,
  type KnobSpec,
  type LcdAlias,
  type LcdId,
  type RemoteChokeControlPanelCallbacks,
  type RemoteChokeControlPanelController,
  type SwitchId,
  type SwitchSpec,
} from "./remoteChokeControlPanelConfig";

const SVG_NS = "http://www.w3.org/2000/svg";
const XLINK_NS = "http://www.w3.org/1999/xlink";
const LEVER_DEADZONE = 8;

interface SwitchAnimState {
  current: number;
  target: number;
  rafId: number;
  lastTime: number;
}

interface SwitchPartRefs {
  shaftFill: SVGPathElement;
  shaftStroke: SVGPathElement;
  tip: SVGPathElement;
}

function createSvgElement<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, String(value));
  }
  return el;
}

export function mountRemoteChokeControlPanel(
  svgRoot: SVGSVGElement,
  knobImgUrl: string,
  callbacks?: RemoteChokeControlPanelCallbacks
): RemoteChokeControlPanelController {
  const ac = new AbortController();
  const listenerOpts = { signal: ac.signal };

  const byId = (id: string): SVGElement | null =>
    svgRoot.querySelector<SVGElement>(`[id="${id}"]`);

  const getStageScale = (): number => {
    const renderedWidth = svgRoot.getBoundingClientRect().width;
    return renderedWidth > 0 ? renderedWidth / 1024 : 1;
  };

  function renderSevenSegInGroup(id: LcdId, text: string | number): void {
    const spec = LCD_SPECS[id];
    const group = byId(id);
    if (!spec || !group) return;

    group.removeAttribute("clip-path");
    group.setAttribute("filter", "url(#lcdGlow)");
    while (group.firstChild) group.removeChild(group.firstChild);

    const str = String(text);
    const scale = spec.digitH / 18;
    const digitW = 10;
    const gap = 3.6;
    let cursorX = 0;

    const innerG = document.createElementNS(SVG_NS, "g");
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === ".") {
        const dot = createSvgElement("rect", {
          x: cursorX - 1.2,
          y: 15.8,
          width: 2.2,
          height: 2.2,
          fill: "#FFF200",
        });
        innerG.appendChild(dot);
        cursorX += 2.6;
        continue;
      }
      const mask = SEG_MAP[ch] ?? [0, 0, 0, 0, 0, 0, 0];
      const dg = createSvgElement("g", {
        transform: `translate(${cursorX.toFixed(2)}, 0)`,
      });
      for (let s = 0; s < 7; s++) {
        if (!mask[s]) continue;
        dg.appendChild(
          createSvgElement("polygon", {
            points: DIGIT_SEGMENTS[s],
            fill: "#FFF200",
          })
        );
      }
      innerG.appendChild(dg);
      cursorX += digitW + (i < str.length - 1 && str[i + 1] !== "." ? gap : 0);
    }

    const drawnW = Math.max(digitW, cursorX) * scale;
    const startX = spec.x + spec.w - spec.padR - drawnW;
    const startY = spec.y + (spec.h - spec.digitH) / 2;
    innerG.setAttribute(
      "transform",
      `translate(${startX.toFixed(2)}, ${startY.toFixed(2)}) scale(${scale.toFixed(4)})`
    );
    group.appendChild(innerG);
  }

  function updateGaugeReadout(groupId: string, roundedValue: number): void {
    const valGroup = byId(groupId);
    const txt = valGroup ? valGroup.querySelector("text") : null;
    if (!txt) return;
    txt.setAttribute("text-anchor", "middle");
    const tspan = txt.querySelector("tspan");
    if (tspan) {
      tspan.setAttribute("x", "22");
      tspan.textContent = String(roundedValue);
    } else {
      txt.textContent = String(roundedValue);
    }
  }

  function setDrillpipePsi(psi: number): void {
    const v = Math.max(0, Math.min(600, Number(psi) || 0));
    const needle = byId("needle_drillpipe_pressure");
    const rotDeg = (v / 600) * 270 - 43;
    if (needle) needle.setAttribute("transform", `rotate(${rotDeg.toFixed(2)} 212 130)`);
    updateGaugeReadout("value_drillpipe_psi", Math.round(v));
  }

  function setCasingPsi(psi: number): void {
    const v = Math.max(0, Math.min(6000, Number(psi) || 0));
    const needle = byId("needle_casing_pressure");
    const rotDeg = (v / 6000) * 270;
    if (needle) needle.setAttribute("transform", `rotate(${rotDeg.toFixed(2)} 812 130)`);
    updateGaugeReadout("value_casing_psi", Math.round(v));
  }

  function setChokePosition(openFraction: number): void {
    const f = Math.max(0, Math.min(1, Number(openFraction)));
    const deg = 85 - f * 170;
    const needle = byId("needle_choke_position");
    if (needle) needle.setAttribute("transform", `rotate(${deg.toFixed(2)} 826 374)`);
  }

  const switchState: Partial<Record<SwitchId, boolean>> = {};
  const switchParts: Partial<Record<SwitchId, SwitchPartRefs>> = {};
  const switchAnim: Partial<Record<SwitchId, SwitchAnimState>> = {};

  function renderSwitchPose(id: SwitchId, t: number): void {
    const parts = switchParts[id];
    if (!parts) return;
    const clamped = Math.max(-1, Math.min(1, t));
    const yTip = clamped * 14;
    const yBase = -clamped * 2;
    const shaftD = `M0 ${yTip.toFixed(2)}L10 ${yTip.toFixed(2)}L8 ${yBase.toFixed(2)}L2 ${yBase.toFixed(2)}Z`;
    parts.shaftFill.setAttribute("d", shaftD);
    parts.shaftStroke.setAttribute("d", shaftD);
    const tipScale = 1 + 0.1 * (1 - clamped * clamped);
    parts.tip.setAttribute(
      "transform",
      `translate(0 ${yTip.toFixed(2)}) scale(${tipScale.toFixed(4)}) translate(-6 -6)`
    );
  }

  function buildUnifiedP2Switch(swGroup: SVGElement, spec: SwitchSpec): void {
    while (swGroup.firstChild) swGroup.removeChild(swGroup.firstChild);

    const root = createSvgElement("g", {
      transform: `translate(${spec.cx} ${spec.cy}) scale(${spec.scale.toFixed(6)})`,
    });

    const base = createSvgElement("g", { id: spec.baseId });
    base.appendChild(
      createSvgElement("path", {
        transform: "translate(-14 -14)",
        d: "M14 0L26.124 7L26.124 21L14 28L1.876 21L1.876 7Z",
        fill: "url(#paint40)",
      })
    );
    base.appendChild(
      createSvgElement("path", {
        transform: "translate(-14 -14)",
        d: "M14 0L26.124 7L26.124 21L14 28L1.876 21L1.876 7ZM14 1.155L2.876 7.577L2.876 20.423L14 26.845L25.124 20.423L25.124 7.577Z",
        fill: "#222222",
        "fill-rule": "evenodd",
      })
    );
    base.appendChild(createSvgElement("circle", { cx: 0, cy: 0, r: 8, fill: "#222222" }));
    base.appendChild(
      createSvgElement("circle", {
        cx: 0,
        cy: 0,
        r: 7.5,
        fill: "none",
        stroke: "#CCCCCC",
        "stroke-width": 1,
      })
    );
    base.appendChild(createSvgElement("circle", { cx: 0, cy: 0, r: 5, fill: "#111111" }));
    root.appendChild(base);

    const lever = createSvgElement("g", { id: spec.leverId });
    const shaftFill = createSvgElement("path", {
      transform: "translate(-5 0)",
      fill: "url(#paint41)",
    });
    const shaftStroke = createSvgElement("path", {
      transform: "translate(-5 0)",
      fill: "none",
      stroke: "#2B2B2B",
      "stroke-width": 0.7,
    });
    const tip = createSvgElement("path", {
      d: "M12 6C12 9.314 9.314 12 6 12C2.686 12 0 9.314 0 6C0 2.686 2.686 0 6 0C9.314 0 12 2.686 12 6Z",
      fill: "url(#paint43)",
      filter: "url(#switchTipShadow)",
    });
    lever.appendChild(shaftFill);
    lever.appendChild(shaftStroke);
    lever.appendChild(tip);

    switchParts[spec.id] = { shaftFill, shaftStroke, tip };
    switchAnim[spec.id] = { current: -1, target: -1, rafId: 0, lastTime: 0 };

    root.appendChild(lever);
    swGroup.appendChild(root);
    renderSwitchPose(spec.id, -1);
  }

  function stepSwitchAnimation(id: SwitchId, now: number): void {
    const anim = switchAnim[id];
    if (!anim) return;
    const dt = anim.lastTime ? Math.min(50, now - anim.lastTime) : 16;
    anim.lastTime = now;
    const diff = anim.target - anim.current;
    if (Math.abs(diff) <= 0.004) {
      anim.current = anim.target;
      renderSwitchPose(id, anim.target);
      anim.rafId = 0;
      anim.lastTime = 0;
      return;
    }
    const factor = 1 - Math.exp(-dt / 32);
    anim.current += diff * factor;
    renderSwitchPose(id, anim.current);
    anim.rafId = requestAnimationFrame((ts) => stepSwitchAnimation(id, ts));
  }

  function setSwitchState(id: SwitchId, isOn: boolean, immediate = false): void {
    const spec = SWITCH_SPECS.find((s) => s.id === id);
    if (!spec) return;
    const on = Boolean(isOn);
    const target = on ? 1 : -1;
    switchState[id] = on;
    const anim = switchAnim[id];
    if (anim) {
      anim.target = target;
      if (immediate) {
        if (anim.rafId) {
          cancelAnimationFrame(anim.rafId);
          anim.rafId = 0;
          anim.lastTime = 0;
        }
        anim.current = target;
        renderSwitchPose(id, target);
      } else if (!anim.rafId) {
        anim.lastTime = 0;
        anim.rafId = requestAnimationFrame((ts) => stepSwitchAnimation(id, ts));
      }
    }
    const swGroup = byId(spec.id);
    if (swGroup) swGroup.setAttribute("aria-checked", String(on));
  }

  const knobAngles: Partial<Record<KnobId, number>> = {};
  const knobValues: Partial<Record<KnobId, number>> = {};

  function emitKnobChange(spec: KnobSpec): void {
    const knobEl = byId(spec.id);
    if (!knobEl) return;
    const angle = knobAngles[spec.id] ?? -135;
    const detail: Record<string, unknown> = {
      id: spec.id,
      angle,
      percent: (angle + 135) / 270,
    };
    if (typeof spec.max === "number" && typeof spec.min === "number") {
      detail.value = knobValues[spec.id] ?? spec.min;
      detail.min = spec.min;
      detail.max = spec.max;
    }
    knobEl.dispatchEvent(new CustomEvent("knobchange", { detail, bubbles: true }));
  }

  function setKnobValue(id: KnobId, rawValue: number, emit = false): number {
    const spec = KNOB_SPECS.find((k) => k.id === id);
    if (!spec || typeof spec.max !== "number" || typeof spec.min !== "number") return 0;
    const step = spec.step ?? 1;
    const snapped = Math.round(Number(rawValue) / step) * step;
    const clamped = Math.max(spec.min, Math.min(spec.max, snapped));
    const prev = knobValues[id];
    knobValues[id] = clamped;

    const frac = (clamped - spec.min) / (spec.max - spec.min);
    const angleDeg = -135 + frac * 270;
    knobAngles[id] = angleDeg;

    const dial = byId(spec.dialId);
    const deltaRot = angleDeg - spec.nativeAngle;
    if (dial) dial.setAttribute("transform", `rotate(${deltaRot.toFixed(2)} ${spec.cx} ${spec.cy})`);

    const knobEl = byId(spec.id);
    if (knobEl) knobEl.setAttribute("aria-valuenow", String(clamped));

    if (spec.lcdId) renderSevenSegInGroup(spec.lcdId, String(clamped));
    if (emit && clamped !== prev) {
      emitKnobChange(spec);
      if (spec.id === "knob_pump1") callbacks?.onPumpSpmChange?.(1, clamped);
      else if (spec.id === "knob_pump2") callbacks?.onPumpSpmChange?.(2, clamped);
    }
    return clamped;
  }

  function stepKnobValue(id: KnobId, delta: number, emit = true): number {
    const spec = KNOB_SPECS.find((k) => k.id === id);
    if (!spec || typeof spec.max !== "number" || typeof spec.min !== "number") return 0;
    const cur = knobValues[id] ?? spec.min;
    return setKnobValue(id, cur + delta, emit);
  }

  function setKnobAngle(id: KnobId, angleDeg: number): number {
    const spec = KNOB_SPECS.find((k) => k.id === id);
    if (!spec) return -135;
    const clamped = Math.max(-135, Math.min(135, Number(angleDeg)));
    if (typeof spec.max === "number" && typeof spec.min === "number") {
      const frac = (clamped + 135) / 270;
      setKnobValue(id, spec.min + frac * (spec.max - spec.min), false);
      return knobAngles[id] ?? -135;
    }
    knobAngles[id] = clamped;
    const dial = byId(spec.dialId);
    const deltaRot = clamped - spec.nativeAngle;
    if (dial) dial.setAttribute("transform", `rotate(${deltaRot.toFixed(2)} ${spec.cx} ${spec.cy})`);
    const knobEl = byId(spec.id);
    if (knobEl) {
      knobEl.setAttribute("aria-valuenow", String(Math.round(((clamped + 135) / 270) * 100)));
    }
    return clamped;
  }

  let leverArm: SVGElement | null = null;
  let leverAngle = 0;
  let targetLeverAngle = 0;
  let leverRafId = 0;
  let lastFrameTime = 0;

  function applyLeverRotation(deg: number): void {
    leverAngle = deg;
    if (leverArm) {
      leverArm.setAttribute("transform", `rotate(${deg.toFixed(2)} 512 440)`);
      leverArm.setAttribute("aria-valuenow", String(Math.round(deg)));
    }
  }

  function stepLeverAnimation(now: number): void {
    const dt = lastFrameTime ? Math.min(50, now - lastFrameTime) : 16;
    lastFrameTime = now;
    const diff = targetLeverAngle - leverAngle;
    if (Math.abs(diff) <= 0.15) {
      applyLeverRotation(targetLeverAngle);
      leverRafId = 0;
      lastFrameTime = 0;
      return;
    }
    const factor = 1 - Math.exp(-dt / 32);
    applyLeverRotation(leverAngle + diff * factor);
    leverRafId = requestAnimationFrame(stepLeverAnimation);
  }

  function setLeverTarget(deg: number, immediate = false): number {
    const clamped = Math.max(-45, Math.min(45, Number(deg)));
    targetLeverAngle = clamped;
    if (immediate) {
      if (leverRafId) {
        cancelAnimationFrame(leverRafId);
        leverRafId = 0;
        lastFrameTime = 0;
      }
      applyLeverRotation(clamped);
    } else if (!leverRafId) {
      lastFrameTime = 0;
      leverRafId = requestAnimationFrame(stepLeverAnimation);
    }
    if (leverArm) {
      leverArm.dispatchEvent(
        new CustomEvent("leverchange", { detail: { angle: clamped }, bubbles: true })
      );
    }
    callbacks?.onLeverChange?.(clamped);
    return clamped;
  }

  (Object.keys(LCD_SPECS) as LcdId[]).forEach((id) => renderSevenSegInGroup(id, "0"));
  setDrillpipePsi(0);
  setCasingPsi(0);
  setChokePosition(0);

  SWITCH_SPECS.forEach((spec) => {
    const swGroup = byId(spec.id);
    if (!swGroup) return;
    buildUnifiedP2Switch(swGroup, spec);
    swGroup.classList.add("interactive-switch");
    swGroup.setAttribute("role", "switch");
    swGroup.setAttribute("tabindex", "0");

    swGroup.appendChild(
      createSvgElement("rect", {
        x: spec.hit[0],
        y: spec.hit[1],
        width: spec.hit[2],
        height: spec.hit[3],
        fill: "transparent",
      })
    );

    setSwitchState(spec.id, false, true);

    const toggle = () => {
      const next = !switchState[spec.id];
      setSwitchState(spec.id, next);
      swGroup.dispatchEvent(
        new CustomEvent("switchchange", { detail: { id: spec.id, on: next }, bubbles: true })
      );
      callbacks?.onSwitchChange?.(spec.id, next);
    };

    swGroup.addEventListener("pointerdown", (e) => e.preventDefault(), listenerOpts);
    swGroup.addEventListener("click", toggle, listenerOpts);
    swGroup.addEventListener(
      "keydown",
      (e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          toggle();
        }
      },
      listenerOpts
    );
  });

  KNOB_SPECS.forEach((spec) => {
    const knobEl = byId(spec.id);
    const dialEl = byId(spec.dialId);
    if (!knobEl) return;

    if (dialEl) {
      while (dialEl.firstChild) dialEl.removeChild(dialEl.firstChild);
      const img = createSvgElement("image", {
        x: spec.cx - spec.d / 2,
        y: spec.cy - spec.d / 2,
        width: spec.d,
        height: spec.d,
        preserveAspectRatio: "xMidYMid meet",
        href: knobImgUrl,
      });
      img.setAttributeNS(XLINK_NS, "xlink:href", knobImgUrl);
      dialEl.appendChild(img);
    }

    knobEl.classList.add("interactive-knob");
    knobEl.setAttribute("role", "slider");
    knobEl.setAttribute("tabindex", "0");
    knobEl.setAttribute("aria-valuemin", String(spec.min ?? 0));
    knobEl.setAttribute("aria-valuemax", String(spec.max ?? 100));

    knobEl.appendChild(
      createSvgElement("circle", {
        cx: spec.cx,
        cy: spec.cy,
        r: spec.r,
        fill: "transparent",
      })
    );

    if (typeof spec.max === "number" && typeof spec.min === "number") {
      setKnobValue(spec.id, spec.min, false);
    } else {
      setKnobAngle(spec.id, -135);
    }

    let dragging = false;
    let startX = 0;
    let startY = 0;
    let startAngle = -135;
    let startValue = spec.min ?? 0;

    knobEl.addEventListener(
      "pointerdown",
      (e) => {
        dragging = true;
        startX = e.clientX;
        startY = e.clientY;
        startAngle = knobAngles[spec.id] ?? -135;
        startValue = knobValues[spec.id] ?? (spec.min ?? 0);
        if (knobEl.setPointerCapture) knobEl.setPointerCapture(e.pointerId);
        e.preventDefault();
      },
      listenerOpts
    );

    knobEl.addEventListener(
      "pointermove",
      (e) => {
        if (!dragging) return;
        const scale = getStageScale();
        const dx = (e.clientX - startX) / scale;
        const dy = (e.clientY - startY) / scale;
        if (typeof spec.max === "number") {
          const stepDelta = Math.round((dx - dy) / 2.25);
          setKnobValue(spec.id, startValue + stepDelta, true);
        } else {
          setKnobAngle(spec.id, startAngle + (dx - dy) * 1.4);
          emitKnobChange(spec);
        }
      },
      listenerOpts
    );

    const endDrag = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (knobEl.hasPointerCapture && knobEl.hasPointerCapture(e.pointerId)) {
        knobEl.releasePointerCapture(e.pointerId);
      }
    };
    knobEl.addEventListener("pointerup", endDrag, listenerOpts);
    knobEl.addEventListener("pointercancel", endDrag, listenerOpts);

    knobEl.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        if (typeof spec.max === "number") {
          stepKnobValue(spec.id, e.deltaY < 0 ? 1 : -1, true);
        } else {
          const cur = knobAngles[spec.id] ?? -135;
          const delta = e.deltaY < 0 ? 10 : -10;
          setKnobAngle(spec.id, cur + delta);
          emitKnobChange(spec);
        }
      },
      { signal: ac.signal, passive: false }
    );

    knobEl.addEventListener(
      "keydown",
      (e) => {
        if (typeof spec.max === "number") {
          const inc = e.shiftKey ? 5 : 1;
          if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            stepKnobValue(spec.id, inc, true);
          } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            stepKnobValue(spec.id, -inc, true);
          }
        } else {
          const cur = knobAngles[spec.id] ?? -135;
          if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            setKnobAngle(spec.id, cur + 13.5);
            emitKnobChange(spec);
          } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            setKnobAngle(spec.id, cur - 13.5);
            emitKnobChange(spec);
          }
        }
      },
      listenerOpts
    );
  });

  const activeHoldReleases: Array<() => void> = [];
  leverArm = byId("choke_lever_arm");
  if (leverArm) {
    leverArm.classList.add("interactive-lever");
    leverArm.setAttribute("role", "slider");
    leverArm.setAttribute("tabindex", "0");
    leverArm.setAttribute("aria-valuemin", "-45");
    leverArm.setAttribute("aria-valuemax", "45");
    leverArm.setAttribute("aria-valuenow", "0");

    leverArm.appendChild(
      createSvgElement("rect", {
        x: 488,
        y: 340,
        width: 48,
        height: 106,
        rx: 16,
        fill: "transparent",
      })
    );

    let leverHolding = false;
    let leverStartX = 0;
    let leverHoldDir = 0;

    const setHoldDir = (dirDeg: number) => {
      if (dirDeg === leverHoldDir) return;
      leverHoldDir = dirDeg;
      setLeverTarget(dirDeg);
    };

    const endLeverHold = (e?: PointerEvent) => {
      if (!leverHolding) return;
      leverHolding = false;
      if (
        e &&
        leverArm &&
        leverArm.hasPointerCapture &&
        leverArm.hasPointerCapture(e.pointerId)
      ) {
        leverArm.releasePointerCapture(e.pointerId);
      }
      leverHoldDir = 0;
      setLeverTarget(0);
    };

    activeHoldReleases.push(() => endLeverHold());

    leverArm.addEventListener(
      "pointerdown",
      (e) => {
        e.preventDefault();
        leverHolding = true;
        leverStartX = e.clientX;
        leverHoldDir = 0;
        if (leverArm?.setPointerCapture) leverArm.setPointerCapture(e.pointerId);
      },
      listenerOpts
    );

    leverArm.addEventListener(
      "pointermove",
      (e) => {
        if (!leverHolding) return;
        const dx = (e.clientX - leverStartX) / getStageScale();
        if (dx <= -LEVER_DEADZONE) setHoldDir(-45);
        else if (dx >= LEVER_DEADZONE) setHoldDir(45);
        else setHoldDir(0);
      },
      listenerOpts
    );

    leverArm.addEventListener("pointerup", endLeverHold, listenerOpts);
    leverArm.addEventListener("pointercancel", endLeverHold, listenerOpts);
    leverArm.addEventListener("lostpointercapture", endLeverHold, listenerOpts);

    leverArm.addEventListener(
      "keydown",
      (e) => {
        if (e.repeat) return;
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          leverHolding = true;
          setHoldDir(-45);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          leverHolding = true;
          setHoldDir(45);
        }
      },
      listenerOpts
    );

    leverArm.addEventListener(
      "keyup",
      (e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          endLeverHold();
        }
      },
      listenerOpts
    );

    leverArm.addEventListener("blur", () => endLeverHold(), listenerOpts);
  }

  HOLD_LEVER_BUTTONS.forEach((spec) => {
    const btn = byId(spec.id);
    const bg = byId(spec.bgId);
    const label = byId(spec.labelId);
    if (!btn) return;
    btn.classList.add("interactive-btn");
    btn.setAttribute("role", "button");
    btn.setAttribute("tabindex", "0");

    let holding = false;
    const startHold = () => {
      if (holding) return;
      holding = true;
      if (bg) bg.setAttribute("transform", `rotate(180 ${spec.cx} ${spec.cy})`);
      if (label) label.setAttribute("transform", "translate(1 1)");
      setLeverTarget(spec.targetDeg);
    };
    const endHold = (e?: PointerEvent) => {
      if (!holding) return;
      holding = false;
      if (e && btn.hasPointerCapture && btn.hasPointerCapture(e.pointerId)) {
        btn.releasePointerCapture(e.pointerId);
      }
      if (bg) bg.removeAttribute("transform");
      if (label) label.removeAttribute("transform");
      setLeverTarget(0);
    };

    activeHoldReleases.push(() => endHold());

    btn.addEventListener(
      "pointerdown",
      (e) => {
        e.preventDefault();
        if (btn.setPointerCapture) btn.setPointerCapture(e.pointerId);
        startHold();
      },
      listenerOpts
    );
    btn.addEventListener("pointerup", endHold, listenerOpts);
    btn.addEventListener("pointercancel", endHold, listenerOpts);
    btn.addEventListener("lostpointercapture", endHold, listenerOpts);

    btn.addEventListener(
      "keydown",
      (e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      },
      listenerOpts
    );
    btn.addEventListener(
      "keyup",
      (e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          endHold();
        }
      },
      listenerOpts
    );
    btn.addEventListener("blur", () => endHold(), listenerOpts);
  });

  window.addEventListener(
    "blur",
    () => {
      activeHoldReleases.forEach((fn) => fn());
    },
    listenerOpts
  );

  SILVER_BUTTON_SPECS.forEach((spec) => {
    const btn = byId(spec.id);
    const bg = byId(spec.bgId);
    const label = byId(spec.labelId);
    if (!btn) return;
    btn.classList.add("interactive-btn");
    btn.setAttribute("role", "button");
    btn.setAttribute("tabindex", "0");

    const press = () => {
      if (bg) bg.setAttribute("transform", `rotate(180 ${spec.cx} ${spec.cy})`);
      if (label) label.setAttribute("transform", "translate(1 1)");
    };
    const release = () => {
      if (bg) bg.removeAttribute("transform");
      if (label) label.removeAttribute("transform");
    };

    if (spec.knobId && typeof spec.delta === "number") {
      const targetKnob = spec.knobId;
      const stepDelta = spec.delta;
      btn.addEventListener("click", () => stepKnobValue(targetKnob, stepDelta, true), listenerOpts);
    }

    btn.addEventListener(
      "pointerdown",
      (e) => {
        e.preventDefault();
        press();
      },
      listenerOpts
    );
    btn.addEventListener("pointerup", release, listenerOpts);
    btn.addEventListener("pointerleave", release, listenerOpts);
    btn.addEventListener("pointercancel", release, listenerOpts);
    btn.addEventListener(
      "keydown",
      (e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          press();
          window.setTimeout(() => {
            release();
            btn.dispatchEvent(new MouseEvent("click", { bubbles: true }));
          }, 100);
        }
      },
      listenerOpts
    );
  });

  const btnReset = byId("btn_strokes_reset");
  const resetDome = byId("btn_reset_dome_default");
  if (btnReset) {
    btnReset.classList.add("interactive-btn");
    btnReset.setAttribute("role", "button");
    btnReset.setAttribute("tabindex", "0");

    const pressDome = () => {
      if (resetDome) {
        resetDome.setAttribute(
          "transform",
          "translate(637 186) rotate(180) scale(0.95) translate(-637 -186)"
        );
      }
    };
    const releaseDome = () => {
      if (resetDome) resetDome.removeAttribute("transform");
    };

    btnReset.addEventListener(
      "click",
      () => {
        renderSevenSegInGroup("value_total_strokes", "0");
        callbacks?.onStrokesReset?.();
      },
      listenerOpts
    );
    btnReset.addEventListener(
      "pointerdown",
      (e) => {
        e.preventDefault();
        pressDome();
      },
      listenerOpts
    );
    btnReset.addEventListener("pointerup", releaseDome, listenerOpts);
    btnReset.addEventListener("pointerleave", releaseDome, listenerOpts);
    btnReset.addEventListener("pointercancel", releaseDome, listenerOpts);
    btnReset.addEventListener(
      "keydown",
      (e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          pressDome();
          window.setTimeout(() => {
            releaseDome();
            btnReset.dispatchEvent(new MouseEvent("click", { bubbles: true }));
          }, 100);
        }
      },
      listenerOpts
    );
  }

  return {
    setLCD(key, value) {
      const targetId = key in LCD_ALIASES ? LCD_ALIASES[key as LcdAlias] : (key as LcdId);
      renderSevenSegInGroup(targetId, value);
    },
    setDrillpipePsi,
    setCasingPsi,
    setChokePosition,
    setSwitch: setSwitchState,
    setKnob: setKnobAngle,
    setKnobValue(id, value) {
      return setKnobValue(id, value, false);
    },
    getKnobValue(id) {
      return knobValues[id] ?? 0;
    },
    setChokeLever(deg) {
      return setLeverTarget(deg, false);
    },
    destroy() {
      ac.abort();
      if (leverRafId) {
        cancelAnimationFrame(leverRafId);
        leverRafId = 0;
      }
      for (const anim of Object.values(switchAnim)) {
        if (anim && anim.rafId) {
          cancelAnimationFrame(anim.rafId);
          anim.rafId = 0;
        }
      }
    },
  };
}
