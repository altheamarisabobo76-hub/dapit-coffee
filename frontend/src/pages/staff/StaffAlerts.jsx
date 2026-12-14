import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowLeftRight, RefreshCw, Search } from "lucide-react";
import { staffApi } from "../../api/endpoints.js";
import { getErrorMessage } from "../../api/client.js";
import { dateTime, number, titleCase } from "../../utils/format.js";
import StatusBadge from "../../components/StatusBadge.jsx";
import Spinner from "../../components/Spinner.jsx";
import EmptyState from "../../components/EmptyState.jsx";

const TABS = [
  { key: "ALERTS", label: "Stock alerts" },
  { key: "MOVEMENTS", label: "Inventory movements" },
];

export default function StaffAlerts() {
  const [tab, setTab] = useState("ALERTS");
  const [alerts, setAlerts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [onlyOpen, setOnlyOpen] = useState(false);

  const load = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const [alertRows, txRows] = await Promise.all([
          staffApi.alerts(onlyOpen),
          staffApi.transactions(),
        ]);
        setAlerts(Array.isArray(alertRows) ? alertRows : []);
        setTransactions(Array.isArray(txRows) ? txRows : []);
        setError("");
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [onlyOpen]
  );

  useEffect(() => {
    load();
  }, [load]);

  const openCount = useMemo(() => alerts.filter((alert) => !alert.resolved).length, [alerts]);

  const filteredAlerts = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return alerts;
    return alerts.filter((alert) => JSON.stringify(alert).toLowerCase().includes(term));
  }, [alerts, search]);

  const filteredTransactions = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return transactions;
    return transactions.filter((tx) => JSON.stringify(tx).toLowerCase().includes(term));
  }, [transactions, search]);

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Inventory watch</span>
          <h1>Stock alerts &amp; movements</h1>
          <p>
            Alerts are created automatically when an ingredient drops to its minimum or runs out. Admin accounts
            can restock and adjust inventory.
          </p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--outline btn--sm" onClick={() => load(true)} disabled={refreshing}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="alert-strip alert-strip--danger" style={{ marginBottom: 18 }}>
          <span>{error}</span>
        </div>
      )}

      <div className="toolbar">
        <div className="tabs">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`tab${tab === item.key ? " is-active" : ""}`}
              onClick={() => setTab(item.key)}
            >
              {item.label}
              {item.key === "ALERTS" && openCount > 0 && (
                <span style={{ marginLeft: 6, opacity: 0.75 }}>{openCount}</span>
              )}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          {tab === "ALERTS" && (
            <label className="help" style={{ display: "flex", gap: 7, alignItems: "center" }}>
              <input type="checkbox" checked={onlyOpen} onChange={(event) => setOnlyOpen(event.target.checked)} />
              Open only
            </label>
          )}
          <div className="search-box">
            <Search size={16} />
            <input
              className="input"
              placeholder="Search alerts or movements..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search stock alerts"
            />
          </div>
        </div>
      </div>

      <div className="card card--flush">
        {loading ? (
          <div className="loading-screen">
            <div>
              <Spinner large />
              <span>Checking stock levels...</span>
            </div>
          </div>
        ) : tab === "ALERTS" ? (
          filteredAlerts.length === 0 ? (
            <EmptyState
              icon={AlertTriangle}
              title="No stock alerts"
              message="All ingredients are above their configured minimum levels."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Alert type</th>
                    <th>Stock</th>
                    <th>Minimum</th>
                    <th>Message</th>
                    <th>Raised</th>
                    <th>State</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAlerts.map((alert) => (
                    <tr key={alert.id}>
                      <td className="table-main">{alert.itemName}</td>
                      <td>
                        <StatusBadge
                          status={alert.alertType}
                          label={alert.alertType === "OUT_OF_STOCK" ? "Out of stock" : "Low stock"}
                        />
                      </td>
                      <td>
                        {number(alert.currentStock)} {alert.unit}
                      </td>
                      <td>
                        {number(alert.minimumStock)} {alert.unit}
                      </td>
                      <td style={{ maxWidth: 300 }}>{alert.message}</td>
                      <td>{dateTime(alert.createdAt)}</td>
                      <td>
                        <span className={`badge badge--${alert.resolved ? "success" : "warning"}`}>
                          {alert.resolved ? "Resolved" : "Open"}
                        </span>
                        {alert.resolvedAt && (
                          <div className="table-sub">{dateTime(alert.resolvedAt)}</div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : filteredTransactions.length === 0 ? (
          <EmptyState
            icon={ArrowLeftRight}
            title="No inventory movements yet"
            message="Order deductions, restocks, and adjustments will be logged here."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Item</th>
                  <th>Type</th>
                  <th>Change</th>
                  <th>Previous</th>
                  <th>New</th>
                  <th>Reason</th>
                  <th>Reference</th>
                  <th>By</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id}>
                    <td>{dateTime(tx.createdAt)}</td>
                    <td className="table-main">{tx.itemName}</td>
                    <td>{titleCase(tx.type)}</td>
                    <td>
                      <span
                        style={{
                          fontWeight: 700,
                          color: Number(tx.quantity) >= 0 ? "var(--success)" : "var(--danger)",
                        }}
                      >
                        {Number(tx.quantity) > 0 ? "+" : ""}
                        {number(tx.quantity, 2)} {tx.unit}
                      </span>
                    </td>
                    <td>{number(tx.previousStock, 2)}</td>
                    <td>{number(tx.newStock, 2)}</td>
                    <td style={{ maxWidth: 260 }}>{tx.reason}</td>
                    <td>{tx.reference || "—"}</td>
                    <td>{tx.performedBy || "System"}</td>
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
