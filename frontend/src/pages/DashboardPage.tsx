import { useEffect, useState } from "react";
import { api } from "../api/client";

type Props = {
  onGoToResumes: () => void;
  onLogout: () => void;
};

export function DashboardPage({ onGoToResumes, onLogout }: Props) {
  const [health, setHealth] = useState<string>("checking…");

  useEffect(() => {
    api
      .get("/health")
      .then((res) => setHealth(res.data.status === "ok" ? "API is healthy" : "Unexpected health response"))
      .catch(() => setHealth("API is unreachable"));
  }, []);

  return (
    <main className="page">
      <div className="card">
        <h1>Dashboard</h1>
        <p>{health}</p>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "1rem" }}>
          <button
            type="button"
            className="btn-primary"
            style={{ width: "auto", padding: "0.65rem 1.25rem" }}
            onClick={onGoToResumes}
          >
            Upload Resume
          </button>
          <button
            type="button"
            onClick={onLogout}
            style={{
              background: "#ffffff",
              color: "#0f172a",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              padding: "0.65rem 1.25rem",
              fontSize: "0.9375rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Log out
          </button>
        </div>
      </div>
    </main>
  );
}
