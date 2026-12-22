export type UserRole = "admin" | "instructor" | "student";

export interface AuthSession {
  role: UserRole;
  displayName: string;
  identifier: string;
  loggedInAt: string;
}

export interface StudentTokenRecord {
  code: string;
  campusId: string;
  campusName: string;
  studentNow: string | null;
  active: boolean;
  allowedIp: string;
  createdBy: string | null;
}

export type ActivityStatus = "Completed" | "In Progress" | "Needs Review";

export interface ActivityRecord {
  id: string;
  scenario: string;
  sessionId: string;
  traineeLabel: string;
  date: string;
  time: string;
  score: string;
  status: ActivityStatus;
}

export type DashboardPeriod = "week" | "month" | "quarter";
export type ChartMode = "monthly" | "yearly";

export interface ChartDatum {
  label: string;
  completed: number;
  passRate: number;
  dateRange: string;
  heightPct: number;
}

export interface KpiMetric {
  label: string;
  subtitle: string;
  value: string;
  delta: string;
  footerText: string;
  targetTab: "students" | "sessions" | "reports";
}

export interface KpiSnapshot {
  featured: KpiMetric;
  secondary: [KpiMetric, KpiMetric];
}

export const DEFAULT_TOKENS: StudentTokenRecord[] = [];

export const KPI_BY_PERIOD: Record<DashboardPeriod, KpiSnapshot> = {
  week: {
    featured: {
      label: "Active Students",
      subtitle: "Enrolled & training this week",
      value: "18",
      delta: "+6%",
      footerText: "See details",
      targetTab: "students",
    },
    secondary: [
      {
        label: "Completed Drills",
        subtitle: "Well control scenarios passed",
        value: "42",
        delta: "+5.1%",
        footerText: "View summary",
        targetTab: "sessions",
      },
      {
        label: "Pass Rate",
        subtitle: "Avg. blowout & kick control",
        value: "94.1%",
        delta: "+2.4%",
        footerText: "Analyze performance",
        targetTab: "reports",
      },
    ],
  },
  month: {
    featured: {
      label: "Active Students",
      subtitle: "Enrolled & training now",
      value: "24",
      delta: "+12%",
      footerText: "See details",
      targetTab: "students",
    },
    secondary: [
      {
        label: "Completed Drills",
        subtitle: "Well control scenarios passed",
        value: "148",
        delta: "+8.4%",
        footerText: "View summary",
        targetTab: "sessions",
      },
      {
        label: "Pass Rate",
        subtitle: "Avg. blowout & kick control",
        value: "92.4%",
        delta: "+3.2%",
        footerText: "Analyze performance",
        targetTab: "reports",
      },
    ],
  },
  quarter: {
    featured: {
      label: "Active Students",
      subtitle: "Quarter cohort capacity",
      value: "68",
      delta: "+19%",
      footerText: "See details",
      targetTab: "students",
    },
    secondary: [
      {
        label: "Completed Drills",
        subtitle: "Well control scenarios passed",
        value: "412",
        delta: "+14.2%",
        footerText: "View summary",
        targetTab: "sessions",
      },
      {
        label: "Pass Rate",
        subtitle: "Avg. blowout & kick control",
        value: "91.8%",
        delta: "+4.6%",
        footerText: "Analyze performance",
        targetTab: "reports",
      },
    ],
  },
};

export const CHART_TOTALS: Record<ChartMode, string> = {
  monthly: "312 Sessions",
  yearly: "2,840 Sessions",
};

export const CHART_DATA: Record<ChartMode, ChartDatum[]> = {
  monthly: [
    { label: "Jan", completed: 38, passRate: 89, dateRange: "Jan 2026", heightPct: 58 },
    { label: "Feb", completed: 34, passRate: 88, dateRange: "Feb 2026", heightPct: 52 },
    { label: "Mar", completed: 54, passRate: 94, dateRange: "Mar 2026", heightPct: 84 },
    { label: "Apr", completed: 41, passRate: 91, dateRange: "Apr 2026", heightPct: 62 },
    { label: "May", completed: 49, passRate: 93, dateRange: "May 2026", heightPct: 74 },
    { label: "Jun", completed: 29, passRate: 87, dateRange: "Jun 2026", heightPct: 45 },
    { label: "Jul", completed: 67, passRate: 96, dateRange: "Jul 2026", heightPct: 92 },
  ],
  yearly: [
    { label: "2020", completed: 280, passRate: 84, dateRange: "FY 2020", heightPct: 48 },
    { label: "2021", completed: 340, passRate: 86, dateRange: "FY 2021", heightPct: 58 },
    { label: "2022", completed: 395, passRate: 88, dateRange: "FY 2022", heightPct: 66 },
    { label: "2023", completed: 430, passRate: 90, dateRange: "FY 2023", heightPct: 72 },
    { label: "2024", completed: 465, passRate: 91, dateRange: "FY 2024", heightPct: 80 },
    { label: "2025", completed: 520, passRate: 94, dateRange: "FY 2025", heightPct: 90 },
    { label: "2026", completed: 410, passRate: 93, dateRange: "YTD 2026", heightPct: 70 },
  ],
};

export const DEFAULT_ACTIVITIES: ActivityRecord[] = [];

const SESSION_KEY = "drillsim_zr_mock_session_v1";
const TOKENS_KEY = "drillsim_zr_mock_tokens_v1";

export function loadSession(): AuthSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (
      (parsed.role === "admin" || parsed.role === "instructor" || parsed.role === "student") &&
      typeof parsed.displayName === "string" &&
      typeof parsed.identifier === "string"
    ) {
      return {
        role: parsed.role,
        displayName: parsed.displayName,
        identifier: parsed.identifier,
        loggedInAt: parsed.loggedInAt || new Date().toISOString(),
      };
    }
  } catch {
    // Ignore storage read failures
  }
  return null;
}

export function saveSession(session: AuthSession): void {
  try {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage write failures
  }
}

export function clearSession(): void {
  try {
    window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage clear failures
  }
}

export function loadTokens(): StudentTokenRecord[] {
  try {
    const raw = window.sessionStorage.getItem(TOKENS_KEY);
    if (!raw) return DEFAULT_TOKENS;
    const parsed = JSON.parse(raw) as StudentTokenRecord[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((item) => ({
        code: typeof item.code === "string" ? item.code : "",
        campusId: typeof item.campusId === "string" ? item.campusId : "",
        campusName: typeof item.campusName === "string" ? item.campusName : "",
        studentNow: typeof item.studentNow === "string" ? item.studentNow : null,
        active: Boolean(item.active),
        allowedIp: typeof item.allowedIp === "string" ? item.allowedIp : "127.0.0.1",
        createdBy: typeof item.createdBy === "string" ? item.createdBy : null,
      }));
    }
  } catch {
    // Ignore storage read failures
  }
  return DEFAULT_TOKENS;
}

export function saveTokens(tokens: StudentTokenRecord[]): void {
  try {
    window.sessionStorage.setItem(TOKENS_KEY, JSON.stringify(tokens));
  } catch {
    // Ignore storage write failures
  }
}

export function resetTokens(): StudentTokenRecord[] {
  saveTokens(DEFAULT_TOKENS);
  return DEFAULT_TOKENS;
}

/** Mock instructor login; later swaps directly for POST /api/auth/login on Rust Axum. */
export function loginInstructorMock(username: string, _password: string): AuthSession {
  const clean = username.trim() || "Instructor";
  const session: AuthSession = {
    role: "instructor",
    displayName: clean,
    identifier: clean,
    loggedInAt: new Date().toISOString(),
  };
  saveSession(session);
  return session;
}

/** Mock student token verification; later swaps directly for POST /api/auth/student-token on Rust Axum. */
export function loginStudentMock(token: string): AuthSession {
  const cleanToken = token.trim().toUpperCase();
  const session: AuthSession = {
    role: "student",
    displayName: "Student Session",
    identifier: cleanToken,
    loggedInAt: new Date().toISOString(),
  };
  saveSession(session);
  return session;
}

export function generateTokenCode(prefix: string): string {
  const cleaned = prefix
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 4);
  const tag = cleaned || "RIG";
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `DSZR-2026-${tag}${String(suffix).slice(0, 2)}`;
}
