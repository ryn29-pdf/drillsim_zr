import { useEffect, useRef } from "react";
import consoleSvgMarkup from "../../assets/choke-manifold/console-base.svg?raw";
import type { ChokeManifoldCallbacks } from "./chokeManifoldConfig";
import { mountChokeManifoldConsole } from "./chokeManifoldEngine";
import "./choke-manifold.css";

interface ChokeManifoldConsoleProps {
  callbacks?: ChokeManifoldCallbacks;
}

/** Student Choke Manifold console mounted inside a 16:9 zero-scroll container. */
export function ChokeManifoldConsole({ callbacks }: ChokeManifoldConsoleProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const callbacksRef = useRef<ChokeManifoldCallbacks | undefined>(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    stage.innerHTML = consoleSvgMarkup;
    const svgRoot = stage.querySelector("svg");
    if (!(svgRoot instanceof SVGSVGElement)) return;

    const controller = mountChokeManifoldConsole(svgRoot, {
      onValveChange: (id, state) => callbacksRef.current?.onValveChange?.(id, state),
    });

    return () => {
      controller.destroy();
      stage.innerHTML = "";
    };
  }, []);

  return (
    <div className="choke-manifold-fit w-full h-full flex items-center justify-center">
      <div
        ref={stageRef}
        aria-label="Choke Manifold Simulator Console"
        className="choke-manifold-stage relative rounded-xl overflow-hidden bg-[#E0E3E6] border border-neutral-800 shadow-[0_20px_56px_rgba(0,0,0,0.65)]"
      />
    </div>
  );
}
