import { useEffect, useRef } from "react";
import consoleSvgMarkup from "../../assets/super-choke/console-base.svg?raw";
import type { SuperChokeCallbacks } from "./superChokeConfig";
import { mountSuperChokeConsole } from "./superChokeEngine";
import "./super-choke.css";

interface SuperChokeConsoleProps {
  callbacks?: SuperChokeCallbacks;
}

export function SuperChokeConsole({ callbacks }: SuperChokeConsoleProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const callbacksRef = useRef<SuperChokeCallbacks | undefined>(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    stage.innerHTML = consoleSvgMarkup;
    const svgRoot = stage.querySelector("svg");
    if (!(svgRoot instanceof SVGSVGElement)) return;

    const controller = mountSuperChokeConsole(
      svgRoot,
      "/assets/super-choke/knob-dial.png",
      {
        onPumpSpmChange: (pump, spm) => callbacksRef.current?.onPumpSpmChange?.(pump, spm),
        onSwitchChange: (id, on) => callbacksRef.current?.onSwitchChange?.(id, on),
        onLeverChange: (angleDeg) => callbacksRef.current?.onLeverChange?.(angleDeg),
        onStrokesReset: () => callbacksRef.current?.onStrokesReset?.(),
      }
    );

    return () => {
      controller.destroy();
      stage.innerHTML = "";
    };
  }, []);

  return (
    <div className="w-full flex flex-col items-center">
      <div
        ref={stageRef}
        aria-label="Super Choke Simulator Console"
        className="super-choke-stage relative w-full max-w-[calc((100dvh-96px)*16/9)] aspect-[16/9] rounded-xl overflow-hidden bg-[#F7830C] border border-neutral-800 shadow-[0_20px_56px_rgba(0,0,0,0.65)]"
      />
    </div>
  );
}
