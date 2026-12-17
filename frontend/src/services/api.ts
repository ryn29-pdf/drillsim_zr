import type {
  ActivityRecord,
  AuthSession,
  StudentTokenRecord,
} from "./mockAuth";

export interface StoredAuth {
  authToken: string;
  simSessionId: string | null;
  session: AuthSession;
}

export interface ScenarioPreset {
  id: string;
  name: string;
  depthFt: string;
  mudWeightPpg: string;
  difficulty: string;
  enabled: boolean;
}

export interface CampusRecord {
  id: string;
  name: string;
  maxInstructors: number;
  instructorCount: number;
  address: string | null;
  phone: string | null;
  hasLogo: boolean;
}

export interface CampusInstructorRecord {
  id: string;
  username: string;
  displayName: string;
  active: boolean;
  createdAt: string;
}

const AUTH_STORAGE_KEY = "drillsim_zr_auth_v1";
const rawApiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "").trim();

export const API_BASE_URL = (rawApiBaseUrl || "http://127.0.0.1:3000").replace(/\/+$/, "");

export function buildWsUrl(path: string): string {
  const base = new URL(API_BASE_URL, window.location.origin);
  const protocol = base.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${base.host}${path}`;
}

export function loadStoredAuth(): StoredAuth | null {
  try {
    const raw = window.sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAuth>;
    if (
      typeof parsed.authToken === "string" &&
      parsed.session &&
      (parsed.session.role === "admin" ||
        parsed.session.role === "instructor" ||
        parsed.session.role === "student")
    ) {
      return {
        authToken: parsed.authToken,
        simSessionId: typeof parsed.simSessionId === "string" ? parsed.simSessionId : null,
        session: parsed.session,
      };
    }
  } catch {
    // Ignore storage read failures
  }
  return null;
}

export function saveStoredAuth(auth: StoredAuth): void {
  try {
    window.sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
  } catch {
    // Ignore storage write failures
  }
}

export function clearStoredAuth(): void {
  try {
    window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignore storage clear failures
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const stored = loadStoredAuth();
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }
  if (stored?.authToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${stored.authToken}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${url}`, { ...init, headers });
  } catch {
    throw new Error("Unable to reach the backend server. Ensure drillsim-backend is running.");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const errMsg =
      parsed && typeof parsed === "object" && "error" in parsed && typeof (parsed as { error: unknown }).error === "string"
        ? (parsed as { error: string }).error
        : `Request failed with status ${response.status}.`;
    throw new Error(errMsg);
  }

  return parsed as T;
}

export async function loginApi(username: string, password: string): Promise<StoredAuth> {
  const result = await requestJson<StoredAuth>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  saveStoredAuth(result);
  return result;
}

export async function loginStudentTokenApi(token: string): Promise<StoredAuth> {
  const result = await requestJson<StoredAuth>("/api/auth/student-token", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
  saveStoredAuth(result);
  return result;
}

export async function logoutApi(): Promise<void> {
  try {
    await requestJson<void>("/api/auth/logout", { method: "POST" });
  } catch {
    // Clear local session even if backend is unreachable
  } finally {
    clearStoredAuth();
  }
}

export function fetchTokensApi(): Promise<StudentTokenRecord[]> {
  return requestJson<StudentTokenRecord[]>("/api/tokens");
}

export function createTokenApi(
  groupLabel: string,
  allowedIp: string
): Promise<StudentTokenRecord> {
  return requestJson<StudentTokenRecord>("/api/tokens", {
    method: "POST",
    body: JSON.stringify({ groupLabel, allowedIp }),
  });
}

export function toggleTokenApi(id: string): Promise<StudentTokenRecord> {
  return requestJson<StudentTokenRecord>(`/api/tokens/${encodeURIComponent(id)}/toggle`, {
    method: "PATCH",
  });
}

export function updateTokenIpApi(id: string, allowedIp: string): Promise<StudentTokenRecord> {
  return requestJson<StudentTokenRecord>(`/api/tokens/${encodeURIComponent(id)}/ip`, {
    method: "PATCH",
    body: JSON.stringify({ allowedIp }),
  });
}

export function resetTokensApi(): Promise<StudentTokenRecord[]> {
  return requestJson<StudentTokenRecord[]>("/api/tokens/reset", {
    method: "POST",
  });
}

export function fetchCampusesApi(): Promise<CampusRecord[]> {
  return requestJson<CampusRecord[]>("/api/campuses");
}

export function fetchMyCampusApi(): Promise<CampusRecord> {
  return requestJson<CampusRecord>("/api/instructor/campus");
}

export function createCampusApi(payload: {
  name: string;
  maxInstructors: number;
  address?: string;
  phone?: string;
}): Promise<CampusRecord> {
  return requestJson<CampusRecord>("/api/campuses", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateCampusApi(
  id: string,
  payload: {
    name: string;
    maxInstructors: number;
    address: string | null;
    phone: string | null;
  }
): Promise<CampusRecord> {
  return requestJson<CampusRecord>(`/api/campuses/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function uploadCampusLogoApi(id: string, logoDataUrl: string): Promise<CampusRecord> {
  return requestJson<CampusRecord>(`/api/campuses/${encodeURIComponent(id)}/logo`, {
    method: "PUT",
    body: JSON.stringify({ logoDataUrl }),
  });
}

export function deleteCampusLogoApi(id: string): Promise<CampusRecord> {
  return requestJson<CampusRecord>(`/api/campuses/${encodeURIComponent(id)}/logo`, {
    method: "DELETE",
  });
}

export function getCampusLogoUrl(id: string): string {
  return `${API_BASE_URL}/api/campuses/${encodeURIComponent(id)}/logo`;
}

export function deleteCampusApi(id: string): Promise<void> {
  return requestJson<void>(`/api/campuses/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function fetchCampusInstructorsApi(campusId: string): Promise<CampusInstructorRecord[]> {
  return requestJson<CampusInstructorRecord[]>(
    `/api/campuses/${encodeURIComponent(campusId)}/instructors`
  );
}

export function createCampusInstructorApi(
  campusId: string,
  payload: { username: string; displayName?: string; password: string }
): Promise<CampusInstructorRecord> {
  return requestJson<CampusInstructorRecord>(
    `/api/campuses/${encodeURIComponent(campusId)}/instructors`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export function toggleCampusInstructorApi(
  campusId: string,
  userId: string
): Promise<CampusInstructorRecord> {
  return requestJson<CampusInstructorRecord>(
    `/api/campuses/${encodeURIComponent(campusId)}/instructors/${encodeURIComponent(userId)}/toggle`,
    { method: "PATCH" }
  );
}

export function unassignCampusInstructorApi(
  campusId: string,
  userId: string
): Promise<CampusInstructorRecord> {
  return requestJson<CampusInstructorRecord>(
    `/api/campuses/${encodeURIComponent(campusId)}/instructors/${encodeURIComponent(userId)}/unassign`,
    { method: "PATCH" }
  );
}

export function updateCampusInstructorApi(
  campusId: string,
  userId: string,
  payload: { username?: string; displayName?: string; password?: string }
): Promise<CampusInstructorRecord> {
  return requestJson<CampusInstructorRecord>(
    `/api/campuses/${encodeURIComponent(campusId)}/instructors/${encodeURIComponent(userId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
}

export function deleteCampusInstructorApi(campusId: string, userId: string): Promise<void> {
  return requestJson<void>(
    `/api/campuses/${encodeURIComponent(campusId)}/instructors/${encodeURIComponent(userId)}`,
    { method: "DELETE" }
  );
}

export function fetchUnassignedInstructorsApi(): Promise<CampusInstructorRecord[]> {
  return requestJson<CampusInstructorRecord[]>("/api/instructors/unassigned");
}

export function assignInstructorApi(
  campusId: string,
  userId: string
): Promise<CampusInstructorRecord> {
  return requestJson<CampusInstructorRecord>(
    `/api/campuses/${encodeURIComponent(campusId)}/instructors/assign`,
    {
      method: "POST",
      body: JSON.stringify({ userId }),
    }
  );
}

export function fetchScenariosApi(): Promise<ScenarioPreset[]> {
  return requestJson<ScenarioPreset[]>("/api/scenarios");
}

export function toggleScenarioApi(id: string): Promise<ScenarioPreset> {
  return requestJson<ScenarioPreset>(`/api/scenarios/${encodeURIComponent(id)}/toggle`, {
    method: "PATCH",
  });
}

export function fetchActivitiesApi(): Promise<ActivityRecord[]> {
  return requestJson<ActivityRecord[]>("/api/activities");
}

export function fetchExerciseConfigApi<T>(): Promise<T> {
  return requestJson<T>("/api/exercise-config");
}

export function saveExerciseConfigApi<T>(config: T): Promise<T> {
  return requestJson<T>("/api/exercise-config", {
    method: "PUT",
    body: JSON.stringify(config),
  });
}
