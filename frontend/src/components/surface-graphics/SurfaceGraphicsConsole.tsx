import { useEffect, useRef } from "react";
import consoleSvgMarkup from "../../assets/surface-graphics/console-main.svg?raw";
import type { SurfaceGraphicsCallbacks } from "./surfaceGraphicsConfig";
import { mountSurfaceGraphicsConsole } from "./surfaceGraphicsEngine";
import "./surface-graphics.css";

interface SurfaceGraphicsConsoleProps {
  callbacks?: SurfaceGraphicsCallbacks;
}

/** Student Surface Graphics console mounted inside a 16:9 zero-scroll container. */
export function SurfaceGraphicsConsole({ callbacks }: SurfaceGraphicsConsoleProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const overlayLayerRef = useRef<HTMLDivElement | null>(null);
  const rigBadgeRef = useRef<HTMLButtonElement | null>(null);
  const callbacksRef = useRef<SurfaceGraphicsCallbacks | undefined>(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    const mount = mountRef.current;
    const overlayLayer = overlayLayerRef.current;
    if (!frame || !canvas || !mount || !overlayLayer) return;

    const updateScale = () => {
      const rect = frame.getBoundingClientRect();
      if (rect.width <= 0) return;
      const scale = rect.width / 1024;
      canvas.style.transform = `scale(${scale})`;
    };

    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(frame);

    mount.innerHTML = consoleSvgMarkup;

    const controller = mountSurfaceGraphicsConsole(
      {
        canvas,
        mount,
        overlayLayer,
        rigBadge: rigBadgeRef.current,
      },
      "/assets/surface-graphics/derrick-bg.jpg",
      {
        onRigModeChange: (mode) => callbacksRef.current?.onRigModeChange?.(mode),
        onRotaryRpmChange: (rpm) => callbacksRef.current?.onRotaryRpmChange?.(rpm),
        onPumpSpmChange: (pump, spm) => callbacksRef.current?.onPumpSpmChange?.(pump, spm),
        onSlipsChange: (slipsIn) => callbacksRef.current?.onSlipsChange?.(slipsIn),
        onAutoDrillChange: (on) => callbacksRef.current?.onAutoDrillChange?.(on),
        onReset: () => callbacksRef.current?.onReset?.(),
      }
    );

    return () => {
      ro.disconnect();
      controller.destroy();
      mount.innerHTML = "";
    };
  }, []);

  return (
    <div className="surface-graphics-fit w-full h-full flex items-center justify-center">
      <div
        ref={frameRef}
        aria-label="Surface Graphics Simulator Console"
        className="surface-graphics-stage relative rounded-xl overflow-hidden bg-[#223D96] border border-neutral-800 shadow-[0_20px_56px_rgba(0,0,0,0.65)]"
      >
        <div ref={canvasRef} className="surface-graphics-canvas">
          <div ref={mountRef} className="surface-graphics-mount" />
          <div ref={overlayLayerRef} className="surface-graphics-overlay-layer" />
          <button
            ref={rigBadgeRef}
            type="button"
            className="sg-rig-badge"
            title="Toggle Rig Type (TDS / Kelly)"
          >
            Rig: TDS
          </button>
        </div>
      </div>
    </div>
  );
}
