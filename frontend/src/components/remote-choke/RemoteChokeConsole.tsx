import { useEffect, useRef } from "react";
import consoleSvgMarkup from "../../assets/remote-choke/console-base.svg?raw";
import type { RemoteChokeCallbacks } from "./remoteChokeConfig";
import { mountRemoteChokeConsole } from "./remoteChokeEngine";
import "./remote-choke.css";

interface RemoteChokeConsoleProps {
  callbacks?: RemoteChokeCallbacks;
}

export function RemoteChokeConsole({ callbacks }: RemoteChokeConsoleProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const callbacksRef = useRef<RemoteChokeCallbacks | undefined>(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    stage.innerHTML = consoleSvgMarkup;
    const svgRoot = stage.querySelector("svg");
    if (!(svgRoot instanceof SVGSVGElement)) return;

    const controller = mountRemoteChokeConsole(
      svgRoot,
      "/assets/remote-choke/knob-dial.png",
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
    <div className="remote-choke-fit w-full h-full flex items-center justify-center">
      <div
        ref={stageRef}
        aria-label="Remote Choke Simulator Console"
        className="remote-choke-stage relative rounded-xl overflow-hidden bg-[#F7830C] border border-neutral-800 shadow-[0_20px_56px_rgba(0,0,0,0.65)]"
      />
    </div>
  );
}
