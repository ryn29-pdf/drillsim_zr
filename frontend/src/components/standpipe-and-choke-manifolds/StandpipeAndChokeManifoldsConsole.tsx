import { useEffect, useRef } from "react";
import consoleSvgMarkup from "../../assets/standpipe-and-choke-manifolds/console-base.svg?raw";
import { scopeSvgDefs } from "../../utils/scopeSvgDefs";
import type { StandpipeAndChokeManifoldsCallbacks } from "./standpipeAndChokeManifoldsConfig";
import { mountStandpipeAndChokeManifoldsConsole } from "./standpipeAndChokeManifoldsEngine";
import "./standpipe-and-choke-manifolds.css";

const SCOPED_CONSOLE_SVG = scopeSvgDefs(consoleSvgMarkup, "scm_", [
  "pipeH",
  "pipeV",
  "chokeLcdGlow",
]);

interface StandpipeAndChokeManifoldsConsoleProps {
  callbacks?: StandpipeAndChokeManifoldsCallbacks;
}

/** Student Standpipe and Choke Manifolds console mounted inside a 16:9 zero-scroll container. */
export function StandpipeAndChokeManifoldsConsole({
  callbacks,
}: StandpipeAndChokeManifoldsConsoleProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const callbacksRef = useRef<StandpipeAndChokeManifoldsCallbacks | undefined>(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    stage.innerHTML = SCOPED_CONSOLE_SVG;
    const svgRoot = stage.querySelector("svg");
    if (!(svgRoot instanceof SVGSVGElement)) return;

    const controller = mountStandpipeAndChokeManifoldsConsole(svgRoot, {
      onValveChange: (id, state) => callbacksRef.current?.onValveChange?.(id, state),
    });

    return () => {
      controller.destroy();
      stage.innerHTML = "";
    };
  }, []);

  return (
    <div className="standpipe-and-choke-manifolds-fit w-full h-full flex items-center justify-center">
      <div
        ref={stageRef}
        aria-label="Standpipe and Choke Manifolds Simulator Console"
        className="standpipe-and-choke-manifolds-stage relative rounded-xl overflow-hidden bg-[#E0E3E6] border border-neutral-800 shadow-[0_20px_56px_rgba(0,0,0,0.65)]"
      />
    </div>
  );
}
