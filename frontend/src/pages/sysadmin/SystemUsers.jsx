import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Search, ShieldCheck, UserCheck, UserCog, UserX, Users } from "lucide-react";
import { sysadminApi } from "../../api/endpoints.js";
import { getErrorMessage } from "../../api/client.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { dateOnly, initials, roleLabel } from "../../utils/format.js";
import Modal from "../../components/Modal.jsx";
import Spinner from "../../components/Spinner.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ConfirmModal from "../../components/ConfirmModal.jsx";

const ROLES = ["CUSTOMER", "STAFF", "ADMIN", "SYSTEM_ADMIN"];

export default function SystemUsers() {
  const toast = useToast();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [roleTarget, setRoleTarget] = useState(null);
  const [nextRole, setNextRole] = useState("");
  const [saving, setSaving] = useState(false);
  const [statusTarget, setStatusTarget] = useState(null);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const rows = await sysadminApi.users();
      setUsers(Array.isArray(rows) ? rows : []);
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

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return users.filter((entry) => {
      const matchesRole = roleFilter === "ALL" || entry.role === roleFilter;
      const matchesTerm =
        !term ||
        entry.fullName.toLowerCase().includes(term) ||
        entry.email.toLowerCase().includes(term) ||
        (entry.phone || "").toLowerCase().includes(term);
      return matchesRole && matchesTerm;
    });
  }, [users, search, roleFilter]);

  const counts = useMemo(() => {
    const result = { CUSTOMER: 0, STAFF: 0, ADMIN: 0, SYSTEM_ADMIN: 0 };
    users.forEach((entry) => {
      if (result[entry.role] !== undefined) result[entry.role] += 1;
    });
    return result;
  }, [users]);

  const openRole = (entry) => {
    setNextRole(entry.role);
    setRoleTarget(entry);
  };

  const saveRole = async () => {
    if (!roleTarget) return;
    setSaving(true);
    try {
      const updated = await sysadminApi.updateRole(roleTarget.id, { role: nextRole });
      toast.success(`${updated.fullName} is now ${roleLabel(updated.role)}.`);
      setRoleTarget(null);
      await load(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async () => {
    const updated = await sysadminApi.updateStatus(statusTarget.id, { active: !statusTarget.active });
    toast.success(`${updated.fullName} is now ${updated.active ? "active" : "deactivated"}.`);
    await load(true);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">System console</span>
          <h1>All users</h1>
          <p>Every account in the database. Promote staff, adjust roles, and deactivate accounts.</p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--outline btn--sm" onClick={() => load(true)} disabled={refreshing}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      <div className="stat-grid stat-grid--4">
        <div className="stat-card">
          <span className="stat-card__label">Customers</span>
          <span className="stat-card__value">{counts.CUSTOMER}</span>
          <span className="stat-card__hint">Storefront accounts</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Staff</span>
          <span className="stat-card__value">{counts.STAFF}</span>
          <span className="stat-card__hint">Order & payment desk</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Administrators</span>
          <span className="stat-card__value">{counts.ADMIN}</span>
          <span className="stat-card__hint">Catalog & reports</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">System admins</span>
          <span className="stat-card__value">{counts.SYSTEM_ADMIN}</span>
          <span className="stat-card__hint">Full access</span>
        </div>
      </div>

      <div className="toolbar">
        <div className="tabs">
          {["ALL", ...ROLES].map((key) => (
            <button
              key={key}
              type="button"
              className={`tab${roleFilter === key ? " is-active" : ""}`}
              onClick={() => setRoleFilter(key)}
            >
              {key === "ALL" ? "All roles" : roleLabel(key)}
            </button>
          ))}
        </div>
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            placeholder="Search name, email, phone..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search users"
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
              <span>Loading user accounts...</span>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No users found"
            message="Try a different role filter or search term."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Role</th>
                  <th>Contact</th>
                  <th>Joined</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((entry) => {
                  const isSelf = currentUser?.id === entry.id;
                  return (
                    <tr key={entry.id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span className="avatar avatar--sm">{initials(entry.fullName)}</span>
                          <div>
                            <div className="table-main">
                              {entry.fullName}
                              {isSelf && <span className="badge badge--accent" style={{ marginLeft: 8 }}>You</span>}
                            </div>
                            <div className="table-sub">{entry.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge badge--${
                            entry.role === "SYSTEM_ADMIN" ? "danger" : entry.role === "ADMIN" ? "accent" : "neutral"
                          }`}
                        >
                          {roleLabel(entry.role)}
                        </span>
                      </td>
                      <td>
                        <div>{entry.phone || "—"}</div>
                        <div className="table-sub" style={{ maxWidth: 220 }}>{entry.address || "No address"}</div>
                      </td>
                      <td>{dateOnly(entry.createdAt)}</td>
                      <td>
                        <span className={`badge badge--${entry.active ? "success" : "danger"}`}>
                          {entry.active ? "Active" : "Deactivated"}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn btn--outline btn--sm"
                            onClick={() => openRole(entry)}
                            disabled={isSelf}
                            title={isSelf ? "You cannot change your own role" : "Change role"}
                          >
                            <ShieldCheck size={14} /> Role
                          </button>
                          <button
                            type="button"
                            className={`btn btn--sm ${entry.active ? "btn--danger-soft" : "btn--success-soft"}`}
                            onClick={() => setStatusTarget(entry)}
                            disabled={isSelf}
                            title={isSelf ? "You cannot deactivate your own account" : undefined}
                          >
                            {entry.active ? <UserX size={14} /> : <UserCheck size={14} />}
                            {entry.active ? "Deactivate" : "Reactivate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(roleTarget)}
        onClose={() => !saving && setRoleTarget(null)}
        title="Change user role"
        subtitle={roleTarget ? `${roleTarget.fullName} · ${roleTarget.email}` : ""}
      >
        {roleTarget && (
          <div className="stack">
            <div className="field">
              <label className="label" htmlFor="role-select">New role</label>
              <select
                id="role-select"
                className="select"
                value={nextRole}
                onChange={(event) => setNextRole(event.target.value)}
              >
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {roleLabel(role)}
                  </option>
                ))}
              </select>
            </div>
            <div className="alert-strip alert-strip--warning">
              <UserCog size={16} />
              <span>
                Staff and admin roles unlock dashboards. System admin grants full console access. Changes are logged.
              </span>
            </div>
            <div className="table-actions" style={{ justifyContent: "flex-end" }}>
              <button type="button" className="btn btn--ghost" onClick={() => setRoleTarget(null)} disabled={saving}>
                Cancel
              </button>
              <button type="button" className="btn btn--primary" onClick={saveRole} disabled={saving}>
                {saving ? <Spinner /> : <ShieldCheck size={16} />} Save role
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={toggleStatus}
        title={statusTarget?.active ? "Deactivate account" : "Reactivate account"}
        message={
          statusTarget
            ? statusTarget.active
              ? `${statusTarget.fullName} will be blocked from signing in immediately. Historical records are unchanged.`
              : `${statusTarget.fullName} will be able to sign in again.`
            : ""
        }
        confirmLabel={statusTarget?.active ? "Deactivate" : "Reactivate"}
        tone={statusTarget?.active ? "danger" : "success"}
      />
    </>
  );
}
