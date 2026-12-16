import { useEffect, useRef } from "react";
import consoleSvgMarkup from "../../assets/bop-screen/console-base.svg?raw";
import type { BopScreenCallbacks } from "./bopScreenConfig";
import { mountBopScreenConsole } from "./bopScreenEngine";
import "./bop-screen.css";

interface BopScreenConsoleProps {
  callbacks?: BopScreenCallbacks;
}

/** Student BOP Screen console mounted inside a 16:9 zero-scroll container. */
export function BopScreenConsole({ callbacks }: BopScreenConsoleProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const callbacksRef = useRef<BopScreenCallbacks | undefined>(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    stage.innerHTML = consoleSvgMarkup;
    const svgRoot = stage.querySelector("svg");
    if (!(svgRoot instanceof SVGSVGElement)) return;

    const controller = mountBopScreenConsole(svgRoot, {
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
    <div className="bop-screen-fit w-full h-full flex items-center justify-center">
      <div
        ref={stageRef}
        aria-label="BOP Screen Simulator Console"
        className="bop-screen-stage relative rounded-xl overflow-hidden bg-[#CA3614] border border-neutral-800 shadow-[0_20px_56px_rgba(0,0,0,0.65)]"
      />
    </div>
  );
}
