import { useEffect, useRef } from "react";
import activeSvgMarkup from "../../assets/mud-pump-tank-line-up/console-active.svg?raw";
import mainSvgMarkup from "../../assets/mud-pump-tank-line-up/console-main.svg?raw";
import reserveSvgMarkup from "../../assets/mud-pump-tank-line-up/console-reserve.svg?raw";
import type { MudPumpTankLineUpCallbacks } from "./mudPumpTankLineUpConfig";
import { mountMudPumpTankLineUpConsole } from "./mudPumpTankLineUpEngine";
import "./mud-pump-tank-line-up.css";

interface MudPumpTankLineUpConsoleProps {
  callbacks?: MudPumpTankLineUpCallbacks;
}

/** Student Mud Pump & Tank Line Up console mounted inside a 16:9 zero-scroll container. */
export function MudPumpTankLineUpConsole({ callbacks }: MudPumpTankLineUpConsoleProps) {
  const mainPaneRef = useRef<HTMLDivElement | null>(null);
  const activePaneRef = useRef<HTMLDivElement | null>(null);
  const reservePaneRef = useRef<HTMLDivElement | null>(null);
  const callbacksRef = useRef<MudPumpTankLineUpCallbacks | undefined>(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    const main = mainPaneRef.current;
    const active = activePaneRef.current;
    const reserve = reservePaneRef.current;
    if (!main || !active || !reserve) return;

    main.innerHTML = mainSvgMarkup;
    active.innerHTML = activeSvgMarkup;
    reserve.innerHTML = reserveSvgMarkup;

    const controller = mountMudPumpTankLineUpConsole(
      { main, active, reserve },
      {
        onScreenChange: (screen) => callbacksRef.current?.onScreenChange?.(screen),
        onValveChange: (id, state) => callbacksRef.current?.onValveChange?.(id, state),
        onTransferPumpChange: (on) => callbacksRef.current?.onTransferPumpChange?.(on),
        onAutoDensityChange: (on) => callbacksRef.current?.onAutoDensityChange?.(on),
      }
    );

    return () => {
      controller.destroy();
      main.innerHTML = "";
      active.innerHTML = "";
      reserve.innerHTML = "";
    };
  }, []);

  return (
    <div className="mud-pump-tank-line-up-fit w-full h-full flex items-center justify-center">
      <div
        aria-label="Mud Pump and Tank Line Up Simulator Console"
        className="mud-pump-tank-line-up-stage relative rounded-xl overflow-hidden bg-[#BFC2C6] border border-neutral-800 shadow-[0_20px_56px_rgba(0,0,0,0.65)]"
      >
        <div ref={mainPaneRef} className="mud-pump-pane" />
        <div ref={activePaneRef} className="mud-pump-pane" hidden />
        <div ref={reservePaneRef} className="mud-pump-pane" hidden />
      </div>
    </div>
  );
}
