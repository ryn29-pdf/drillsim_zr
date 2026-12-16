import { useEffect, useRef } from "react";
import consoleSvgMarkup from "../../assets/bop/console-base.svg?raw";
import type { BopCallbacks } from "./bopConfig";
import { mountBopConsole } from "./bopEngine";
import "./bop.css";

interface BopConsoleProps {
  callbacks?: BopCallbacks;
}

/** Student Blowout Preventer console mounted inside a 16:9 zero-scroll container. */
export function BopConsole({ callbacks }: BopConsoleProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const callbacksRef = useRef<BopCallbacks | undefined>(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    stage.innerHTML = consoleSvgMarkup;
    const svgRoot = stage.querySelector("svg");
    if (!(svgRoot instanceof SVGSVGElement)) return;

    const controller = mountBopConsole(svgRoot, {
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
    <div className="bop-fit w-full h-full flex items-center justify-center">
      <div
        ref={stageRef}
        aria-label="Blowout Preventer Simulator Console"
        className="bop-stage relative rounded-xl overflow-hidden bg-[#CA3614] border border-neutral-800 shadow-[0_20px_56px_rgba(0,0,0,0.65)]"
      />
    </div>
  );
}
