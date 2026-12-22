import { useEffect, useMemo, useRef, useState } from "react";
import { CampusesPanel } from "../components/CampusesPanel";
import { CampusProfileCard } from "../components/CampusProfileCard";
import { CreateTokenModal } from "../components/CreateTokenModal";
import { EditTokenIpModal } from "../components/EditTokenIpModal";
import { ExerciseConfigPanel } from "../components/ExerciseConfigPanel";
import { FeedbackModal } from "../components/FeedbackModal";
import { SimulatorHomeCard } from "../components/SimulatorHomeCard";
import {
  CHART_DATA,
  CHART_TOTALS,
  DEFAULT_ACTIVITIES,
  KPI_BY_PERIOD,
  loadTokens,
  saveTokens,
  type ActivityRecord,
  type ActivityStatus,
  type AuthSession,
  type ChartMode,
  type DashboardPeriod,
  type StudentTokenRecord,
} from "../services/mockAuth";
import {
  createTokenApi,
  doneTokenApi,
  fetchActivitiesApi,
  fetchCampusesApi,
  fetchMyCampusApi,
  fetchScenariosApi,
  fetchTokensApi,
  resetTokensApi,
  toggleScenarioApi,
  toggleTokenApi,
  updateTokenIpApi,
  type CampusRecord,
  type ScenarioPreset,
} from "../services/api";

type NavTabId =
  | "home"
  | "dashboard"
  | "exercise-config"
  | "students"
  | "campuses"
  | "scenarios"
  | "tokens"
  | "sessions"
  | "reports"
  | "settings";

interface NavItem {
  id: NavTabId;
  label: string;
  group: "primary" | "management";
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: "home", label: "Home", group: "primary" },
  { id: "dashboard", label: "Dashboard", group: "primary" },
  { id: "exercise-config", label: "Exercise Config", group: "primary" },
  { id: "students", label: "Students", group: "primary" },
  { id: "campuses", label: "Campuses", group: "primary", adminOnly: true },
  { id: "scenarios", label: "Scenarios", group: "primary" },
  { id: "tokens", label: "Access Tokens", group: "primary" },
  { id: "sessions", label: "Sessions", group: "management" },
  { id: "reports", label: "Reports", group: "management" },
  { id: "settings", label: "Settings", group: "management" },
];

const DEFAULT_SCENARIOS: ScenarioPreset[] = [
  {
    id: "sc-1",
    name: "Kick Detection Drill",
    depthFt: "8,400 ft",
    mudWeightPpg: "10.2 ppg",
    difficulty: "Standard",
    enabled: true,
  },
  {
    id: "sc-2",
    name: "BOP Shut-In Procedure",
    depthFt: "10,150 ft",
    mudWeightPpg: "11.4 ppg",
    difficulty: "Intermediate",
    enabled: true,
  },
  {
    id: "sc-3",
    name: "Wait & Weight Method",
    depthFt: "12,300 ft",
    mudWeightPpg: "12.8 ppg",
    difficulty: "Advanced",
    enabled: true,
  },
  {
    id: "sc-4",
    name: "Driller's Method Lab",
    depthFt: "9,600 ft",
    mudWeightPpg: "10.8 ppg",
    difficulty: "Standard",
    enabled: false,
  },
];

interface InstructorDashboardPageProps {
  session: AuthSession;
  onLogout: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "IN";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getStatusClass(status: ActivityStatus): string {
  if (status === "Completed") return "dash-status--ok";
  if (status === "In Progress") return "dash-status--warn";
  return "dash-status--alert";
}

function renderNavIcon(id: NavTabId) {
  switch (id) {
    case "home":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      );
    case "dashboard":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "exercise-config":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="4" y1="21" x2="4" y2="14" />
          <line x1="4" y1="10" x2="4" y2="3" />
          <line x1="12" y1="21" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12" y2="3" />
          <line x1="20" y1="21" x2="20" y2="16" />
          <line x1="20" y1="12" x2="20" y2="3" />
          <line x1="1" y1="14" x2="7" y2="14" />
          <line x1="9" y1="8" x2="15" y2="8" />
          <line x1="17" y1="16" x2="23" y2="16" />
        </svg>
      );
    case "students":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "campuses":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 21h18" />
          <path d="M5 21V7l7-4 7 4v14" />
          <path d="M9 21v-6h6v6" />
          <path d="M9 10h.01" />
          <path d="M15 10h.01" />
        </svg>
      );
    case "scenarios":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 17 12 22 22 17" />
          <polyline points="2 12 12 17 22 12" />
        </svg>
      );
    case "tokens":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
        </svg>
      );
    case "sessions":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      );
    case "reports":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
      );
    case "settings":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
  }
}

function getTabOrder(id: NavTabId): number {
  return NAV_ITEMS.findIndex((item) => item.id === id);
}

/** Instructor management dashboard modeled after the Fintrixity dark-orange bento UI. */
export function InstructorDashboardPage({ session, onLogout }: InstructorDashboardPageProps) {
  const isAdmin = session.role === "admin";
  const isInstructor = session.role === "instructor";

  const [activeTab, setActiveTab] = useState<NavTabId>("home");
  const [transitionDir, setTransitionDir] = useState<"forward" | "backward">("forward");
  const [tabHistory, setTabHistory] = useState<NavTabId[]>(["home"]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarQuery, setSidebarQuery] = useState("");
  const [period, setPeriod] = useState<DashboardPeriod>("month");
  const [chartMode, setChartMode] = useState<ChartMode>("monthly");
  const [selectedBarIndex, setSelectedBarIndex] = useState(2);

  const [tokens, setTokens] = useState<StudentTokenRecord[]>(() => loadTokens());
  const [copiedTokenId, setCopiedTokenId] = useState<string | null>(null);
  const [createTokenOpen, setCreateTokenOpen] = useState(false);
  const [campusesForToken, setCampusesForToken] = useState<CampusRecord[]>([]);
  const [editingToken, setEditingToken] = useState<StudentTokenRecord | null>(null);
  const [doneBusyCode, setDoneBusyCode] = useState<string | null>(null);

  const [myCampus, setMyCampus] = useState<CampusRecord | null>(null);
  const [myCampusLoading, setMyCampusLoading] = useState(isInstructor);
  const [myCampusError, setMyCampusError] = useState("");

  const [activitySearch, setActivitySearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | ActivityStatus>("All");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activities, setActivities] = useState<ActivityRecord[]>(DEFAULT_ACTIVITIES);

  const [scenarios, setScenarios] = useState<ScenarioPreset[]>(DEFAULT_SCENARIOS);
  const [rigEnv, setRigEnv] = useState<"onshore" | "offshore">("onshore");
  const [notifOpen, setNotifOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<{ title: string; message: string } | null>(null);

  const sidebarSearchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchTokensApi(), fetchScenariosApi(), fetchActivitiesApi()])
      .then(([remoteTokens, remoteScenarios, remoteActivities]) => {
        if (cancelled) return;
        setTokens(remoteTokens);
        saveTokens(remoteTokens);
        setScenarios(remoteScenarios);
        if (remoteActivities.length > 0) {
          setActivities(remoteActivities);
        }
      })
      .catch(() => {
        // Keep local defaults if backend is temporarily unreachable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        sidebarSearchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  function navigateTab(nextTab: NavTabId) {
    setSidebarOpen(false);
    setNotifOpen(false);
    if (nextTab === activeTab) return;
    setTransitionDir(getTabOrder(nextTab) >= getTabOrder(activeTab) ? "forward" : "backward");
    const nextHistory = [...tabHistory.slice(0, historyIndex + 1), nextTab];
    setTabHistory(nextHistory);
    setHistoryIndex(nextHistory.length - 1);
    setActiveTab(nextTab);
  }

  function stepHistory(delta: -1 | 1) {
    const nextIndex = historyIndex + delta;
    if (nextIndex < 0 || nextIndex >= tabHistory.length) return;
    setTransitionDir(delta > 0 ? "forward" : "backward");
    setHistoryIndex(nextIndex);
    setActiveTab(tabHistory[nextIndex]);
  }

  async function refreshMyCampus() {
    if (!isInstructor) return;
    setMyCampusLoading(true);
    setMyCampusError("");
    try {
      const campus = await fetchMyCampusApi();
      setMyCampus(campus);
    } catch (err) {
      setMyCampusError(
        err instanceof Error ? err.message : "Unable to load campus profile."
      );
    } finally {
      setMyCampusLoading(false);
    }
  }

  useEffect(() => {
    if (!isInstructor) return;
    let cancelled = false;
    setMyCampusLoading(true);
    setMyCampusError("");
    fetchMyCampusApi()
      .then((campus) => {
        if (!cancelled) {
          setMyCampus(campus);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setMyCampusError(
            err instanceof Error ? err.message : "Unable to load campus profile."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setMyCampusLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isInstructor]);

  async function handleResetData() {
    setPeriod("month");
    setChartMode("monthly");
    setSelectedBarIndex(2);
    setSidebarQuery("");
    setActivitySearch("");
    setStatusFilter("All");
    setSelectedIds([]);
    setScenarios(DEFAULT_SCENARIOS);
    setRigEnv("onshore");
    if (!isAdmin) return;
    try {
      const freshTokens = await resetTokensApi();
      setTokens(freshTokens);
      saveTokens(freshTokens);
    } catch (err) {
      setInfoModal({
        title: "Reset Failed",
        message: err instanceof Error ? err.message : "Could not reset tokens in MariaDB.",
      });
    }
  }

  async function handleToggleTokenStatus(code: string) {
    try {
      const updated = await toggleTokenApi(code);
      setTokens((prev) => {
        const next = prev.map((item) => (item.code === code ? updated : item));
        saveTokens(next);
        return next;
      });
    } catch (err) {
      setInfoModal({
        title: "Update Failed",
        message: err instanceof Error ? err.message : "Unable to update token status.",
      });
    }
  }

  function handleCopyToken(token: StudentTokenRecord) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(token.code).catch(() => {});
    }
    setCopiedTokenId(token.code);
    window.setTimeout(() => {
      setCopiedTokenId((current) => (current === token.code ? null : current));
    }, 1500);
  }

  async function openCreateTokenModal() {
    if (!isAdmin) return;
    try {
      const campuses = await fetchCampusesApi();
      setCampusesForToken(campuses);
      setCreateTokenOpen(true);
    } catch (err) {
      setInfoModal({
        title: "Unable to Load Campuses",
        message: err instanceof Error ? err.message : "Unable to load campuses.",
      });
    }
  }

  async function handleCreateToken(campusId: string, allowedIp: string): Promise<string | null> {
    try {
      const newRecord = await createTokenApi(campusId, allowedIp);
      setTokens((prev) => {
        const updated = [newRecord, ...prev];
        saveTokens(updated);
        return updated;
      });
      setCreateTokenOpen(false);
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : "Unable to create access token.";
    }
  }

  async function handleUpdateTokenIp(code: string, allowedIp: string): Promise<string | null> {
    try {
      const updated = await updateTokenIpApi(code, allowedIp);
      setTokens((prev) => {
        const next = prev.map((item) => (item.code === code ? updated : item));
        saveTokens(next);
        return next;
      });
      setEditingToken(null);
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : "Unable to update allowed IP.";
    }
  }

  async function handleDoneToken(code: string) {
    if (doneBusyCode) return;
    setDoneBusyCode(code);
    try {
      const updated = await doneTokenApi(code);
      setTokens((prev) => {
        const next = prev.map((item) => (item.code === code ? updated : item));
        saveTokens(next);
        return next;
      });
      try {
        const freshActivities = await fetchActivitiesApi();
        if (freshActivities.length > 0) {
          setActivities(freshActivities);
        }
      } catch {
        // Keep current activities if refresh fails
      }
    } catch (err) {
      setInfoModal({
        title: "Finish Session Failed",
        message: err instanceof Error ? err.message : "Unable to finish the session.",
      });
    } finally {
      setDoneBusyCode(null);
    }
  }

  function handleChartModeChange(mode: ChartMode) {
    setChartMode(mode);
    setSelectedBarIndex(mode === "monthly" ? 2 : 5);
  }

  async function handleToggleScenario(id: string) {
    try {
      const updated = await toggleScenarioApi(id);
      setScenarios((prev) => prev.map((sc) => (sc.id === id ? updated : sc)));
    } catch (err) {
      setInfoModal({
        title: "Scenario Update Failed",
        message: err instanceof Error ? err.message : "Unable to update scenario status.",
      });
    }
  }

  const normalizedSidebarQuery = sidebarQuery.trim().toLowerCase();
  const roleVisibleNavItems = useMemo(
    () => NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin),
    [isAdmin]
  );
  const visibleNavItems = useMemo(() => {
    if (!normalizedSidebarQuery) return roleVisibleNavItems;
    return roleVisibleNavItems.filter((item) =>
      item.label.toLowerCase().includes(normalizedSidebarQuery)
    );
  }, [normalizedSidebarQuery, roleVisibleNavItems]);

  const primaryNav = visibleNavItems.filter((item) => item.group === "primary");
  const managementNav = visibleNavItems.filter((item) => item.group === "management");

  const filteredActivities = useMemo(() => {
    const combinedQuery = (activitySearch || sidebarQuery).trim().toLowerCase();
    return activities.filter((act) => {
      if (statusFilter !== "All" && act.status !== statusFilter) return false;
      if (!combinedQuery) return true;
      return (
        act.scenario.toLowerCase().includes(combinedQuery) ||
        act.sessionId.toLowerCase().includes(combinedQuery) ||
        act.traineeLabel.toLowerCase().includes(combinedQuery)
      );
    });
  }, [activities, activitySearch, sidebarQuery, statusFilter]);

  const kpi = KPI_BY_PERIOD[period];
  const chartBars = CHART_DATA[chartMode];
  const activeBar = chartBars[selectedBarIndex] || chartBars[0];
  const yAxisTicks = chartMode === "monthly" ? [70, 50, 35, 20, 0] : [600, 450, 300, 150, 0];
  const activeTabLabel = NAV_ITEMS.find((item) => item.id === activeTab)?.label || "Home";

  useEffect(() => {
    document.title = `${activeTabLabel} | DrillSim-ZR v.1.0`;
  }, [activeTabLabel]);
  const allFilteredSelected =
    filteredActivities.length > 0 &&
    filteredActivities.every((act) => selectedIds.includes(act.id));

  function toggleAllActivities() {
    if (allFilteredSelected) {
      setSelectedIds([]);
      return;
    }
    setSelectedIds(filteredActivities.map((act) => act.id));
  }

  function toggleOneActivity(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function renderTokenGrid(items: StudentTokenRecord[]) {
    return (
      <div className="dash-tokens-grid">
        {items.map((tok) => (
          <div key={tok.code} className="dash-token-card">
            <div className="dash-token-top">
              <div className="dash-token-group">
                <span className="dash-token-icon" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
                  </svg>
                </span>
                <span className="dash-token-name">{tok.campusName}</span>
              </div>
              {isAdmin ? (
                <button
                  type="button"
                  className="dash-token-status-btn"
                  aria-label={`Toggle ${tok.code} token status`}
                  onClick={() => handleToggleTokenStatus(tok.code)}
                >
                  <span
                    className={
                      tok.active ? "dash-status-pill dash-status--ok" : "dash-status-pill dash-status--muted"
                    }
                  >
                    <span className="dash-status-dot" aria-hidden="true" />
                    <span>{tok.active ? "Active" : "Inactive"}</span>
                  </span>
                </button>
              ) : (
                <span
                  className={
                    tok.active ? "dash-status-pill dash-status--ok" : "dash-status-pill dash-status--muted"
                  }
                >
                  <span className="dash-status-dot" aria-hidden="true" />
                  <span>{tok.active ? "Active" : "Inactive"}</span>
                </span>
              )}
            </div>

            <div className="dash-token-code">{tok.code}</div>
            <div className="dash-token-quota">
              {tok.studentNow ? `In use by: ${tok.studentNow}` : "Not in use"}
            </div>
            <div className="dash-token-quota">Allowed IP: {tok.allowedIp}</div>
            {tok.createdBy && (
              <div className="dash-token-quota">Created by: {tok.createdBy}</div>
            )}

            <div className="dash-token-actions">
              <button
                type="button"
                className="dash-token-copy-btn"
                onClick={() => handleCopyToken(tok)}
              >
                <span>{copiedTokenId === tok.code ? "Copied" : "Copy token"}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
              </button>
              {isAdmin && (
                <button
                  type="button"
                  className="dash-token-copy-btn"
                  onClick={() => setEditingToken(tok)}
                >
                  <span>Edit IP</span>
                </button>
              )}
              {tok.studentNow && (
                <button
                  type="button"
                  className="dash-token-copy-btn"
                  onClick={() => {
                    void handleDoneToken(tok.code);
                  }}
                  disabled={doneBusyCode === tok.code}
                >
                  <span>{doneBusyCode === tok.code ? "Finishing..." : "Done"}</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  }

  function renderActivitiesCard(title = "Recent Activities") {
    return (
      <section className="dash-panel" aria-label={title}>
        <div className="dash-panel-head">
          <h2 className="dash-panel-title">{title}</h2>
          <div className="dash-table-controls">
            <div className="dash-search-inline">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="activity-search"
                type="search"
                className="dash-inline-input"
                placeholder="Search scenario or ID"
                aria-label="Search recent activities"
                value={activitySearch}
                onChange={(event) => setActivitySearch(event.target.value)}
              />
            </div>

            <select
              id="activity-filter"
              className="dash-select"
              aria-label="Filter activities by status"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as "All" | ActivityStatus)
              }
            >
              <option value="All">Filter: All</option>
              <option value="Completed">Completed</option>
              <option value="In Progress">In Progress</option>
              <option value="Needs Review">Needs Review</option>
            </select>
          </div>
        </div>

        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th className="dash-th-check">
                  <label className="dash-check-label" aria-label="Select all sessions">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleAllActivities}
                    />
                  </label>
                </th>
                <th>Scenario</th>
                <th>Session ID</th>
                <th>Trainee</th>
                <th>Date</th>
                <th>Score</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredActivities.length === 0 ? (
                <tr>
                  <td colSpan={8} className="dash-empty-row">
                    No training activities match the current filter.
                  </td>
                </tr>
              ) : (
                filteredActivities.map((act) => (
                  <tr key={act.id}>
                    <td className="dash-th-check">
                      <label className="dash-check-label" aria-label={`Select ${act.sessionId}`}>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(act.id)}
                          onChange={() => toggleOneActivity(act.id)}
                        />
                      </label>
                    </td>
                    <td className="dash-td-strong">{act.scenario}</td>
                    <td className="dash-td-mono">{act.sessionId}</td>
                    <td>{act.traineeLabel}</td>
                    <td>
                      {act.date}, {act.time}
                    </td>
                    <td className="dash-td-strong">{act.score}</td>
                    <td>
                      <span className={`dash-status-pill ${getStatusClass(act.status)}`}>
                        <span className="dash-status-dot" aria-hidden="true" />
                        <span>{act.status}</span>
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="dash-table-action"
                        onClick={() =>
                          setInfoModal({
                            title: `${act.scenario} (${act.sessionId})`,
                            message: `${act.traineeLabel} logged ${act.status} with score ${act.score} on ${act.date} at ${act.time}. Full telemetry logs will sync from the Rust backend.`,
                          })
                        }
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  return (
    <div className="dash-shell">
      {sidebarOpen && (
        <div
          className="dash-drawer-backdrop"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`dash-sidebar${sidebarOpen ? " is-open" : ""}`} aria-label="Instructor navigation">
        <div className="dash-sidebar-header">
          <div className="dash-brand-row">
            <div className="dash-brand-badge" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
            </div>
            <div className="dash-brand-text">
              <span className="dash-brand-name">DrillSim-ZR</span>
              <span className="dash-brand-ver">v.1.0</span>
            </div>
            <button
              type="button"
              className="dash-mobile-close"
              aria-label="Close navigation menu"
              onClick={() => setSidebarOpen(false)}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <div className="dash-sidebar-search">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              ref={sidebarSearchRef}
              id="sidebar-search"
              type="search"
              className="dash-sidebar-search-input"
              placeholder="Search"
              aria-label="Search navigation and sessions"
              value={sidebarQuery}
              onChange={(event) => setSidebarQuery(event.target.value)}
            />
            <span className="dash-kbd" aria-hidden="true">
              Ctrl K
            </span>
          </div>
        </div>

        <div id="dash-sidebar-nav-scroll" className="dash-sidebar-nav-scroll">
          <nav className="dash-nav-group" aria-label="Primary menu">
            {primaryNav.map((item) => (
              <button
                key={item.id}
                type="button"
                id={`nav-${item.id}`}
                className={`dash-nav-item${activeTab === item.id ? " is-active" : ""}`}
                aria-current={activeTab === item.id ? "page" : undefined}
                onClick={() => navigateTab(item.id)}
              >
                <span className="dash-nav-left">
                  {renderNavIcon(item.id)}
                  <span>{item.label}</span>
                </span>
              </button>
            ))}
          </nav>

          {managementNav.length > 0 && (
            <div className="dash-nav-section">
              <p className="dash-nav-section-label">MANAGEMENT</p>
              <nav className="dash-nav-group" aria-label="Management menu">
                {managementNav.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    id={`nav-${item.id}`}
                    className={`dash-nav-item${activeTab === item.id ? " is-active" : ""}`}
                    aria-current={activeTab === item.id ? "page" : undefined}
                    onClick={() => navigateTab(item.id)}
                  >
                    <span className="dash-nav-left">
                      {renderNavIcon(item.id)}
                      <span>{item.label}</span>
                    </span>
                  </button>
                ))}
              </nav>
            </div>
          )}
        </div>

        <div className="dash-sidebar-footer">
          <div className="dash-promo-card">
            <p className="dash-promo-title">Student Access Token</p>
            <p className="dash-promo-desc">
              Generate IP-locked cohort tokens for direct simulator access.
            </p>
            {isInstructor && (
              <p className="dash-promo-desc" role="status">
                {instructorTokenLimitReached
                  ? `Token limit reached (${ownedTokenCount} / ${INSTRUCTOR_TOKEN_LIMIT}).`
                  : `${ownedTokenCount} of ${INSTRUCTOR_TOKEN_LIMIT} instructor tokens used.`}
              </p>
            )}
            <div className="dash-promo-actions">
              <button
                type="button"
                id="sidebar-new-token-btn"
                className="dash-btn-primary dash-btn-full"
                onClick={() => setCreateTokenOpen(true)}
                disabled={instructorTokenLimitReached}
                title={
                  instructorTokenLimitReached
                    ? "Instructor token limit reached"
                    : undefined
                }
              >
                New Token
              </button>
              <button
                type="button"
                id="sidebar-logout-btn"
                className="dash-btn-ghost dash-btn-full"
                onClick={onLogout}
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </aside>

      <div className="dash-main-col">
        <header className="dash-topbar">
          <div className="dash-topbar-left">
            <button
              type="button"
              id="mobile-menu-btn"
              className="dash-icon-btn dash-mobile-only"
              aria-label="Open navigation menu"
              onClick={() => setSidebarOpen(true)}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>

            <div className="dash-history-btns">
              <button
                type="button"
                className="dash-icon-btn"
                aria-label="Previous view"
                disabled={historyIndex <= 0}
                onClick={() => stepHistory(-1)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <button
                type="button"
                className="dash-icon-btn"
                aria-label="Next view"
                disabled={historyIndex >= tabHistory.length - 1}
                onClick={() => stepHistory(1)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>

            <nav className="dash-breadcrumb" aria-label="Breadcrumb">
              <span className="dash-breadcrumb-root">DrillSim-ZR</span>
              <span className="dash-breadcrumb-sep" aria-hidden="true">
                &gt;
              </span>
              <span key={activeTab} className="dash-breadcrumb-curr dash-crumb-enter">
                {activeTabLabel}
              </span>
            </nav>
          </div>

          <div className="dash-topbar-right">
            <button
              type="button"
              id="dash-help-btn"
              className="dash-icon-btn"
              aria-label={`${isAdmin ? "Admin" : "Instructor"} dashboard help`}
              onClick={() =>
                setInfoModal({
                  title: `DrillSim-ZR ${isAdmin ? "Admin" : "Instructor"} Guide`,
                  message: isAdmin
                    ? "Create campuses in Campuses and configure instructor accounts up to each campus limit. Use Access Tokens to issue IP-locked quick-access codes."
                    : "Use Access Tokens to issue IP-locked quick-access codes. Each instructor can create up to 10 tokens.",
                })
              }
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </button>

            <div className="dash-notif-wrap">
              <button
                type="button"
                id="dash-notif-btn"
                className="dash-icon-btn"
                aria-label="Toggle alerts"
                aria-expanded={notifOpen}
                onClick={() => setNotifOpen((prev) => !prev)}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
              </button>

              {notifOpen && (
                <div className="dash-notif-popover" role="region" aria-label="Recent alerts">
                  <p className="dash-notif-heading">Recent Alerts</p>
                  <ul className="dash-notif-list">
                    <li>Trainee #019 flagged Needs Review in Choke Manifold Control.</li>
                    <li>Access tokens only work from their registered IP address.</li>
                    <li>Mock mode active: connect Rust Axum for live telemetry.</li>
                  </ul>
                </div>
              )}
            </div>

            <div className="dash-user-chip" title={`Signed in as ${session.displayName}`}>
              <span className="dash-user-avatar" aria-hidden="true">
                {getInitials(session.displayName)}
              </span>
              <span className="dash-user-name">{session.displayName}</span>
            </div>

            <div
              id="instructor-role-status"
              className="dash-role-badge"
              aria-label={`Account role: ${isAdmin ? "Admin" : "Instructor"}`}
            >
              <span className="dash-role-dot" aria-hidden="true" />
              <span>{isAdmin ? "Admin" : "Instructor"}</span>
            </div>

            <button
              type="button"
              id="topbar-new-token-btn"
              className="dash-btn-primary"
              onClick={() => setCreateTokenOpen(true)}
              disabled={instructorTokenLimitReached}
              title={
                instructorTokenLimitReached
                  ? "Instructor token limit reached"
                  : undefined
              }
            >
              + New Token
            </button>
          </div>
        </header>

        <main className="dash-content">
          <div
            key={activeTab}
            id="dash-view-stage"
            className={`dash-view-stage dash-view-stage--${transitionDir}`}
          >
            {activeTab === "home" && (
              <div className="dash-home-wrap">
                {isInstructor && (
                  <CampusProfileCard
                    campus={myCampus}
                    isLoading={myCampusLoading}
                    errorMsg={myCampusError}
                    onRetry={() => {
                      void refreshMyCampus();
                    }}
                  />
                )}
                <SimulatorHomeCard
                  headingId="instructor-home-heading"
                  headingLevel={isInstructor ? 2 : 1}
                />
              </div>
            )}

            {activeTab === "dashboard" && (
            <>
              <div className="dash-overview-head">
                <div>
                  <h1 id="dashboard-heading" className="dash-page-title">
                    Overview
                  </h1>
                  <p className="dash-page-subtitle">
                    Summary of well control training activity and active sessions.
                  </p>
                </div>

                <div className="dash-overview-actions">
                  <select
                    id="period-select"
                    className="dash-select"
                    aria-label="Select reporting period"
                    value={period}
                    onChange={(event) => setPeriod(event.target.value as DashboardPeriod)}
                  >
                    <option value="week">This Week</option>
                    <option value="month">This Month</option>
                    <option value="quarter">This Quarter</option>
                  </select>

                  <button
                    type="button"
                    id="reset-data-btn"
                    className="dash-btn-secondary"
                    onClick={handleResetData}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="23 4 23 10 17 10" />
                      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                    </svg>
                    <span>Reset Data</span>
                  </button>
                </div>
              </div>

              <section className="dash-kpi-grid" aria-label="Key metrics">
                <article className="dash-kpi-card dash-kpi-card--featured">
                  <div className="dash-kpi-body">
                    <div className="dash-kpi-top">
                      <span className="dash-kpi-icon dash-kpi-icon--featured" aria-hidden="true">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                          <circle cx="9" cy="7" r="4" />
                        </svg>
                      </span>
                      <div>
                        <p className="dash-kpi-label">{kpi.featured.label}</p>
                        <p className="dash-kpi-sub">{kpi.featured.subtitle}</p>
                      </div>
                    </div>

                    <div className="dash-kpi-metric-row">
                      <span
                        key={`${period}-${kpi.featured.value}`}
                        id="kpi-featured-value"
                        className="dash-kpi-value dash-metric-enter"
                      >
                        {kpi.featured.value}
                      </span>
                      <span className="dash-delta-pill dash-delta-pill--featured">
                        {kpi.featured.delta}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="dash-kpi-footer dash-kpi-footer--featured"
                    onClick={() => navigateTab(kpi.featured.targetTab)}
                  >
                    <span>{kpi.featured.footerText}</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </button>
                </article>

                {kpi.secondary.map((metric) => (
                  <article key={metric.label} className="dash-kpi-card">
                    <div className="dash-kpi-body">
                      <div className="dash-kpi-top">
                        <span className="dash-kpi-icon" aria-hidden="true">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="20" x2="18" y2="10" />
                            <line x1="12" y1="20" x2="12" y2="4" />
                            <line x1="6" y1="20" x2="6" y2="14" />
                          </svg>
                        </span>
                        <div>
                          <p className="dash-kpi-label">{metric.label}</p>
                          <p className="dash-kpi-sub">{metric.subtitle}</p>
                        </div>
                      </div>

                      <div className="dash-kpi-metric-row">
                        <span
                          key={`${period}-${metric.value}`}
                          className="dash-kpi-value dash-metric-enter"
                        >
                          {metric.value}
                        </span>
                        <span className="dash-delta-pill">{metric.delta}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="dash-kpi-footer"
                      onClick={() => navigateTab(metric.targetTab)}
                    >
                      <span>{metric.footerText}</span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12 5 19 12 12 19" />
                      </svg>
                    </button>
                  </article>
                ))}
              </section>

              <section className="dash-bento-grid" aria-label="Tokens and session analytics">
                <article className="dash-panel">
                  <div className="dash-panel-head">
                    <div>
                      <h2 className="dash-panel-title">Access Tokens</h2>
                      <p className="dash-panel-sub">
                        {isInstructor
                          ? instructorTokenLimitReached
                            ? `Token limit reached (${ownedTokenCount} / ${INSTRUCTOR_TOKEN_LIMIT}).`
                            : `${ownedTokenCount} of ${INSTRUCTOR_TOKEN_LIMIT} instructor tokens used`
                          : "Active cohort access codes"}
                      </p>
                    </div>
                    <button
                      type="button"
                      id="add-token-btn"
                      className="dash-btn-primary"
                      onClick={() => setCreateTokenOpen(true)}
                      disabled={instructorTokenLimitReached}
                      title={
                        instructorTokenLimitReached
                          ? "Instructor token limit reached"
                          : undefined
                      }
                    >
                      + Add New
                    </button>
                  </div>

                  {renderTokenGrid(tokens.slice(0, 4))}
                </article>

                <article className="dash-panel">
                  <div className="dash-panel-head">
                    <div>
                      <h2 className="dash-panel-title">Training Sessions</h2>
                      <p id="chart-total-value" className="dash-chart-total">
                        {CHART_TOTALS[chartMode]}
                      </p>
                    </div>

                    <div className="dash-segmented" role="tablist" aria-label="Session chart range">
                      <button
                        type="button"
                        id="chart-mode-monthly"
                        role="tab"
                        aria-selected={chartMode === "monthly"}
                        className={`dash-seg-btn${chartMode === "monthly" ? " is-active" : ""}`}
                        onClick={() => handleChartModeChange("monthly")}
                      >
                        Monthly
                      </button>
                      <button
                        type="button"
                        id="chart-mode-yearly"
                        role="tab"
                        aria-selected={chartMode === "yearly"}
                        className={`dash-seg-btn${chartMode === "yearly" ? " is-active" : ""}`}
                        onClick={() => handleChartModeChange("yearly")}
                      >
                        Yearly
                      </button>
                    </div>
                  </div>

                  <div className="dash-chart-box">
                    <div className="dash-chart-yaxis" aria-hidden="true">
                      {yAxisTicks.map((tick) => (
                        <span key={tick}>{tick}</span>
                      ))}
                    </div>

                    <div key={chartMode} className="dash-chart-bars" role="list" aria-label="Session bars">
                      {chartBars.map((bar, index) => {
                        const isSelected = index === selectedBarIndex;
                        return (
                          <div key={bar.label} className="dash-bar-col" role="listitem">
                            {isSelected && (
                              <div
                                key={`${chartMode}-${activeBar.label}`}
                                id="chart-active-tooltip"
                                className="dash-bar-tooltip"
                              >
                                <p className="dash-tooltip-date">{activeBar.dateRange}</p>
                                <div className="dash-tooltip-row">
                                  <span>Completed</span>
                                  <strong>{activeBar.completed}</strong>
                                </div>
                                <div className="dash-tooltip-row">
                                  <span>Pass Rate</span>
                                  <strong>{activeBar.passRate}%</strong>
                                </div>
                              </div>
                            )}

                            <button
                              type="button"
                              id={`chart-bar-${bar.label.toLowerCase()}`}
                              className={`dash-bar-btn${isSelected ? " is-selected" : ""}`}
                              aria-pressed={isSelected}
                              aria-label={`${bar.dateRange}: ${bar.completed} completed, ${bar.passRate}% pass rate`}
                              onClick={() => setSelectedBarIndex(index)}
                            >
                              <span
                                className="dash-bar-fill"
                                style={{ height: `${bar.heightPct}%` }}
                              >
                                {isSelected && <span className="dash-bar-cap" aria-hidden="true" />}
                              </span>
                            </button>
                            <span className="dash-bar-label">{bar.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </article>
              </section>

              {renderActivitiesCard("Recent Activities")}
            </>
          )}

          {activeTab === "tokens" && (
            <section className="dash-panel" aria-label="All Student Access Tokens">
              <div className="dash-panel-head">
                <div>
                  <h1 className="dash-page-title">Access Tokens</h1>
                  <p className="dash-page-subtitle">
                    Create, copy, or toggle student quick-access tokens ({tokens.length} total).
                    {isInstructor
                      ? ` You have created ${ownedTokenCount} of ${INSTRUCTOR_TOKEN_LIMIT} tokens.`
                      : ""}
                  </p>
                </div>
                <button
                  type="button"
                  id="add-token-page-btn"
                  className="dash-btn-primary"
                  onClick={() => setCreateTokenOpen(true)}
                  disabled={instructorTokenLimitReached}
                  title={
                    instructorTokenLimitReached
                      ? "Instructor token limit reached"
                      : undefined
                  }
                >
                  + Add New
                </button>
              </div>
              {instructorTokenLimitReached && (
                <p className="dash-modal-error" role="status">
                  You have reached the {INSTRUCTOR_TOKEN_LIMIT}-token limit for instructors.
                </p>
              )}
              {renderTokenGrid(tokens)}
            </section>
          )}

          {activeTab === "students" && (
            <>
              <div className="dash-overview-head">
                <div>
                  <h1 className="dash-page-title">Students</h1>
                  <p className="dash-page-subtitle">
                    Active trainee cohorts enrolled through access tokens.
                  </p>
                </div>
                <button
                  type="button"
                  className="dash-btn-primary"
                  onClick={() => setCreateTokenOpen(true)}
                  disabled={instructorTokenLimitReached}
                  title={
                    instructorTokenLimitReached
                      ? "Instructor token limit reached"
                      : undefined
                  }
                >
                  + Add Token
                </button>
              </div>
              {renderActivitiesCard("Enrolled Trainee Activity")}
            </>
          )}

          {activeTab === "campuses" && isAdmin && <CampusesPanel />}

          {activeTab === "scenarios" && (
            <section className="dash-panel" aria-label="Well Control Scenarios">
              <div className="dash-panel-head">
                <div>
                  <h1 className="dash-page-title">Scenarios</h1>
                  <p className="dash-page-subtitle">
                    Enable or pause well control simulation presets for student batches.
                  </p>
                </div>
              </div>

              <div className="dash-scenarios-grid">
                {scenarios.map((sc) => (
                  <div key={sc.id} className="dash-scenario-card">
                    <div className="dash-scenario-head">
                      <div>
                        <h2 className="dash-panel-title">{sc.name}</h2>
                        <p className="dash-panel-sub">
                          TD {sc.depthFt} | Mud {sc.mudWeightPpg} | {sc.difficulty}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={sc.enabled}
                        className={`dash-btn-secondary${sc.enabled ? " dash-switch-on" : ""}`}
                        onClick={() => handleToggleScenario(sc.id)}
                      >
                        {sc.enabled ? "Enabled" : "Paused"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === "sessions" && (
            <>
              <div className="dash-overview-head">
                <div>
                  <h1 className="dash-page-title">Sessions</h1>
                  <p className="dash-page-subtitle">
                    All logged rig floor simulation runs in the current batch.
                  </p>
                </div>
              </div>
              {renderActivitiesCard("Simulation Session Log")}
            </>
          )}

          {activeTab === "reports" && (
            <section className="dash-panel" aria-label="Performance Reports">
              <div className="dash-panel-head">
                <div>
                  <h1 className="dash-page-title">Reports</h1>
                  <p className="dash-page-subtitle">
                    Aggregate pass rate and well-control readiness across scenarios.
                  </p>
                </div>
              </div>
              <div className="dash-scenarios-grid">
                {kpi.secondary.map((metric) => (
                  <div key={metric.label} className="dash-scenario-card">
                    <p className="dash-kpi-label">{metric.label}</p>
                    <p className="dash-kpi-value">{metric.value}</p>
                    <p className="dash-panel-sub">{metric.subtitle}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === "settings" && (
            <section className="dash-panel" aria-label="Dashboard Settings">
              <div className="dash-panel-head">
                <div>
                  <h1 className="dash-page-title">Settings</h1>
                  <p className="dash-page-subtitle">
                    Instructor profile and simulator defaults (mock frontend state).
                  </p>
                </div>
              </div>

              <div className="dash-settings-box">
                <div className="field-group">
                  <label htmlFor="settings-instructor-name" className="field-label">
                    Signed-in Instructor
                  </label>
                  <input
                    id="settings-instructor-name"
                    type="text"
                    className="field-input"
                    value={session.displayName}
                    readOnly
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="settings-rig-env" className="field-label">
                    Default Rig Environment
                  </label>
                  <select
                    id="settings-rig-env"
                    className="dash-select"
                    value={rigEnv}
                    onChange={(event) =>
                      setRigEnv(event.target.value as "onshore" | "offshore")
                    }
                  >
                    <option value="onshore">Onshore Rig Floor</option>
                    <option value="offshore">Offshore Jack-Up</option>
                  </select>
                </div>

                <div className="dash-settings-actions">
                  <button
                    type="button"
                    className="dash-btn-secondary"
                    onClick={handleResetData}
                  >
                    Reset Mock Data
                  </button>
                  <button
                    type="button"
                    className="dash-btn-primary"
                    onClick={onLogout}
                  >
                    Logout
                  </button>
                </div>
              </div>
            </section>
          )}

          {activeTab === "exercise-config" && (
            <ExerciseConfigPanel onExit={() => navigateTab("home")} />
          )}
          </div>
        </main>
      </div>

      <CreateTokenModal
        open={createTokenOpen}
        onCreate={handleCreateToken}
        onClose={() => setCreateTokenOpen(false)}
      />

      <EditTokenIpModal
        open={editingToken !== null}
        token={editingToken}
        onUpdate={handleUpdateTokenIp}
        onClose={() => setEditingToken(null)}
      />

      <FeedbackModal
        open={infoModal !== null}
        kind="success"
        title={infoModal?.title || ""}
        message={infoModal?.message || ""}
        primaryLabel="Close"
        primaryId="dash-info-close-btn"
        onPrimary={() => setInfoModal(null)}
        onClose={() => setInfoModal(null)}
      />
    </div>
  );
}
