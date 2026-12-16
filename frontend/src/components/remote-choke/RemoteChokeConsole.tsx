import { useEffect, useRef } from "react";
import consoleSvgMarkup from "../../assets/remote-choke-control-panel/console-base.svg?raw";
import type { RemoteChokeControlPanelCallbacks } from "./remoteChokeControlPanelConfig";
import { mountRemoteChokeControlPanel } from "./remoteChokeControlPanelEngine";
import "./remote-choke-control-panel.css";

interface RemoteChokeControlPanelProps {
  callbacks?: RemoteChokeControlPanelCallbacks;
}

export function RemoteChokeControlPanel({ callbacks }: RemoteChokeControlPanelProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const callbacksRef = useRef<RemoteChokeControlPanelCallbacks | undefined>(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    stage.innerHTML = consoleSvgMarkup;
    const svgRoot = stage.querySelector("svg");
    if (!(svgRoot instanceof SVGSVGElement)) return;

    const controller = mountRemoteChokeControlPanel(
      svgRoot,
      "/assets/remote-choke-control-panel/knob-dial.png",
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
    <div className="remote-choke-control-panel-fit w-full h-full flex items-center justify-center">
      <div
        ref={stageRef}
        aria-label="Remote Choke Control Panel"
        className="remote-choke-control-panel-stage relative rounded-xl overflow-hidden bg-[#F7830C] border border-neutral-800 shadow-[0_20px_56px_rgba(0,0,0,0.65)]"
      />
    </div>
  );
}
