import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Database,
  DatabaseBackup,
  HardDrive,
  RefreshCw,
  Terminal,
} from "lucide-react";
import { sysadminApi } from "../../api/endpoints.js";
import { getErrorMessage } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import { dateTime } from "../../utils/format.js";
import Spinner from "../../components/Spinner.jsx";
import Modal from "../../components/Modal.jsx";

export default function SystemBackup() {
  const toast = useToast();
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await sysadminApi.backup();
      setInfo(data);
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

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const result = await sysadminApi.recordBackup(note.trim() || undefined);
      setInfo(result.backup || info);
      toast.success(result.message || "Backup record saved.");
      setOpen(false);
      setNote("");
      await load(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div>
          <Spinner large />
          <span>Loading backup guidance...</span>
        </div>
      </div>
    );
  }

  const data = info || {};

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">System console</span>
          <h1>Backup & restore</h1>
          <p>Database dumps are managed with MySQL tools. Record each backup so the team has an audit trail.</p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--outline btn--sm" onClick={() => load(true)} disabled={refreshing}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button type="button" className="btn btn--primary btn--sm" onClick={() => setOpen(true)}>
            <ClipboardCheck size={15} /> Record a backup
          </button>
        </div>
      </div>

      {error && (
        <div className="alert-strip alert-strip--danger">
          <span>{error}</span>
        </div>
      )}

      <div className="stat-grid stat-grid--3">
        <div className="stat-card stat-card--dark">
          <span className="stat-card__label">Database</span>
          <span className="stat-card__value">{data.database || "dapit_coffee_shop"}</span>
          <span className="stat-card__hint">MySQL schema</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Strategy</span>
          <span className="stat-card__value">{data.status || "Managed manually"}</span>
          <span className="stat-card__hint">mysqldump + Scheduled Task</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Last backup logged</span>
          <span className="stat-card__value" style={{ fontSize: 20 }}>
            {data.lastBackupLogged ? dateTime(data.lastBackupLogged) : "Not yet"}
          </span>
          <span className="stat-card__hint">From the activity log</span>
        </div>
      </div>

      <div className="card">
        <div className="card__header">
          <div>
            <span className="card__title">
              <Terminal size={16} style={{ verticalAlign: "-3px" }} /> PowerShell commands
            </span>
            <span className="card__subtitle">{data.note}</span>
          </div>
          <span className="badge badge--info">{data.status || "Manual"}</span>
        </div>
        <div className="card__body stack stack--lg">
          <div className="field">
            <span className="label">
              <DatabaseBackup size={14} style={{ verticalAlign: "-2px" }} /> Back up the database
            </span>
            <code className="note-box" style={{ whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
              {data.recommendedCommand}
            </code>
            <span className="help">
              Run this in PowerShell. You will be prompted for the MySQL root password. Save the dump outside the
              project folder, for example in <code>D:\Backups</code>.
            </span>
          </div>

          <div className="field">
            <span className="label">
              <HardDrive size={14} style={{ verticalAlign: "-2px" }} /> Restore from a dump
            </span>
            <code className="note-box" style={{ whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
              {data.restoreCommand}
            </code>
            <span className="help">
              Stop the Spring Boot backend before restoring. This overwrites the current database with the dump
              contents.
            </span>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card__header">
          <span className="card__title">
            <Database size={16} style={{ verticalAlign: "-3px" }} /> Recommended routine
          </span>
        </div>
        <div className="card__body stack stack--sm">
          {[
            "Take a full dump after every catalog or inventory change that matters to the business.",
            "Keep at least seven daily dumps plus one monthly archive.",
            "Test a restore on a scratch database before trusting a backup.",
            "Store copies off-device (cloud drive or external disk) to survive hardware failure.",
            "Record each backup here so there is a dated audit trail in the activity log.",
          ].map((line) => (
            <div key={line} className="summary-row">
              <span style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                <CheckCircle2 size={16} style={{ color: "var(--success)", marginTop: 2, flexShrink: 0 }} />
                {line}
              </span>
            </div>
          ))}
        </div>
      </div>

      <Modal
        open={open}
        onClose={() => !saving && setOpen(false)}
        title="Record a backup"
        subtitle="This writes a BACKUP_RECORDED entry to the activity log. It does not run mysqldump for you."
      >
        <form className="stack" onSubmit={submit}>
          <div className="field">
            <label className="label" htmlFor="backup-note">Note (optional)</label>
            <textarea
              id="backup-note"
              className="textarea"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Example: Pre-launch dump saved to D:\Backups\dapit_coffee_2026-01-15.sql"
              maxLength={500}
            />
          </div>
          <div className="table-actions" style={{ justifyContent: "flex-end" }}>
            <button type="button" className="btn btn--ghost" onClick={() => setOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? <Spinner /> : <ClipboardCheck size={16} />} Save backup record
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
