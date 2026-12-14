import { useCallback, useEffect, useMemo, useState } from "react";
import { Eye, RefreshCw, Search, ShoppingBag } from "lucide-react";
import { staffApi } from "../api/endpoints.js";
import { getErrorMessage } from "../api/client.js";
import { useToast } from "../context/ToastContext.jsx";
import { dateTime, money, titleCase } from "../utils/format.js";
import StatusBadge from "./StatusBadge.jsx";
import Modal from "./Modal.jsx";
import Spinner from "./Spinner.jsx";
import EmptyState from "./EmptyState.jsx";
import OrderDetailPanel from "./OrderDetailPanel.jsx";
import OrderActions from "./OrderActions.jsx";
import CashPaymentModal from "./CashPaymentModal.jsx";

const TABS = ["ALL", "ACTIVE", "PENDING", "ACCEPTED", "PREPARING", "READY_FOR_PICKUP", "COMPLETED", "CANCELLED"];

export default function OrdersWorkspace({
  title = "Orders",
  subtitle = "Manage incoming orders and pickup progress.",
  api = staffApi,
}) {
  const toast = useToast();
  const [tab, setTab] = useState("ACTIVE");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [cashOrder, setCashOrder] = useState(null);

  const load = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const data = await api.orders(tab === "ALL" ? undefined : tab);
        setOrders(Array.isArray(data) ? data : []);
        setError("");
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [tab, api]
  );

  useEffect(() => {
    load();
    const interval = setInterval(() => load(true), 45000);
    return () => clearInterval(interval);
  }, [load]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return orders;
    return orders.filter(
      (order) =>
        order.reference.toLowerCase().includes(term) ||
        (order.customerName || "").toLowerCase().includes(term) ||
        (order.contactNumber || "").toLowerCase().includes(term) ||
        (order.items || []).some((item) => item.productName.toLowerCase().includes(term))
    );
  }, [orders, search]);

  const applyStatus = async (status, reason) => {
    if (!selected) return;
    setBusy(true);
    try {
      const updated = await staffApi.updateStatus(selected.id, {
        status,
        cancellationReason: reason,
        note: reason,
      });
      setSelected(updated);
      setOrders((current) => current.map((order) => (order.id === updated.id ? updated : order)));
      toast.success(`Order ${updated.reference} is now ${titleCase(updated.status)}.`);
      if (tab !== "ALL" && tab !== "ACTIVE") load(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
      throw err;
    } finally {
      setBusy(false);
    }
  };

  const handleCashDone = () => {
    load(true);
    if (selected) {
      staffApi
        .order(selected.id)
        .then((fresh) => setSelected(fresh))
        .catch(() => {});
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Operations</span>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--outline btn--sm" onClick={() => load(true)} disabled={refreshing}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      <div className="toolbar">
        <div className="tabs">
          {TABS.map((key) => (
            <button
              key={key}
              type="button"
              className={`tab${tab === key ? " is-active" : ""}`}
              onClick={() => setTab(key)}
            >
              {key === "ALL" ? "All" : titleCase(key)}
            </button>
          ))}
        </div>
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            placeholder="Search reference, customer, item..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search orders"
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
              <span>Loading orders...</span>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="No orders in this view"
            message="Try another status tab or clear your search."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Pickup</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <div className="table-main">{order.reference}</div>
                      <div className="table-sub">{dateTime(order.createdAt)}</div>
                    </td>
                    <td>
                      <div className="table-main">{order.customerName}</div>
                      <div className="table-sub">{order.contactNumber}</div>
                    </td>
                    <td>
                      <div className="table-main">{order.items?.length || 0} line(s)</div>
                      <div className="table-sub">
                        {(order.items || []).reduce((sum, item) => sum + item.quantity, 0)} item(s)
                      </div>
                    </td>
                    <td>{dateTime(order.pickupTime)}</td>
                    <td>
                      <strong>{money(order.total)}</strong>
                    </td>
                    <td>
                      <div style={{ display: "grid", gap: 4, justifyItems: "start" }}>
                        <span className="table-sub">{order.paymentMethod === "GCASH" ? "GCash" : "Cash"}</span>
                        <StatusBadge status={order.paymentStatus} label={titleCase(order.paymentStatus)} />
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={order.status} />
                    </td>
                    <td>
                      <button type="button" className="btn btn--outline btn--sm" onClick={() => setSelected(order)}>
                        <Eye size={14} /> Manage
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
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Order details"
        subtitle={selected ? `${selected.reference} · ${selected.customerName}` : ""}
        size="wide"
      >
        {selected && (
          <OrderDetailPanel
            order={selected}
            actions={
              <OrderActions
                order={selected}
                busy={busy}
                onStatus={applyStatus}
                onCash={(order) => setCashOrder(order)}
              />
            }
          />
        )}
      </Modal>

      <CashPaymentModal
        open={Boolean(cashOrder)}
        order={cashOrder}
        onClose={() => setCashOrder(null)}
        onDone={handleCashDone}
      />
    </>
  );
}
