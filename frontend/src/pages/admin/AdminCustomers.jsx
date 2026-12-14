import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Search, UserCheck, UserX, Users } from "lucide-react";
import { adminApi } from "../../api/endpoints.js";
import { getErrorMessage } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import { dateOnly, initials, money } from "../../utils/format.js";
import Spinner from "../../components/Spinner.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ConfirmModal from "../../components/ConfirmModal.jsx";

export default function AdminCustomers() {
  const toast = useToast();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [target, setTarget] = useState(null);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const rows = await adminApi.customers();
      setCustomers(Array.isArray(rows) ? rows : []);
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
    return customers.filter((customer) => {
      const matchesStatus =
        statusFilter === "ALL" || (statusFilter === "ACTIVE" ? customer.active : !customer.active);
      const matchesTerm =
        !term ||
        customer.fullName.toLowerCase().includes(term) ||
        customer.email.toLowerCase().includes(term) ||
        (customer.phone || "").toLowerCase().includes(term);
      return matchesStatus && matchesTerm;
    });
  }, [customers, search, statusFilter]);

  const totals = useMemo(() => {
    const active = customers.filter((customer) => customer.active).length;
    const spend = customers.reduce((sum, customer) => sum + Number(customer.totalSpent || 0), 0);
    return { active, spend };
  }, [customers]);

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
          <h1>Customers</h1>
          <p>Every account, order count, and lifetime spend comes straight from MySQL.</p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--outline btn--sm" onClick={() => load(true)} disabled={refreshing}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      <div className="stat-grid stat-grid--3">
        <div className="stat-card">
          <span className="stat-card__label">Total customers</span>
          <span className="stat-card__value">{customers.length}</span>
          <span className="stat-card__hint">{totals.active} active account(s)</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Lifetime spend</span>
          <span className="stat-card__value">{money(totals.spend)}</span>
          <span className="stat-card__hint">Across paid orders</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__label">Average spend</span>
          <span className="stat-card__value">
            {money(customers.length ? totals.spend / customers.length : 0)}
          </span>
          <span className="stat-card__hint">Per registered customer</span>
        </div>
      </div>

      <div className="toolbar">
        <div className="tabs">
          {["ALL", "ACTIVE", "INACTIVE"].map((key) => (
            <button
              key={key}
              type="button"
              className={`tab${statusFilter === key ? " is-active" : ""}`}
              onClick={() => setStatusFilter(key)}
            >
              {key === "ALL" ? "All" : key === "ACTIVE" ? "Active" : "Deactivated"}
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
            aria-label="Search customers"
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
              <span>Loading customer accounts...</span>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No customers found"
            message="Customers appear here as soon as they create an account."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Contact</th>
                  <th>Orders</th>
                  <th>Total spent</th>
                  <th>Joined</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span className="avatar avatar--sm">{initials(customer.fullName)}</span>
                        <div>
                          <div className="table-main">{customer.fullName}</div>
                          <div className="table-sub">{customer.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div>{customer.phone || "—"}</div>
                      <div className="table-sub" style={{ maxWidth: 240 }}>
                        {customer.address || "No address on file"}
                      </div>
                    </td>
                    <td>{customer.orderCount}</td>
                    <td>
                      <strong>{money(customer.totalSpent)}</strong>
                    </td>
                    <td>{dateOnly(customer.createdAt)}</td>
                    <td>
                      <span className={`badge badge--${customer.active ? "success" : "danger"}`}>
                        {customer.active ? "Active" : "Deactivated"}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`btn btn--sm ${customer.active ? "btn--danger-soft" : "btn--success-soft"}`}
                        onClick={() => setTarget(customer)}
                      >
                        {customer.active ? <UserX size={14} /> : <UserCheck size={14} />}
                        {customer.active ? "Deactivate" : "Reactivate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        onConfirm={toggle}
        title={target?.active ? "Deactivate customer" : "Reactivate customer"}
        message={
          target
            ? target.active
              ? `${target.fullName} will not be able to sign in or place new orders. Existing orders stay intact.`
              : `${target.fullName} will be able to sign in and order again.`
            : ""
        }
        confirmLabel={target?.active ? "Deactivate account" : "Reactivate account"}
        tone={target?.active ? "danger" : "success"}
      />
    </>
  );
}
