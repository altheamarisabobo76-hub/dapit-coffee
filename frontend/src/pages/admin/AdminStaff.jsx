import { useCallback, useEffect, useMemo, useState } from "react";
import { KeyRound, Plus, RefreshCw, Search, UserCheck, UserCog, UserX } from "lucide-react";
import { adminApi } from "../../api/endpoints.js";
import { getErrorMessage } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import { dateOnly, initials, roleLabel } from "../../utils/format.js";
import Modal from "../../components/Modal.jsx";
import Spinner from "../../components/Spinner.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ConfirmModal from "../../components/ConfirmModal.jsx";

const EMPTY = {
  fullName: "",
  email: "",
  password: "",
  phone: "",
  address: "",
  role: "STAFF",
};

export default function AdminStaff() {
  const toast = useToast();
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [target, setTarget] = useState(null);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const rows = await adminApi.staff();
      setStaff(Array.isArray(rows) ? rows : []);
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
    return staff.filter((member) => {
      const matchesRole = roleFilter === "ALL" || member.role === roleFilter;
      const matchesTerm =
        !term ||
        member.fullName.toLowerCase().includes(term) ||
        member.email.toLowerCase().includes(term) ||
        (member.phone || "").toLowerCase().includes(term);
      return matchesRole && matchesTerm;
    });
  }, [staff, search, roleFilter]);

  const save = async (event) => {
    event.preventDefault();
    setFormError("");
    if (form.fullName.trim().length < 2) return setFormError("Enter the staff member's full name.");
    if (!form.email.trim()) return setFormError("Email is required.");
    if (form.password.length < 6) return setFormError("Password must be at least 6 characters.");
    setSaving(true);
    try {
      await adminApi.createStaff({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim() || undefined,
        address: form.address.trim() || undefined,
        role: form.role,
      });
      toast.success(`${form.fullName.trim()} can now sign in to the dashboard.`);
      setOpen(false);
      setForm(EMPTY);
      await load(true);
    } catch (err) {
      const message = getErrorMessage(err);
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const toggle = async () => {
    const updated = await adminApi.updateUserStatus(target.id, { active: !target.active });
    toast.success(`${updated.fullName} is now ${updated.active ? "active" : "deactivated"}.`);
    await load(true);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">People</span>
          <h1>Staff accounts</h1>
          <p>Create barista and administrator accounts. System administrators are managed from the system console.</p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--outline btn--sm" onClick={() => load(true)} disabled={refreshing}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button type="button" className="btn btn--primary btn--sm" onClick={() => setOpen(true)}>
            <Plus size={15} /> New staff account
          </button>
        </div>
      </div>

      <div className="toolbar">
        <div className="tabs">
          {["ALL", "STAFF", "CASHIER", "BARISTA", "INVENTORY_STAFF", "ADMIN"].map((key) => (
            <button
              key={key}
              type="button"
              className={`tab${roleFilter === key ? " is-active" : ""}`}
              onClick={() => setRoleFilter(key)}
            >
              {key === "ALL" ? "All accounts" : roleLabel(key)}
            </button>
          ))}
        </div>
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            placeholder="Search name or email..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search staff"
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
              <span>Loading staff accounts...</span>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={UserCog}
            title="No staff accounts found"
            message="Create the first staff account so your team can manage orders."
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
                {filtered.map((member) => (
                  <tr key={member.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span className="avatar avatar--sm">{initials(member.fullName)}</span>
                        <div>
                          <div className="table-main">{member.fullName}</div>
                          <div className="table-sub">{member.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge--accent">{roleLabel(member.role)}</span>
                    </td>
                    <td>
                      <div>{member.phone || "—"}</div>
                      <div className="table-sub" style={{ maxWidth: 220 }}>
                        {member.address || "No address"}
                      </div>
                    </td>
                    <td>{dateOnly(member.createdAt)}</td>
                    <td>
                      <span className={`badge badge--${member.active ? "success" : "danger"}`}>
                        {member.active ? "Active" : "Deactivated"}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`btn btn--sm ${member.active ? "btn--danger-soft" : "btn--success-soft"}`}
                        onClick={() => setTarget(member)}
                      >
                        {member.active ? <UserX size={14} /> : <UserCheck size={14} />}
                        {member.active ? "Deactivate" : "Reactivate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={open}
        onClose={() => !saving && setOpen(false)}
        title="New staff account"
        subtitle="The new account can sign in immediately with the password you set."
      >
        <form className="stack" onSubmit={save}>
          <div className="form-grid">
            <div className="field">
              <label className="label" htmlFor="staff-name">Full name</label>
              <input
                id="staff-name"
                className="input"
                value={form.fullName}
                onChange={(event) => setForm((current) => ({ ...current, fullName: event.target.value }))}
                maxLength={120}
                required
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="staff-role">Role</label>
              <select
                id="staff-role"
                className="select"
                value={form.role}
                onChange={(event) => setForm((current) => ({ ...current, role: event.target.value }))}
              >
                <option value="STAFF">General staff</option>
                <option value="CASHIER">Cashier</option>
                <option value="BARISTA">Barista</option>
                <option value="INVENTORY_STAFF">Inventory staff</option>
                <option value="ADMIN">Administrator</option>
              </select>
            </div>
            <div className="field field--full">
              <label className="label" htmlFor="staff-email">Email address</label>
              <input
                id="staff-email"
                type="email"
                className="input"
                value={form.email}
                onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                maxLength={150}
                required
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="staff-phone">Mobile number</label>
              <input
                id="staff-phone"
                className="input"
                value={form.phone}
                onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
                maxLength={30}
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="staff-password">Temporary password</label>
              <div className="input-group">
                <KeyRound size={16} />
                <input
                  id="staff-password"
                  type="password"
                  className="input"
                  value={form.password}
                  onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                  minLength={6}
                  maxLength={72}
                  required
                />
              </div>
            </div>
            <div className="field field--full">
              <label className="label" htmlFor="staff-address">Address</label>
              <input
                id="staff-address"
                className="input"
                value={form.address}
                onChange={(event) => setForm((current) => ({ ...current, address: event.target.value }))}
                maxLength={255}
              />
            </div>
          </div>
          {formError && <p className="error-text">{formError}</p>}
          <div className="table-actions" style={{ justifyContent: "flex-end" }}>
            <button type="button" className="btn btn--ghost" onClick={() => setOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? <Spinner /> : <Plus size={16} />} Create account
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        onConfirm={toggle}
        title={target?.active ? "Deactivate staff account" : "Reactivate staff account"}
        message={
          target
            ? target.active
              ? `${target.fullName} will be signed out and blocked from the dashboard.`
              : `${target.fullName} will be able to sign in again.`
            : ""
        }
        confirmLabel={target?.active ? "Deactivate" : "Reactivate"}
        tone={target?.active ? "danger" : "success"}
      />
    </>
  );
}
