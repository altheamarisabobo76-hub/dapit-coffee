import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, ScrollText, Search } from "lucide-react";
import { sysadminApi } from "../../api/endpoints.js";
import { getErrorMessage } from "../../api/client.js";
import { dateTime, titleCase } from "../../utils/format.js";
import Spinner from "../../components/Spinner.jsx";
import EmptyState from "../../components/EmptyState.jsx";

export default function SystemLogs() {
  const [tab, setTab] = useState("ACTIVITY");
  const [activity, setActivity] = useState([]);
  const [system, setSystem] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const [activityRows, systemRows] = await Promise.all([
        sysadminApi.activityLogs(),
        sysadminApi.systemLogs().catch(() => []),
      ]);
      setActivity(Array.isArray(activityRows) ? activityRows : []);
      setSystem(Array.isArray(systemRows) ? systemRows : []);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const rows = tab === "ACTIVITY" ? activity : system;

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(term));
  }, [rows, search]);

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">System console</span>
          <h1>Activity logs</h1>
          <p>An immutable trail of every action performed through the API, newest first.</p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--outline btn--sm" onClick={() => load(true)} disabled={refreshing}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      <div className="toolbar">
        <div className="tabs">
          <button
            type="button"
            className={`tab${tab === "ACTIVITY" ? " is-active" : ""}`}
            onClick={() => setTab("ACTIVITY")}
          >
            Activity ({activity.length})
          </button>
          <button
            type="button"
            className={`tab${tab === "SYSTEM" ? " is-active" : ""}`}
            onClick={() => setTab("SYSTEM")}
          >
            System ({system.length})
          </button>
        </div>
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            placeholder="Search user, action, details..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search logs"
          />
        </div>
      </div>

      {error && (
        <div className="alert-strip alert-strip--danger" style={{ marginBottom: 18 }}>
          <span>{error}</span>
        </div>
      )}

      <div className="card card--flush">
        {loading ? (
          <div className="loading-screen">
            <div>
              <Spinner large />
              <span>Reading the audit trail...</span>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={ScrollText}
            title="No log entries"
            message="Actions performed in the system will be recorded here automatically."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>User</th>
                  <th>Action</th>
                  <th>Details</th>
                  <th>IP address</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id}>
                    <td style={{ whiteSpace: "nowrap" }}>{dateTime(row.createdAt)}</td>
                    <td className="table-main">{row.userName || "System"}</td>
                    <td>
                      <span className="badge badge--neutral">{titleCase(row.action)}</span>
                    </td>
                    <td style={{ maxWidth: 420 }}>{row.details || "—"}</td>
                    <td>{row.ipAddress || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
