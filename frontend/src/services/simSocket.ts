import { useCallback, useEffect, useRef, useState } from "react";
import { buildWsUrl } from "./api";

export type SurfaceBopControlValve =
  | "annular"
  | "upper_pipe_ram"
  | "lower_pipe_ram"
  | "blind_shear_ram"
  | "kill_valve"
  | "choke_valve";

export type AlarmLevel = "normal" | "warning" | "critical";

export interface TelemetryFrame {
  session_id: string;
  sim_time_sec: number;
  paused: boolean;

  bit_depth_ft: number;
  block_position_ft: number;
  hook_load_klbs: number;
  wob_klbs: number;
  rotary_rpm: number;

  pump1_spm: number;
  pump2_spm: number;
  total_flow_gpm: number;
  total_strokes: number;
  standpipe_pressure_psi: number;

  accumulator_psi: number;
  manifold_psi: number;
  annular_psi: number;
  charging: boolean;

  annular_closed: boolean;
  upper_ram_closed: boolean;
  lower_ram_closed: boolean;
  blind_ram_closed: boolean;
  kill_valve_open: boolean;
  choke_valve_open: boolean;
  well_shut_in: boolean;

  choke_opening_pct: number;
  remote_choke_active: boolean;
  casing_pressure_psi: number;
  drillpipe_pressure_psi: number;

  mud_weight_ppg: number;
  hydrostatic_psi: number;
  bottomhole_pressure_psi: number;
  formation_pressure_psi: number;
  pit_volume_bbl: number;
  pit_gain_bbl: number;
  kick_active: boolean;
  alarm_level: AlarmLevel;
  alarm_message: string;
}

export type SimCommand =
  | { type: "set_mud_pump_tank_line_up_spm"; payload: { pump: number; spm: number } }
  | { type: "set_surface_graphics"; payload: { hook_speed_ft_min: number; rotary_rpm: number } }
  | { type: "set_surface_bop_control_valve"; payload: { valve: SurfaceBopControlValve; closed: boolean } }
  | { type: "set_choke_opening"; payload: { percent: number } }
  | { type: "set_remote_choke_mode"; payload: { remote_active: boolean; opening_percent: number } }
  | { type: "recharge_accumulator" }
  | { type: "inject_kick"; payload: { intensity_psi: number } }
  | { type: "pause"; payload: { paused: boolean } }
  | { type: "reset" };

export type SocketStatus = "connecting" | "connected" | "disconnected" | "error";

export interface UseSimSessionResult {
  telemetry: TelemetryFrame | null;
  status: SocketStatus;
  error: string | null;
  sendCommand: (cmd: SimCommand) => void;
  reconnect: () => void;
}

export function useSimSession(sessionId: string | null): UseSimSessionResult {
  const [telemetry, setTelemetry] = useState<TelemetryFrame | null>(null);
  const [status, setStatus] = useState<SocketStatus>("connecting");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const activeSessionId = sessionId || "demo-session";
    const url = buildWsUrl(`/ws/sessions/${encodeURIComponent(activeSessionId)}`);

    setStatus("connecting");
    setError(null);

    const ws = new WebSocket(url);
    socketRef.current = ws;

    ws.onopen = () => {
      setStatus("connected");
      setError(null);
    };

    ws.onmessage = (event) => {
      try {
        const frame = JSON.parse(String(event.data)) as TelemetryFrame;
        setTelemetry(frame);
      } catch {
        // Ignore malformed frame
      }
    };

    ws.onerror = () => {
      setStatus("error");
      setError("WebSocket connection error. Verify Rust backend is running on port 3000.");
    };

    ws.onclose = () => {
      setStatus((prev) => (prev === "error" ? "error" : "disconnected"));
    };

    return () => {
      if (socketRef.current === ws) {
        socketRef.current = null;
      }
      ws.close();
    };
  }, [sessionId, attempt]);

  const sendCommand = useCallback((cmd: SimCommand) => {
    const ws = socketRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      setError("Simulator socket is not connected.");
      return;
    }
    ws.send(JSON.stringify(cmd));
  }, []);

  const reconnect = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  return { telemetry, status, error, sendCommand, reconnect };
}
