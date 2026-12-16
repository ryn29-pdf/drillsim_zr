import { useEffect, useState } from "react";
import { AuthShell } from "./components/AuthShell";
import { InstructorDashboardPage } from "./pages/InstructorDashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { StudentSimulatorPage } from "./pages/StudentSimulatorPage";
import { StudentTokenPage } from "./pages/StudentTokenPage";
import { loadStoredAuth, logoutApi, type StoredAuth } from "./services/api";

type AuthView = "login" | "student-token";

export function App() {
  const [view, setView] = useState<AuthView>("login");
  const [auth, setAuth] = useState<StoredAuth | null>(() => loadStoredAuth());

  useEffect(() => {
    if (auth?.session.role === "admin") {
      document.title = "Admin Dashboard | DrillSim-ZR v.1.0";
      return;
    }
    if (auth?.session.role === "instructor") {
      document.title = "Dashboard | DrillSim-ZR v.1.0";
      return;
    }
    if (auth?.session.role === "student") {
      document.title = "Student Page | DrillSim-ZR v.1.0";
      return;
    }
    document.title =
      view === "login"
        ? "Login | DrillSim-ZR v.1.0"
        : "Student Access | DrillSim-ZR v.1.0";
  }, [auth, view]);

  async function handleLogout() {
    await logoutApi();
    setAuth(null);
    setView("login");
  }

  if (auth?.session.role === "admin" || auth?.session.role === "instructor") {
    return <InstructorDashboardPage session={auth.session} onLogout={handleLogout} />;
  }

  if (auth?.session.role === "student") {
    return (
      <StudentSimulatorPage
        sessionId={auth.simSessionId}
        studentLabel={auth.session.displayName}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <AuthShell
      activeView={view}
      loginPanel={
        <LoginPage
          isActive={view === "login"}
          onSelectStudent={() => setView("student-token")}
          onLoginSuccess={(nextAuth) => setAuth(nextAuth)}
        />
      }
      studentPanel={
        <StudentTokenPage
          isActive={view === "student-token"}
          onBackToLogin={() => setView("login")}
          onTokenSuccess={(nextAuth) => setAuth(nextAuth)}
        />
      }
    />
  );
}

export default App;
