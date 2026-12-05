import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { DashboardPage } from "./pages/DashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { ResumesPage } from "./pages/ResumesPage";
import { SignUpPage } from "./pages/SignUpPage";
import { getStoredToken, removeStoredToken } from "./api/client";
import "./index.css";

type View = "login" | "signup" | "dashboard" | "resumes";

function normalizePath(pathname: string): string {
  return pathname.toLowerCase().replace(/\/+$/, "") || "/";
}

function getInitialView(hasToken: boolean): View {
  const path = normalizePath(window.location.pathname);

  if (hasToken) {
    if (path === "/resumes") {
      return "resumes";
    }
    return "dashboard";
  }

  if (path === "/signup" || path === "/register") {
    return "signup";
  }
  return "login";
}

function App() {
  const [token, setToken] = useState<string | null>(getStoredToken());
  const [view, setView] = useState<View>(() => getInitialView(!!getStoredToken()));
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);

  // Normalize URLs: redirect unauthenticated users off protected paths and
  // redirect authenticated users off auth pages (/login, /signup, /register) to /
  useEffect(() => {
    const path = normalizePath(window.location.pathname);
    if (!token && path !== "/login" && path !== "/signup" && path !== "/register" && path !== "/") {
      window.history.replaceState({}, "", "/login");
    } else if (token && (path === "/login" || path === "/signup" || path === "/register")) {
      window.history.replaceState({}, "", "/");
    }
  }, [token, view]);

  useEffect(() => {
    const handlePopState = () => {
      const currentToken = getStoredToken();
      const nextView = getInitialView(!!currentToken);
      setToken(currentToken);
      setView(nextView);

      const path = normalizePath(window.location.pathname);
      if (!currentToken && path === "/resumes") {
        window.history.replaceState({}, "", "/login");
      } else if (currentToken && (path === "/login" || path === "/signup" || path === "/register")) {
        window.history.replaceState({}, "", "/");
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  function navigateTo(target: View) {
    setView(target);
    const path = normalizePath(window.location.pathname);

    if (target === "signup") {
      if (path !== "/signup") {
        window.history.pushState({}, "", "/signup");
      }
    } else if (target === "login") {
      if (path !== "/login") {
        window.history.pushState({}, "", "/login");
      }
    } else if (target === "resumes") {
      if (path !== "/resumes") {
        window.history.pushState({}, "", "/resumes");
      }
    } else if (target === "dashboard") {
      if (path !== "/" && path !== "/dashboard") {
        window.history.pushState({}, "", "/");
      }
    }
  }

  function handleUnauthorized(message: string) {
    removeStoredToken();
    setToken(null);
    setSessionMessage(message || "Your session has expired. Please sign in again.");
    navigateTo("login");
  }

  if (token && view === "resumes") {
    return (
      <ResumesPage
        onBackToDashboard={() => navigateTo("dashboard")}
        onUnauthorized={handleUnauthorized}
      />
    );
  }

  if (token && view === "dashboard") {
    return (
      <DashboardPage
        onGoToResumes={() => navigateTo("resumes")}
        onLogout={() => {
          removeStoredToken();
          setToken(null);
          setSessionMessage(null);
          navigateTo("login");
        }}
      />
    );
  }

  if (view === "signup") {
    return (
      <SignUpPage
        onSignUpSuccess={() => {
          setSessionMessage(null);
          navigateTo("login");
        }}
        onGoToLogin={() => {
          setSessionMessage(null);
          navigateTo("login");
        }}
      />
    );
  }

  // Default: login view
  return (
    <LoginPage
      onLogin={(newToken) => {
        setSessionMessage(null);
        setToken(newToken);
        navigateTo("dashboard");
      }}
      onGoToSignUp={() => {
        setSessionMessage(null);
        navigateTo("signup");
      }}
      sessionMessage={sessionMessage}
      onClearSessionMessage={() => setSessionMessage(null)}
    />
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
