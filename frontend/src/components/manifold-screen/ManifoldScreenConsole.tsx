import { useEffect, useRef } from "react";
import consoleSvgMarkup from "../../assets/manifold-screen/console-base.svg?raw";
import type { ManifoldScreenCallbacks } from "./manifoldScreenConfig";
import { mountManifoldScreenConsole } from "./manifoldScreenEngine";
import "./manifold-screen.css";

interface ManifoldScreenConsoleProps {
  callbacks?: ManifoldScreenCallbacks;
}

/** Student Manifold Screen console mounted inside a 16:9 zero-scroll container. */
export function ManifoldScreenConsole({ callbacks }: ManifoldScreenConsoleProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const callbacksRef = useRef<ManifoldScreenCallbacks | undefined>(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    stage.innerHTML = consoleSvgMarkup;
    const svgRoot = stage.querySelector("svg");
    if (!(svgRoot instanceof SVGSVGElement)) return;

    const controller = mountManifoldScreenConsole(svgRoot, {
      onValveChange: (id, state) => callbacksRef.current?.onValveChange?.(id, state),
    });

    return () => {
      controller.destroy();
      stage.innerHTML = "";
    };
  }, []);

  return (
    <div className="manifold-screen-fit w-full h-full flex items-center justify-center">
      <div
        ref={stageRef}
        aria-label="Manifold Screen Simulator Console"
        className="manifold-screen-stage relative rounded-xl overflow-hidden bg-[#E0E3E6] border border-neutral-800 shadow-[0_20px_56px_rgba(0,0,0,0.65)]"
      />
    </div>
  );
}
