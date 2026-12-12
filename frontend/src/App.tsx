import { useEffect, useState } from "react";
import { AuthShell } from "./components/AuthShell";
import { InstructorDashboardPage } from "./pages/InstructorDashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { StudentSimulatorPage } from "./pages/StudentSimulatorPage";
import { StudentTokenPage } from "./pages/StudentTokenPage";
import { clearSession, loadSession, type AuthSession } from "./services/mockAuth";

type AuthView = "login" | "student-token";

export function App() {
  const [view, setView] = useState<AuthView>("login");
  const [session, setSession] = useState<AuthSession | null>(() => loadSession());

  useEffect(() => {
    if (session?.role === "instructor") {
      document.title = "Dashboard | DrillSim-ZR v.1.0";
      return;
    }
    if (session?.role === "student") {
      document.title = "Student Page | DrillSim-ZR v.1.0";
      return;
    }
    document.title =
      view === "login"
        ? "Login | DrillSim-ZR v.1.0"
        : "Student Access | DrillSim-ZR v.1.0";
  }, [session, view]);

  function handleLogout() {
    clearSession();
    setSession(null);
    setView("login");
  }

  if (session?.role === "instructor") {
    return <InstructorDashboardPage session={session} onLogout={handleLogout} />;
  }

  if (session?.role === "student") {
    return <StudentSimulatorPage onLogout={handleLogout} />;
  }

  return (
    <AuthShell
      activeView={view}
      loginPanel={
        <LoginPage
          isActive={view === "login"}
          onSelectStudent={() => setView("student-token")}
          onLoginSuccess={(nextSession) => setSession(nextSession)}
        />
      }
      studentPanel={
        <StudentTokenPage
          isActive={view === "student-token"}
          onBackToLogin={() => setView("login")}
          onTokenSuccess={(nextSession) => setSession(nextSession)}
        />
      }
    />
  );
}

export default App;
