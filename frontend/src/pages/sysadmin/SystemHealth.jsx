import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Cpu,
  Database,
  DatabaseBackup,
  HardDrive,
  Radio,
  RefreshCw,
  Server,
} from "lucide-react";
import { sysadminApi } from "../../api/endpoints.js";
import { getErrorMessage } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import { dateTime } from "../../utils/format.js";
import StatCard from "../../components/StatCard.jsx";
import Spinner from "../../components/Spinner.jsx";

const uptime = (seconds) => {
  const value = Number(seconds || 0);
  const days = Math.floor(value / 86400);
  const hours = Math.floor((value % 86400) / 3600);
  const minutes = Math.floor((value % 3600) / 60);
  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  parts.push(`${minutes}m`);
  return parts.join(" ");
};

const tone = (status) => (status === "UP" ? "success" : status === "DISABLED" ? "neutral" : "danger");

export default function SystemHealth() {
  const toast = useToast();
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await sysadminApi.health();
      setHealth(data);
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
    const interval = setInterval(() => load(true), 45000);
    return () => clearInterval(interval);
  }, [load]);

  if (loading) {
    return (
      <div className="loading-screen">
        <div>
          <Spinner large />
          <span>Checking system health...</span>
        </div>
      </div>
    );
  }

  const app = health || {};
  const database = app.database || {};
  const rabbit = app.rabbitmq || {};
  const backup = app.backup || {};

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">System console</span>
          <h1>System health</h1>
          <p>Live status for the API, MySQL, RabbitMQ, and backup guidance.</p>
        </div>
        <div className="page-head__actions">
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={() => {
              load(true);
              toast.info("Health check refreshed.");
            }}
            disabled={refreshing}
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="alert-strip alert-strip--danger">
          <span>{error}</span>
        </div>
      )}

      <div className="stat-grid">
        <StatCard label="Application" value={app.apiStatus || app.status || "UP"} hint={`${app.application} v${app.version}`} icon={Server} dark />
        <StatCard label="Database" value={database.status || "—"} hint={database.product || "MySQL"} icon={Database} />
        <StatCard label="RabbitMQ" value={rabbit.status || "—"} hint={rabbit.enabled ? "Broker enabled" : "Local fallback"} icon={Radio} />
        <StatCard label="Activity (24h)" value={app.activityLast24h ?? 0} hint="Logged actions" icon={Activity} />
      </div>

      <div className="health-grid">
        <article className="health-card">
          <header>
            <h3>
              <Cpu size={15} style={{ verticalAlign: "-3px" }} /> Application
            </h3>
            <span className={`badge badge--${tone(app.status)}`}>{app.status}</span>
          </header>
          <div className="health-row">
            <span>Name</span>
            <span>{app.application}</span>
          </div>
          <div className="health-row">
            <span>Version</span>
            <span>{app.version}</span>
          </div>
          <div className="health-row">
            <span>Java</span>
            <span>{app.javaVersion}</span>
          </div>
          <div className="health-row">
            <span>Operating system</span>
            <span>{app.operatingSystem}</span>
          </div>
          <div className="health-row">
            <span>Processors</span>
            <span>{app.processors}</span>
          </div>
          <div className="health-row">
            <span>Uptime</span>
            <span>{uptime(app.uptimeSeconds)}</span>
          </div>
          <div className="health-row">
            <span>Heap</span>
            <span>
              {app.heapUsedMb} / {app.heapMaxMb} MB
            </span>
          </div>
          <div className="health-row">
            <span>Timestamp</span>
            <span>{dateTime(app.timestamp)}</span>
          </div>
        </article>

        <article className="health-card">
          <header>
            <h3>
              <Database size={15} style={{ verticalAlign: "-3px" }} /> Database
            </h3>
            <span className={`badge badge--${tone(database.status)}`}>{database.status}</span>
          </header>
          <div className="health-row">
            <span>Product</span>
            <span>{database.product || "—"}</span>
          </div>
          <div className="health-row">
            <span>Version</span>
            <span>{database.version || "—"}</span>
          </div>
          <div className="health-row">
            <span>Driver</span>
            <span>{database.driver || "—"}</span>
          </div>
          <div className="health-row">
            <span>Read only</span>
            <span>{database.readOnly ? "Yes" : "No"}</span>
          </div>
          <div className="health-row">
            <span>URL</span>
            <span style={{ maxWidth: 260 }}>{database.url || "—"}</span>
          </div>
          {database.message && (
            <div className="alert-strip alert-strip--danger" style={{ marginTop: 10 }}>
              <span>{database.message}</span>
            </div>
          )}
        </article>

        <article className="health-card">
          <header>
            <h3>
              <Radio size={15} style={{ verticalAlign: "-3px" }} /> RabbitMQ
            </h3>
            <span className={`badge badge--${tone(rabbit.status)}`}>{rabbit.status}</span>
          </header>
          <div className="health-row">
            <span>Enabled</span>
            <span>{rabbit.enabled ? "Yes" : "No"}</span>
          </div>
          <div className="health-row">
            <span>Host</span>
            <span>
              {rabbit.host}:{rabbit.port}
            </span>
          </div>
          <div className="health-row">
            <span>Mode</span>
            <span style={{ maxWidth: 240 }}>{rabbit.mode}</span>
          </div>
          {rabbit.server && (
            <div className="health-row">
              <span>Server version</span>
              <span>{rabbit.server}</span>
            </div>
          )}
          {rabbit.message && (
            <div className="alert-strip alert-strip--warning" style={{ marginTop: 10 }}>
              <span>{rabbit.message}</span>
            </div>
          )}
          <p className="help" style={{ marginTop: 10 }}>
            When the broker is unavailable, the app persists notifications directly to MySQL so the shop keeps
            operating.
          </p>
        </article>
      </div>

      <div className="card">
        <div className="card__header">
          <div>
            <span className="card__title">
              <DatabaseBackup size={16} style={{ verticalAlign: "-3px" }} /> Backup guidance
            </span>
            <span className="card__subtitle">{backup.note}</span>
          </div>
          <span className="badge badge--info">{backup.status}</span>
        </div>
        <div className="card__body stack stack--sm">
          <div className="summary-row">
            <span>Database</span>
            <strong>{backup.database}</strong>
          </div>
          <div className="summary-row">
            <span>Last backup logged</span>
            <span>{backup.lastBackupLogged ? dateTime(backup.lastBackupLogged) : "Not recorded yet"}</span>
          </div>
          <div className="field">
            <span className="label">
              <HardDrive size={14} style={{ verticalAlign: "-2px" }} /> Recommended dump command
            </span>
            <code className="note-box" style={{ whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
              {backup.recommendedCommand}
            </code>
          </div>
          <div className="field">
            <span className="label">Restore command</span>
            <code className="note-box" style={{ whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
              {backup.restoreCommand}
            </code>
          </div>
        </div>
      </div>
    </>
  );
}
