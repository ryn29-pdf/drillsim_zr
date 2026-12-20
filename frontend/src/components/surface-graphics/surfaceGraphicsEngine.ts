import type {
  StandpipeAndChokeManifoldsValveId,
  StandpipeAndChokeManifoldsValveState,
} from "../standpipe-and-choke-manifolds/standpipeAndChokeManifoldsConfig";
import {
  MANIFOLD_MINI_VALVE_MAP,
  MINI_VALVE_CLOSED_COLOR,
  MINI_VALVE_OPEN_COLOR,
  PIT_DEVIATION_ALARM_CONFIG,
  PRESSABLE_REMAINING_BUTTON_IDS,
  RETURN_FLOW_ALARM_CONFIG,
  STRIP_CHANNELS,
  SVG_BTN_CENTERS,
  TDS_MAX_Y,
  TDS_MIN_Y,
  TDS_MOVE_IDS,
  TDS_SPEED_PX_PER_SEC,
  type SurfaceGraphicsAlarmConfig,
  type SurfaceGraphicsCallbacks,
  type SurfaceGraphicsController,
  type SurfaceGraphicsRigMode,
} from "./surfaceGraphicsConfig";

const SVG_NS = "http://www.w3.org/2000/svg";
const XLINK_NS = "http://www.w3.org/1999/xlink";

interface SurfaceGraphicsMountRefs {
  canvas: HTMLElement;
  mount: HTMLElement;
  overlayLayer: HTMLElement;
}

interface LampHandle {
  set: (active: boolean) => void;
}

interface SwitchHandle {
  isInhibited: () => boolean;
}

interface AlarmBorderReset {
  ov: HTMLDivElement;
  reset: () => void;
}

interface CtrlState {
  on: boolean;
  step: number;
}

interface CtrlOptions {
  mainBtnId: string;
  overlay: HTMLDivElement;
  offLines: readonly string[];
  onLines: readonly string[];
  fmt: (step: number) => string;
  onChange?: (st: CtrlState) => void;
}

function byId(root: ParentNode, id: string): Element | null {
  return root.querySelector(`[id="${id}"]`);
}

function qIn(root: ParentNode | null, prefix: string): Element | null {
  if (!root) return null;
  return root.querySelector(`[id="${prefix}"]`) ?? root.querySelector(`[id^="${prefix}"]`);
}

function makeToggleSvgHtml(): string {
  return (
    '<svg viewBox="0 0 32 34" class="sw-svg">' +
    '<polygon points="16,3 28,10 28,24 16,31 4,24 4,10" fill="#9A9FA8" stroke="#222" stroke-width="1.2"/>' +
    '<circle cx="16" cy="17" r="7.5" fill="#464A52" stroke="#181A1F" stroke-width="1"/>' +
    '<circle cx="16" cy="17" r="4.5" fill="#181A1F"/>' +
    '<g class="sw-lever">' +
    '<line x1="16" y1="17" x2="16" y2="5" stroke="#D8DDE5" stroke-width="4.2" stroke-linecap="round"/>' +
    '<line x1="15.2" y1="16" x2="15.2" y2="6" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round"/>' +
    '<circle cx="16" cy="5.5" r="4.2" fill="url(#sw-tip-grad)" stroke="#222" stroke-width="0.9"/>' +
    "</g></svg>"
  );
}

function makeTicksSvg(count: number): string {
  let out = "";
  const step = count === 10 ? 36 : 60;
  for (let a = 0; a < 360; a += step) {
    const r = (a * Math.PI) / 180;
    const x1 = 56 + Math.sin(r) * 21;
    const y1 = 26 - Math.cos(r) * 21;
    const x2 = 56 + Math.sin(r) * 26;
    const y2 = 26 - Math.cos(r) * 26;
    out += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#fff" stroke-width="1.2"/>`;
  }
  return out;
}

export function mountSurfaceGraphicsConsole(
  refs: SurfaceGraphicsMountRefs,
  derrickBgUrl: string,
  callbacks?: SurfaceGraphicsCallbacks,
  initialRigMode: SurfaceGraphicsRigMode = "tds"
): SurfaceGraphicsController {
  const { canvas, mount, overlayLayer } = refs;
  const cleanups: Array<() => void> = [];
  const activeReleases: Array<() => void> = [];

  const on = <K extends keyof HTMLElementEventMap>(
    target: EventTarget,
    type: K | string,
    handler: EventListener,
    options?: AddEventListenerOptions
  ) => {
    target.addEventListener(type, handler, options);
    cleanups.push(() => target.removeEventListener(type, handler, options));
  };

  // Inject derrick background JPEG URL
  const derrickImg = byId(mount, "derrick_bg_img_el");
  if (derrickImg) {
    derrickImg.setAttribute("href", derrickBgUrl);
    derrickImg.setAttributeNS(XLINK_NS, "xlink:href", derrickBgUrl);
  }

  // Blur cleanup for all active presses / repeat timers / hoist loop
  const handleWindowBlur = () => {
    activeReleases.forEach((fn) => fn());
  };
  window.addEventListener("blur", handleWindowBlur);
  cleanups.push(() => window.removeEventListener("blur", handleWindowBlur));

  const attachSvgBevelPress = (el: Element | null) => {
    if (!(el instanceof SVGElement)) return;
    el.classList.add("interactive-btn");
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    const bg = qIn(el, "bg_default");
    const bgSvg = bg instanceof SVGElement ? bg : null;
    const contentEls = Array.from(el.children).filter(
      (c): c is SVGElement => c.tagName.toLowerCase() === "g" && c !== bg
    );
    const origFilter = el.getAttribute("filter");
    const center = SVG_BTN_CENTERS[el.id];

    const press = () => {
      el.classList.add("is-pressed");
      el.removeAttribute("filter");
      if (bgSvg) {
        if (center) {
          bgSvg.setAttribute("transform", `rotate(180 ${center[0]} ${center[1]})`);
        }
        bgSvg.style.filter = "brightness(0.92)";
      }
      contentEls.forEach((c) => c.setAttribute("transform", "translate(1 1)"));
    };

    const release = () => {
      el.classList.remove("is-pressed");
      if (origFilter) el.setAttribute("filter", origFilter);
      if (bgSvg) {
        bgSvg.removeAttribute("transform");
        bgSvg.style.filter = "";
      }
      contentEls.forEach((c) => c.removeAttribute("transform"));
    };

    activeReleases.push(release);
    on(el, "pointerdown", (e) => {
      e.preventDefault();
      press();
    });
    ["pointerup", "pointerleave", "pointercancel", "blur"].forEach((ev) => {
      on(el, ev, release);
    });
    on(el, "keydown", (e) => {
      const ke = e as KeyboardEvent;
      if ((ke.key === " " || ke.key === "Enter") && !ke.repeat) {
        ke.preventDefault();
        press();
      }
    });
    on(el, "keyup", (e) => {
      const ke = e as KeyboardEvent;
      if (ke.key === " " || ke.key === "Enter") {
        ke.preventDefault();
        release();
        el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      }
    });
  };

  const attachHtmlPress = (btn: HTMLElement | null) => {
    if (!btn) return;
    const press = () => btn.classList.add("is-pressed");
    const release = () => btn.classList.remove("is-pressed");
    activeReleases.push(release);
    on(btn, "pointerdown", press);
    ["pointerup", "pointerleave", "pointercancel", "blur"].forEach((ev) => {
      on(btn, ev, release);
    });
    on(btn, "keydown", (e) => {
      const ke = e as KeyboardEvent;
      if ((ke.key === " " || ke.key === "Enter") && !ke.repeat) press();
    });
    on(btn, "keyup", (e) => {
      const ke = e as KeyboardEvent;
      if (ke.key === " " || ke.key === "Enter") release();
    });
  };

  const getBtnBgRect = (g: Element): Element | null => {
    const bg = qIn(g, "bg_default");
    return (bg && bg.querySelector("path,rect")) ?? g.querySelector("path,rect");
  };

  const setSvgBtnColor = (g: Element | null, mode: "default" | "green" | "orange" | "yellow") => {
    if (!g) return;
    const bg = getBtnBgRect(g);
    if (!(bg instanceof SVGElement)) return;
    if (!bg.dataset.origFill) {
      bg.dataset.origFill = bg.getAttribute("fill") || "#C8C8C8";
    }
    const colors: Record<string, string> = {
      green: "#4EB849",
      orange: "#F58216",
      yellow: "#FFFF00",
    };
    bg.setAttribute("fill", colors[mode] ?? bg.dataset.origFill);
  };

  const setSvgBtnText = (g: Element | null, lines: readonly string[]) => {
    if (!g) return;
    const te = g.querySelector("text");
    if (!te) return;
    const ts = Array.from(te.querySelectorAll("tspan"));
    if (lines.length === 1) {
      if (ts[0]) {
        ts[0].textContent = lines[0];
        for (let i = 1; i < ts.length; i++) ts[i].textContent = "";
        if (ts[0].dataset.sy) ts[0].setAttribute("y", ts[0].dataset.sy);
        if (ts[0].dataset.sx) ts[0].setAttribute("x", ts[0].dataset.sx);
      } else {
        te.textContent = lines[0];
      }
    } else if (ts.length >= 2) {
      ts[0].textContent = lines[0];
      ts[0].setAttribute("x", "58.5");
      ts[0].setAttribute("text-anchor", "middle");
      ts[1].textContent = lines[1];
      ts[1].setAttribute("x", "58.5");
      ts[1].setAttribute("text-anchor", "middle");
    }
  };

  // Shared SVG gradients for lamp glow + toggle tip
  const mainSvg = mount.querySelector("svg");
  if (mainSvg) {
    const defs = mainSvg.querySelector("defs");
    if (defs) {
      const mkGrad = (
        id: string,
        cx: string,
        cy: string,
        r: string,
        stops: ReadonlyArray<readonly [string, string]>
      ) => {
        if (byId(defs, id)) return;
        const g = document.createElementNS(SVG_NS, "radialGradient");
        g.setAttribute("id", id);
        g.setAttribute("cx", cx);
        g.setAttribute("cy", cy);
        g.setAttribute("r", r);
        stops.forEach(([offset, color]) => {
          const st = document.createElementNS(SVG_NS, "stop");
          st.setAttribute("offset", offset);
          st.setAttribute("stop-color", color);
          g.appendChild(st);
        });
        defs.appendChild(g);
      };
      mkGrad("sg-lamp-on", "40%", "32%", "65%", [
        ["0%", "#FFE0D6"],
        ["32%", "#FF3A28"],
        ["78%", "#C40800"],
        ["100%", "#680000"],
      ]);
      mkGrad("sw-tip-grad", "35%", "30%", "70%", [
        ["0%", "#FFFFFF"],
        ["45%", "#BFC4CC"],
        ["100%", "#555961"],
      ]);
    }
  }

  // Clear overlayLayer before creating overlays
  overlayLayer.innerHTML = "";

  const makeOverlay = (
    id: string,
    x: number,
    y: number,
    w: number,
    h: number,
    cls: string,
    html: string
  ): HTMLDivElement => {
    const wrap = document.createElement("div");
    wrap.className = "popup-clip";
    wrap.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    const d = document.createElement("div");
    d.id = id;
    d.className = `popup-overlay ${cls}`;
    d.setAttribute("aria-hidden", "true");
    d.innerHTML = html;
    on(d, "click", (e) => e.stopPropagation());
    wrap.appendChild(d);
    overlayLayer.appendChild(wrap);
    return d;
  };

  const isOpen = (ov: HTMLDivElement) => ov.classList.contains("is-open");
  const setOpen = (ov: HTMLDivElement, open: boolean) => {
    ov.classList.toggle("is-open", open);
    ov.setAttribute("aria-hidden", open ? "false" : "true");
    if (ov.parentElement) ov.parentElement.style.zIndex = open ? "22" : "20";
  };

  // 1. Create all 7 overlays
  const buildCtrlOverlay = (
    id: string,
    title: string,
    offTxt: string,
    tickCount: number
  ): HTMLDivElement =>
    makeOverlay(
      id,
      72,
      513,
      392,
      62,
      "sg-blue-panel slide-up",
      `<div class="ctrl-left"><div class="ctrl-title">${title}</div><div class="ctrl-lcd"><span class="lcd-off">${offTxt}</span><span class="lcd-val" hidden></span></div></div>` +
        `<div class="ctrl-sw-wrap"><span class="sw-lbl">Off</span><button type="button" class="ctrl-sw" aria-label="Power">${makeToggleSvgHtml()}</button><span class="sw-lbl">On</span></div>` +
        `<div class="ctrl-knob-panel" title="Klik atau scroll untuk memutar knop (0–10)"><svg viewBox="0 0 112 52" class="knob-ticks">${makeTicksSvg(tickCount)}</svg><div class="knob-dial"><div class="knob-ptr"></div><span class="knob-num">0</span></div></div>` +
        `<button type="button" class="sg-btn ctrl-close">Close</button>`
    );

  const ovPump1 = buildCtrlOverlay("ov-pump1", "Pump 1 SPM", "PUMP OFF", 6);
  const ovPump2 = buildCtrlOverlay("ov-pump2", "Pump 2 SPM", "PUMP OFF", 6);
  const ovRotary = buildCtrlOverlay("ov-rotary", "Rotary Speed", "TDS OFF", 10);

  const ovTrip = makeOverlay(
    "ov-trip",
    72,
    186,
    390,
    112,
    "sg-blue-panel slide-down",
    '<div class="trip-col">' +
      '<button type="button" class="sg-btn trip-btn" data-pair="tf" data-k="a">Fill Open</button>' +
      '<button type="button" class="sg-btn trip-btn" data-pair="tp" data-k="a">Pump ON</button>' +
      '<button type="button" class="sg-btn trip-btn" data-pair="td" data-k="a">Dump<br>Open</button>' +
      '<button type="button" class="sg-btn trip-btn sg-btn-yellow" data-pair="tf" data-k="b">Fill Close</button>' +
      '<button type="button" class="sg-btn trip-btn sg-btn-yellow" data-pair="tp" data-k="b">Pump<br>OFF</button>' +
      '<button type="button" class="sg-btn trip-btn sg-btn-yellow" data-pair="td" data-k="b">Dump<br>Close</button>' +
      "</div>" +
      '<div class="trip-div"></div>' +
      '<div class="trip-col">' +
      '<button type="button" class="sg-btn trip-btn" data-pair="sf" data-k="a">Fill Open</button>' +
      '<button type="button" class="sg-btn trip-btn" data-pair="sp" data-k="a">Pump ON</button>' +
      '<button type="button" class="sg-btn trip-btn" data-pair="sd" data-k="a">Dump<br>Open</button>' +
      '<button type="button" class="sg-btn trip-btn sg-btn-yellow" data-pair="sf" data-k="b">Fill Close</button>' +
      '<button type="button" class="sg-btn trip-btn sg-btn-yellow" data-pair="sp" data-k="b">Pump<br>OFF</button>' +
      '<button type="button" class="sg-btn trip-btn sg-btn-yellow" data-pair="sd" data-k="b">Dump<br>Close</button>' +
      "</div>"
  );

  const buildAlarmOverlay = (id: string): HTMLDivElement =>
    makeOverlay(
      id,
      72,
      186,
      390,
      112,
      "alarm-box slide-down",
      '<div class="alarm-title">Set Alarm HIGH/LOW</div>' +
        '<button type="button" class="sg-btn alarm-btn btn-low">Low</button>' +
        '<div class="alarm-ind ind-low"></div>' +
        '<button type="button" class="sg-btn alarm-btn btn-plus">+</button>' +
        '<button type="button" class="sg-btn alarm-btn btn-ok">OK</button>' +
        '<button type="button" class="sg-btn alarm-btn btn-high">High</button>' +
        '<div class="alarm-ind ind-high"></div>' +
        '<button type="button" class="sg-btn alarm-btn btn-minus">-</button>'
    );

  const ovAlarmRf = buildAlarmOverlay("ov-alarm-rf");
  const ovAlarmPd = buildAlarmOverlay("ov-alarm-pd");

  const ovStrip = makeOverlay(
    "ov-strip",
    0,
    0,
    464,
    576,
    "sg-strip-panel slide-left",
    `<div class="strip-grid">${STRIP_CHANNELS.map(
      (c) =>
        `<button type="button" class="sg-btn strip-btn" id="${c.id}" data-t="${c.shortTitle}" data-u="${c.unit}" data-m="${c.maxLabel}">${c.label}</button>`
    ).join("")}</div>` +
      '<div class="strip-div"></div>' +
      '<div class="strip-foot"><button type="button" class="sg-btn strip-close">Close</button></div>'
  );

  const allOverlays = [ovPump1, ovPump2, ovRotary, ovTrip, ovAlarmRf, ovAlarmPd, ovStrip];
  const alarmBorderResets: AlarmBorderReset[] = [];
  const alarmZeroResets: Array<() => void> = [];
  const btnShowTrip = byId(mount, "btn_show_trip_strip");

  const setTripBtn = (active: boolean) => {
    if (!btnShowTrip) return;
    setSvgBtnColor(btnShowTrip, active ? "yellow" : "default");
    const t = btnShowTrip.querySelector("text tspan") ?? btnShowTrip.querySelector("text");
    if (t) {
      t.textContent = active ? "Hide Trip / Strip" : "Show Trip / Strip";
      t.setAttribute("x", "62.5");
      t.setAttribute("text-anchor", "middle");
    }
  };

  const closeAll = (except: HTMLDivElement | null) => {
    allOverlays.forEach((o) => {
      if (o !== except) setOpen(o, false);
    });
    alarmBorderResets.forEach((r) => {
      if (r.ov !== except) r.reset();
    });
    if (except !== ovTrip) setTripBtn(false);
  };

  on(canvas, "click", () => closeAll(null));

  // 2. Alarm lamps & Reset button
  const makeLamp = (id: string, cx: number, cy: number): LampHandle | null => {
    const el = byId(mount, id);
    if (!(el instanceof SVGElement)) return null;
    const g = document.createElementNS(SVG_NS, "circle");
    g.setAttribute("cx", String(cx));
    g.setAttribute("cy", String(cy));
    g.setAttribute("r", "12.5");
    g.setAttribute("fill", "url(#sg-lamp-on)");
    g.setAttribute("class", "alarm-lamp-glow");
    el.appendChild(g);
    el.dataset.alarm = "off";
    return {
      set: (active: boolean) => {
        g.classList.toggle("is-blinking", active);
        el.dataset.alarm = active ? "on" : "off";
      },
    };
  };

  const lL = makeLamp("lamp_alarm_left", 100, 20);
  const lR = makeLamp("lamp_alarm_right", 434, 20);

  const btnReset = byId(mount, "btn_reset_orange");
  const resetDome = byId(mount, "btn_reset_dome_default");
  let resetKeyTimer: number | null = null;
  if (btnReset instanceof SVGElement) {
    btnReset.classList.add("interactive-btn");
    btnReset.setAttribute("role", "button");
    btnReset.setAttribute("tabindex", "0");
    const pressDome = () => {
      if (resetDome) {
        resetDome.setAttribute(
          "transform",
          "translate(434 140) rotate(180) scale(0.95) translate(-434 -140)"
        );
      }
    };
    const releaseDome = () => {
      if (resetKeyTimer !== null) {
        window.clearTimeout(resetKeyTimer);
        resetKeyTimer = null;
      }
      if (resetDome) resetDome.removeAttribute("transform");
    };
    activeReleases.push(releaseDome);
    on(btnReset, "click", (e) => {
      e.stopPropagation();
      lL?.set(false);
      lR?.set(false);
      alarmZeroResets.forEach((fn) => fn());
      callbacks?.onReset?.();
    });
    on(btnReset, "pointerdown", (e) => {
      e.preventDefault();
      pressDome();
    });
    ["pointerup", "pointerleave", "pointercancel", "blur"].forEach((ev) => {
      on(btnReset, ev, releaseDome);
    });
    on(btnReset, "keydown", (e) => {
      const ke = e as KeyboardEvent;
      if (ke.key === " " || ke.key === "Enter") {
        ke.preventDefault();
        pressDome();
        if (resetKeyTimer !== null) window.clearTimeout(resetKeyTimer);
        resetKeyTimer = window.setTimeout(() => {
          resetKeyTimer = null;
          releaseDome();
          btnReset.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        }, 100);
      }
    });
  }

  const makeMainSwitch = (
    id: string,
    px: number,
    py: number,
    onToggle: (inhibited: boolean) => void
  ): SwitchHandle | null => {
    const el = byId(mount, id);
    if (!(el instanceof SVGElement)) return null;
    el.classList.add("interactive-btn");
    const lv = qIn(el, "switch_lever_off");
    const lvSvg = lv instanceof SVGElement ? lv : null;
    let inhibited = true;
    el.dataset.mode = "inhibit";
    if (lvSvg) {
      lvSvg.style.transformBox = "view-box";
      lvSvg.style.transformOrigin = `${px}px ${py}px`;
      lvSvg.style.transform = "scaleY(-1)";
      void lvSvg.getBoundingClientRect();
      lvSvg.style.transition = "transform 160ms cubic-bezier(.22,1,.36,1)";
    }
    on(el, "click", (e) => {
      e.stopPropagation();
      inhibited = !inhibited;
      if (lvSvg) lvSvg.style.transform = inhibited ? "scaleY(-1)" : "scaleY(1)";
      el.dataset.mode = inhibited ? "inhibit" : "alarm";
      onToggle(inhibited);
    });
    return { isInhibited: () => inhibited };
  };

  // 3. Independent Return Flow & Pit Deviation Alarm Popups + Sensor Logic
  const setupAlarm = (
    ov: HTMLDivElement,
    dialId: string,
    titleId: string,
    lamp: LampHandle | null,
    cfg: SurfaceGraphicsAlarmConfig
  ) => {
    const dial = byId(mount, dialId);
    if (!(dial instanceof SVGElement)) return;
    const hit = document.createElementNS(SVG_NS, "rect");
    hit.setAttribute("x", String(cfg.boxRect[0]));
    hit.setAttribute("y", String(cfg.boxRect[1]));
    hit.setAttribute("width", String(cfg.boxRect[2]));
    hit.setAttribute("height", String(cfg.boxRect[3]));
    hit.setAttribute("fill", "transparent");

    const nb = qIn(dial, "needle_blue");
    const nr = qIn(dial, "needle_red");
    const nk = qIn(dial, "needle_black");
    // Enforce exact paint order: Blue (bottom) -> Red (middle) -> Black (top)
    [nb, nr, nk].forEach((n) => {
      if (n) dial.appendChild(n);
    });
    dial.appendChild(hit);
    dial.classList.add("interactive-btn");

    const titleEl = byId(mount, titleId);
    if (titleEl) titleEl.classList.add("interactive-btn");

    const borderPath = Array.from(dial.querySelectorAll("path")).find(
      (p) => p.getAttribute("stroke") === "#D4DCF0"
    );
    const setBorder = (active: boolean) => {
      if (!borderPath) return;
      borderPath.setAttribute("stroke", active ? "#FFE84A" : "#D4DCF0");
      borderPath.setAttribute("stroke-width", active ? "2" : "1");
    };
    alarmBorderResets.push({ ov, reset: () => setBorder(false) });

    let sel: "low" | "high" = "low";
    let ld = cfg.zeroL;
    let hd = cfg.zeroH;
    let sw: SwitchHandle | null = null;
    const EPS = 0.5;

    [nb, nr].forEach((n) => {
      if (n instanceof SVGElement) {
        n.style.transformBox = "view-box";
        n.style.transformOrigin = `${cfg.pivotX}px ${cfg.pivotY}px`;
      }
    });
    if (nb instanceof SVGElement) nb.style.transform = `rotate(${ld}deg)`;
    if (nr instanceof SVGElement) nr.style.transform = `rotate(${hd}deg)`;
    void dial.getBoundingClientRect();
    [nb, nr].forEach((n) => {
      if (n instanceof SVGElement) {
        n.style.transition = "transform 220ms cubic-bezier(.22,1,.36,1)";
      }
    });

    const evalAlarm = () => {
      if (!lamp) return;
      if (sw && sw.isInhibited()) {
        lamp.set(false);
        return;
      }
      const lowAngle = cfg.blueBase + ld;
      const highAngle = cfg.redBase + hd;
      const breached = cfg.blackBase < lowAngle - EPS || cfg.blackBase > highAngle + EPS;
      lamp.set(breached);
    };

    sw = makeMainSwitch(cfg.swId, cfg.swPx, cfg.swPy, evalAlarm);

    const bL = ov.querySelector<HTMLButtonElement>(".btn-low");
    const bH = ov.querySelector<HTMLButtonElement>(".btn-high");
    const indLow = ov.querySelector<HTMLElement>(".ind-low");
    const indHigh = ov.querySelector<HTMLElement>(".ind-high");
    const bPlus = ov.querySelector<HTMLButtonElement>(".btn-plus");
    const bMinus = ov.querySelector<HTMLButtonElement>(".btn-minus");
    const bOk = ov.querySelector<HTMLButtonElement>(".btn-ok");

    const sync = () => {
      bL?.classList.toggle("is-selected", sel === "low");
      bH?.classList.toggle("is-selected", sel === "high");
      indLow?.classList.toggle("is-selected", sel === "low");
      indHigh?.classList.toggle("is-selected", sel === "high");
    };

    const apply = () => {
      if (nb instanceof SVGElement) nb.style.transform = `rotate(${ld}deg)`;
      if (nr instanceof SVGElement) nr.style.transform = `rotate(${hd}deg)`;
      evalAlarm();
    };

    const step = (delta: number) => {
      if (sel === "low") {
        ld = Math.max(cfg.minL, Math.min(cfg.maxL, ld + delta));
      } else {
        hd = Math.max(cfg.minH, Math.min(cfg.maxH, hd + delta));
      }
      apply();
    };

    alarmZeroResets.push(() => {
      ld = cfg.zeroL;
      hd = cfg.zeroH;
      apply();
    });

    const toggle = (e: Event) => {
      e.stopPropagation();
      const open = !isOpen(ov);
      closeAll(open ? ov : null);
      setOpen(ov, open);
      setBorder(open);
    };

    on(dial, "click", toggle);
    if (titleEl) on(titleEl, "click", toggle);
    if (bL) {
      on(bL, "click", () => {
        sel = "low";
        sync();
      });
    }
    if (bH) {
      on(bH, "click", () => {
        sel = "high";
        sync();
      });
    }

    const bindRepeat = (btn: HTMLButtonElement | null, delta: number) => {
      if (!btn) return;
      let timer: number | null = null;
      let iv: number | null = null;
      const stop = () => {
        if (timer !== null) {
          window.clearTimeout(timer);
          timer = null;
        }
        if (iv !== null) {
          window.clearInterval(iv);
          iv = null;
        }
      };
      activeReleases.push(stop);
      on(btn, "pointerdown", (e) => {
        const pe = e as PointerEvent;
        if (pe.button !== 0) return;
        stop();
        step(delta);
        timer = window.setTimeout(() => {
          iv = window.setInterval(() => step(delta), 90);
        }, 260);
      });
      ["pointerup", "pointerleave", "pointercancel", "blur"].forEach((ev) => {
        on(btn, ev, stop);
      });
      on(btn, "click", (e) => {
        const me = e as MouseEvent;
        if (me.detail === 0) step(delta);
      });
    };

    bindRepeat(bPlus, 5);
    bindRepeat(bMinus, -5);
    if (bOk) {
      on(bOk, "click", () => {
        setOpen(ov, false);
        setBorder(false);
      });
    }
    sync();
    evalAlarm();
  };

  setupAlarm(ovAlarmRf, "dial_return_flow", "title_return_flow_dial", lL, RETURN_FLOW_ALARM_CONFIG);
  setupAlarm(ovAlarmPd, "dial_pit_deviation", "title_pit_deviation_dial", lR, PIT_DEVIATION_ALARM_CONFIG);

  // 4. Auto Drill
  const btnAuto = byId(mount, "btn_auto_driller");
  if (btnAuto) {
    attachSvgBevelPress(btnAuto);
    let autoOn = false;
    on(btnAuto, "click", (e) => {
      e.stopPropagation();
      autoOn = !autoOn;
      setSvgBtnColor(btnAuto, autoOn ? "green" : "default");
      const t = btnAuto.querySelector("text tspan") ?? btnAuto.querySelector("text");
      if (t) t.textContent = autoOn ? "Auto Drill ON" : "Auto Drill OFF";
      callbacks?.onAutoDrillChange?.(autoOn);
    });
  }

  // 5. Show / Hide Trip / Strip
  if (btnShowTrip) {
    attachSvgBevelPress(btnShowTrip);
    on(btnShowTrip, "click", (e) => {
      e.stopPropagation();
      const open = !isOpen(ovTrip);
      closeAll(open ? ovTrip : null);
      setOpen(ovTrip, open);
      setTripBtn(open);
    });
  }
  ovTrip.querySelectorAll<HTMLButtonElement>(".trip-btn").forEach((btn) => {
    on(btn, "click", () => {
      const p = btn.dataset.pair;
      if (!p) return;
      ovTrip
        .querySelectorAll<HTMLButtonElement>(`.trip-btn[data-pair="${p}"]`)
        .forEach((b) => b.classList.remove("sg-btn-yellow"));
      btn.classList.add("sg-btn-yellow");
    });
  });

  // 6. Rotary/TDS, Pump 1 & Pump 2 Popups (3-state knob, 2-state LCD, 3-color main button)
  const setupCtrl = (opts: CtrlOptions) => {
    const mainBtn = byId(mount, opts.mainBtnId);
    const ov = opts.overlay;
    if (!mainBtn) return;
    attachSvgBevelPress(mainBtn);
    const offEl = ov.querySelector<HTMLElement>(".lcd-off");
    const valEl = ov.querySelector<HTMLElement>(".lcd-val");
    const swBtn = ov.querySelector<HTMLButtonElement>(".ctrl-sw");
    const swLv = ov.querySelector<SVGElement>(".sw-lever");
    const kPanel = ov.querySelector<HTMLElement>(".ctrl-knob-panel");
    const kDial = ov.querySelector<HTMLElement>(".knob-dial");
    const kNum = ov.querySelector<HTMLElement>(".knob-num");
    const closeBtn = ov.querySelector<HTMLButtonElement>(".ctrl-close");
    const st: CtrlState = { on: false, step: 0 };

    const render = () => {
      if (swLv) swLv.style.transform = st.on ? "scaleY(-1)" : "scaleY(1)";
      kDial?.classList.remove("is-orange", "is-green");
      if (!st.on) {
        if (offEl) offEl.hidden = false;
        if (valEl) valEl.hidden = true;
        if (kNum) kNum.textContent = "0";
        if (kDial) kDial.style.transform = "rotate(0deg)";
        setSvgBtnColor(mainBtn, "default");
        setSvgBtnText(mainBtn, opts.offLines);
      } else if (st.step === 0) {
        if (offEl) offEl.hidden = true;
        if (valEl) {
          valEl.hidden = false;
          valEl.textContent = opts.fmt(0);
        }
        kDial?.classList.add("is-orange");
        if (kNum) kNum.textContent = "0";
        if (kDial) kDial.style.transform = "rotate(0deg)";
        setSvgBtnColor(mainBtn, "orange");
        setSvgBtnText(mainBtn, opts.onLines);
      } else {
        if (offEl) offEl.hidden = true;
        if (valEl) {
          valEl.hidden = false;
          valEl.textContent = opts.fmt(st.step);
        }
        kDial?.classList.add("is-green");
        if (kNum) kNum.textContent = String(st.step);
        if (kDial) kDial.style.transform = `rotate(${st.step * 27}deg)`;
        setSvgBtnColor(mainBtn, "green");
        setSvgBtnText(mainBtn, opts.onLines);
      }
      opts.onChange?.(st);
    };

    on(mainBtn, "click", (e) => {
      e.stopPropagation();
      const open = !isOpen(ov);
      closeAll(open ? ov : null);
      setOpen(ov, open);
    });
    if (swBtn) {
      on(swBtn, "click", () => {
        st.on = !st.on;
        if (!st.on) st.step = 0;
        render();
      });
    }
    if (kPanel) {
      on(kPanel, "click", () => {
        if (!st.on) return;
        st.step = (st.step + 1) % 11;
        render();
      });
      on(
        kPanel,
        "wheel",
        (e) => {
          const we = e as WheelEvent;
          we.preventDefault();
          if (!st.on) return;
          st.step = Math.max(0, Math.min(10, st.step + (we.deltaY < 0 ? 1 : -1)));
          render();
        },
        { passive: false }
      );
    }
    if (closeBtn) {
      on(closeBtn, "click", () => setOpen(ov, false));
    }
    render();
  };

  const rotArrows = Array.from(mount.querySelectorAll<SVGElement>('[id="rotation_arrows"]'));
  const setRotArrows = (rotating: boolean) => {
    rotArrows.forEach((el) => {
      el.style.display = rotating ? "" : "none";
    });
  };

  setupCtrl({
    mainBtnId: "btn_rotary_tds_speed",
    overlay: ovRotary,
    offLines: ["Rotary/TDS Speed"],
    onLines: ["Rotary/TDS Speed"],
    fmt: (s) => `${s * 18} rpm`,
    onChange: (st) => {
      setRotArrows(st.on && st.step > 0);
      callbacks?.onRotaryRpmChange?.(st.on ? st.step * 18 : 0);
    },
  });
  setupCtrl({
    mainBtnId: "btn_pump1_control",
    overlay: ovPump1,
    offLines: ["Pump 1 Control -", "PUMP OFF"],
    onLines: ["Pump 1 Control -", "PUMP ON"],
    fmt: (s) => `${(s * 12).toFixed(2)} spm`,
    onChange: (st) => callbacks?.onPumpSpmChange?.(1, st.on ? st.step * 12 : 0),
  });
  setupCtrl({
    mainBtnId: "btn_pump2_control",
    overlay: ovPump2,
    offLines: ["Pump 2 Control -", "PUMP OFF"],
    onLines: ["Pump 2 Control -", "PUMP ON"],
    fmt: (s) => `${(s * 12).toFixed(2)} spm`,
    onChange: (st) => callbacks?.onPumpSpmChange?.(2, st.on ? st.step * 12 : 0),
  });

  // 7. Press feedback on remaining buttons + all HTML overlay buttons
  PRESSABLE_REMAINING_BUTTON_IDS.forEach((id) => attachSvgBevelPress(byId(mount, id)));
  overlayLayer.querySelectorAll<HTMLElement>(".sg-btn").forEach(attachHtmlPress);

  // 8. Rig Type Mode (driven solely by Instructor Rig Selection)
  const tdsG = byId(mount, "module_hoisting_tds");
  const kellyW = byId(mount, "module_hoisting_kelly_wrap");
  const bConn = byId(mount, "btn_connect_tds");
  let rig: SurfaceGraphicsRigMode = initialRigMode;

  const setRigMode = (next: SurfaceGraphicsRigMode) => {
    rig = next;
    if (tdsG instanceof SVGElement) tdsG.style.display = rig === "tds" ? "" : "none";
    if (kellyW instanceof SVGElement) kellyW.style.display = rig === "kelly" ? "" : "none";
    if (bConn) {
      const ts = bConn.querySelectorAll("text tspan");
      if (ts[0]) {
        ts[0].textContent =
          rig === "tds" ? "Connect / Disconnect TDS" : "Connect / Disconnect Kelly";
      }
    }
    callbacks?.onRigModeChange?.(rig);
  };
  setRigMode(initialRigMode);

  // 8b. Miniature Manifold Cards: live valve state sync + navigate to Standpipe & Choke Manifolds
  const setManifoldValves = (
    valves: Partial<Record<StandpipeAndChokeManifoldsValveId, StandpipeAndChokeManifoldsValveState>>
  ) => {
    (Object.keys(MANIFOLD_MINI_VALVE_MAP) as StandpipeAndChokeManifoldsValveId[]).forEach(
      (valveId) => {
        const state = valves[valveId];
        if (!state) return;
        const miniId = MANIFOLD_MINI_VALVE_MAP[valveId];
        const g = byId(mount, miniId);
        if (!(g instanceof SVGElement)) return;
        const color = state === "open" ? MINI_VALVE_OPEN_COLOR : MINI_VALVE_CLOSED_COLOR;
        g.dataset.state = state;

        g.querySelectorAll<SVGElement>(
          'g[id^="wheel_spokes"]:not([id^="wheel_spokes_outline"]) path'
        ).forEach((p) => {
          p.setAttribute("stroke", color);
        });
        g.querySelectorAll<SVGElement>('g[id^="wheel_ring"] path').forEach((p) => {
          p.setAttribute("stroke", color);
        });
        const hubPath = g.querySelector<SVGElement>('g[id^="wheel_hub"] path');
        if (hubPath) {
          hubPath.setAttribute("fill", color);
        }
      }
    );
  };

  ["card_choke_manifold", "card_standpipe_manifold"].forEach((cardId) => {
    const card = byId(mount, cardId);
    if (!(card instanceof SVGElement)) return;
    card.classList.add("interactive-btn");
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-label", "Open Standpipe and Choke Manifolds");
    on(card, "click", (e) => {
      e.stopPropagation();
      callbacks?.onOpenManifolds?.();
    });
    on(card, "keydown", (e) => {
      const ke = e as KeyboardEvent;
      if (ke.key === "Enter" || ke.key === " ") {
        ke.preventDefault();
        ke.stopPropagation();
        callbacks?.onOpenManifolds?.();
      }
    });
  });

  // 9. Teal Stripchart Channel Selector (464x576)
  let slot = 0;
  const openStrip = (s: number) => {
    slot = s;
    closeAll(ovStrip);
    setOpen(ovStrip, true);
  };
  ["chart_hook_load", "led_teal_hook_load"].forEach((id) => {
    const e = byId(mount, id);
    if (e) {
      e.classList.add("interactive-btn");
      on(e, "click", (ev) => {
        ev.stopPropagation();
        openStrip(0);
      });
    }
  });
  ["chart_wob", "led_teal_wob"].forEach((id) => {
    const e = byId(mount, id);
    if (e) {
      e.classList.add("interactive-btn");
      on(e, "click", (ev) => {
        ev.stopPropagation();
        openStrip(1);
      });
    }
  });
  ovStrip.querySelectorAll<HTMLButtonElement>(".strip-btn").forEach((b) => {
    on(b, "click", () => {
      const led = byId(mount, slot === 0 ? "led_teal_hook_load" : "led_teal_wob");
      const sm = byId(mount, slot === 0 ? "scale_hl_max" : "scale_wob_max");
      if (led) {
        const tx = led.querySelectorAll("text");
        if (tx[0]) (tx[0].querySelector("tspan") ?? tx[0]).textContent = b.dataset.t ?? "";
        if (tx[1]) (tx[1].querySelector("tspan") ?? tx[1]).textContent = b.dataset.u ?? "";
      }
      if (sm) (sm.querySelector("tspan") ?? sm).textContent = b.dataset.m ?? "";
      setOpen(ovStrip, false);
    });
  });
  const stripClose = ovStrip.querySelector<HTMLButtonElement>(".strip-close");
  if (stripClose) on(stripClose, "click", () => setOpen(ovStrip, false));

  // 10. Slow Hoist & Lower for TDS assembly (yellow_guide_rail stays stationary)
  if (tdsG instanceof SVGElement) {
    tdsG.setAttribute("clip-path", "url(#m_clip303)");
    const tdsMovers = TDS_MOVE_IDS.map((id) => byId(mount, id)).filter(
      (el): el is SVGElement => el instanceof SVGElement
    );
    tdsMovers.forEach((g) => {
      g.removeAttribute("clip-path");
      g.querySelectorAll("[clip-path]").forEach((el) => el.removeAttribute("clip-path"));
    });

    const dpAsm = byId(mount, "drillpipe_assembly");
    const dpBodyPath = mount.querySelector("#drillpipe_body path");
    if (dpBodyPath) {
      const dAttr = dpBodyPath.getAttribute("d") || "";
      dpBodyPath.setAttribute("d", dAttr.replace("L5.4 265L0 265Z", "L5.4 450L0 450Z"));
    }

    const tjLow = byId(mount, "tool_joint_lower");
    const tjLowSeam = byId(mount, "tool_joint_lower_seam");
    if (dpAsm && tjLow) {
      const extraG = document.createElementNS(SVG_NS, "g");
      extraG.setAttribute("transform", "translate(0 129.3)");
      const tjClone = tjLow.cloneNode(true) as Element;
      tjClone.removeAttribute("id");
      tjClone.removeAttribute("clip-path");
      extraG.appendChild(tjClone);
      if (tjLowSeam) {
        const sClone = tjLowSeam.cloneNode(true) as Element;
        sClone.removeAttribute("id");
        sClone.removeAttribute("clip-path");
        extraG.appendChild(sClone);
      }
      dpAsm.appendChild(extraG);
    }

    const cablesPath = mount.querySelector("#cables_lines path");
    let tdsDy = 0;
    let hoistDir = 0;
    let hoistRaf = 0;
    let lastTs = 0;

    const applyTdsPos = () => {
      const tr = `translate(0 ${tdsDy.toFixed(2)})`;
      tdsMovers.forEach((g) => g.setAttribute("transform", tr));
      if (cablesPath) {
        const cEnd = Math.max(0, 178 + tdsDy).toFixed(2);
        cablesPath.setAttribute(
          "d",
          `M0 0L0 ${cEnd}M4 0L4 ${cEnd}M8 0L8 ${cEnd}M12 0L12 ${cEnd}M16 0L16 ${cEnd}M20 0L20 ${cEnd}`
        );
      }
    };

    const hoistTick = (now: number) => {
      if (!hoistDir) {
        hoistRaf = 0;
        return;
      }
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      tdsDy = Math.max(
        TDS_MIN_Y,
        Math.min(TDS_MAX_Y, tdsDy + hoistDir * TDS_SPEED_PX_PER_SEC * dt)
      );
      applyTdsPos();
      if ((hoistDir < 0 && tdsDy <= TDS_MIN_Y) || (hoistDir > 0 && tdsDy >= TDS_MAX_Y)) {
        hoistDir = 0;
        hoistRaf = 0;
        return;
      }
      hoistRaf = window.requestAnimationFrame(hoistTick);
    };

    const stopHoist = () => {
      hoistDir = 0;
      if (hoistRaf) {
        window.cancelAnimationFrame(hoistRaf);
        hoistRaf = 0;
      }
    };

    const startHoist = (dir: number) => {
      if (rig !== "tds") return;
      if (hoistDir === dir && hoistRaf) return;
      hoistDir = dir;
      lastTs = performance.now();
      if (!hoistRaf) hoistRaf = window.requestAnimationFrame(hoistTick);
    };

    activeReleases.push(stopHoist);
    const bindHoist = (id: string, dir: number) => {
      const btn = byId(mount, id);
      if (!btn) return;
      on(btn, "pointerdown", (e) => {
        if ((e as PointerEvent).button === 0) startHoist(dir);
      });
      ["pointerup", "pointerleave", "pointercancel", "blur"].forEach((ev) => {
        on(btn, ev, stopHoist);
      });
      on(btn, "keydown", (e) => {
        const ke = e as KeyboardEvent;
        if ((ke.key === " " || ke.key === "Enter") && !ke.repeat) startHoist(dir);
      });
      on(btn, "keyup", (e) => {
        const ke = e as KeyboardEvent;
        if (ke.key === " " || ke.key === "Enter") stopHoist();
      });
    };

    bindHoist("btn_hoist", -1);
    bindHoist("btn_lower", 1);
  }

  // 11. Rotary Slips scale & instant Slips In / Slips Out toggle
  const slipsEl = byId(mount, "rotary_slips_2d");
  const btnSlips = byId(mount, "btn_slips_in");
  if (slipsEl instanceof SVGElement) {
    const derrickPanel = byId(mount, "panel_derrick_view");
    if (derrickPanel) {
      const clipWrap = document.createElementNS(SVG_NS, "g");
      clipWrap.setAttribute("id", "rotary_slips_clip_wrap");
      clipWrap.setAttribute("clip-path", "url(#m_clip303)");
      slipsEl.removeAttribute("clip-path");
      slipsEl.querySelectorAll("[clip-path]").forEach((el) => el.removeAttribute("clip-path"));
      clipWrap.appendChild(slipsEl);
      derrickPanel.appendChild(clipWrap);
    }
    slipsEl.style.transformBox = "view-box";
    slipsEl.style.transformOrigin = "661px 556px";
    let slipsIn = false;

    const applySlips = () => {
      slipsEl.style.transform = slipsIn
        ? "translate(70px,12.5px) scale(0.72)"
        : "translate(0px,0px) scale(0.72)";
      if (btnSlips) {
        const t = btnSlips.querySelector("text tspan") ?? btnSlips.querySelector("text");
        if (t) {
          t.textContent = slipsIn ? "Slips Out" : "Slips In";
          t.setAttribute("x", "36");
          t.setAttribute("text-anchor", "middle");
        }
      }
    };

    applySlips();
    if (btnSlips) {
      on(btnSlips, "click", (e) => {
        e.stopPropagation();
        slipsIn = !slipsIn;
        applySlips();
        callbacks?.onSlipsChange?.(slipsIn);
      });
    }
  }

  return {
    setRigMode,
    setManifoldValves,
    destroy: () => {
      activeReleases.forEach((fn) => fn());
      cleanups.forEach((fn) => fn());
      overlayLayer.innerHTML = "";
    },
  };
}
