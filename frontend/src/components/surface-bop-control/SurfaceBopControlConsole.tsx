import { useEffect, useRef } from "react";
import consoleSvgMarkup from "../../assets/surface-bop-control/console-base.svg?raw";
import { scopeSvgDefs } from "../../utils/scopeSvgDefs";
import type { SurfaceBopControlCallbacks } from "./surfaceBopControlConfig";
import { mountSurfaceBopControlConsole } from "./surfaceBopControlEngine";
import "./surface-bop-control.css";

const SCOPED_CONSOLE_SVG = scopeSvgDefs(consoleSvgMarkup, "bop_");

interface SurfaceBopControlConsoleProps {
  callbacks?: SurfaceBopControlCallbacks;
}

/** Student Surface BOP Control console mounted inside a 16:9 zero-scroll container. */
export function SurfaceBopControlConsole({ callbacks }: SurfaceBopControlConsoleProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const callbacksRef = useRef<SurfaceBopControlCallbacks | undefined>(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    stage.innerHTML = SCOPED_CONSOLE_SVG;
    const svgRoot = stage.querySelector("svg");
    if (!(svgRoot instanceof SVGSVGElement)) return;

    const controller = mountSurfaceBopControlConsole(svgRoot, {
      onValveChange: (key, state) => callbacksRef.current?.onValveChange?.(key, state),
      onAccumulatorPumpChange: (on) => callbacksRef.current?.onAccumulatorPumpChange?.(on),
      onButtonPress: (id) => callbacksRef.current?.onButtonPress?.(id),
    });

    return () => {
      controller.destroy();
      stage.innerHTML = "";
    };
  }, []);

  return (
    <div className="surface-bop-control-fit w-full h-full flex items-center justify-center">
      <div
        ref={stageRef}
        aria-label="Surface BOP Control Simulator Console"
        className="surface-bop-control-stage relative rounded-xl overflow-hidden bg-[#CA3614] border border-neutral-800 shadow-[0_20px_56px_rgba(0,0,0,0.65)]"
      />
    </div>
  );
}
