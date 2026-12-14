import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Coffee, RefreshCw, Search, ShoppingBag } from "lucide-react";
import { orderApi } from "../api/endpoints.js";
import { getErrorMessage } from "../api/client.js";
import { dateTime, money } from "../utils/format.js";
import { useToast } from "../context/ToastContext.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Spinner from "../components/Spinner.jsx";

const TABS = [
  { key: "ALL", label: "All orders" },
  { key: "ACTIVE", label: "Active" },
  { key: "COMPLETED", label: "Completed" },
  { key: "CANCELLED", label: "Cancelled" },
];

const ACTIVE = ["PENDING", "ACCEPTED", "PREPARING", "READY_FOR_PICKUP"];

export default function MyOrders() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("ALL");
  const [search, setSearch] = useState("");

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      else setRefreshing(true);
      try {
        const data = await orderApi.myOrders();
        setOrders(Array.isArray(data) ? data : []);
        setError("");
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    load();
    const interval = setInterval(() => load(true), 45000);
    return () => clearInterval(interval);
  }, [load]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return orders.filter((order) => {
      const tabMatch =
        tab === "ALL" ||
        (tab === "ACTIVE" && ACTIVE.includes(order.status)) ||
        order.status === tab;
      const searchMatch =
        !term ||
        order.reference.toLowerCase().includes(term) ||
        (order.customerName || "").toLowerCase().includes(term) ||
        (order.items || []).some((item) => item.productName.toLowerCase().includes(term));
      return tabMatch && searchMatch;
    });
  }, [orders, tab, search]);

  const handleRefresh = () => {
    load(true);
    toast.info("Order list refreshed.");
  };

  return (
    <div className="page">
      <div className="container">
        <div className="page-head">
          <div>
            <span className="eyebrow">Your history</span>
            <h1>My orders</h1>
            <p>Track pickup progress, review payments, and reorder your favourites.</p>
          </div>
          <div className="page-head__actions">
            <button type="button" className="btn btn--outline btn--sm" onClick={handleRefresh} disabled={refreshing}>
              <RefreshCw size={15} className={refreshing ? "spin" : ""} /> Refresh
            </button>
            <Link to="/menu" className="btn btn--primary btn--sm">
              <Coffee size={15} /> Order again
            </Link>
          </div>
        </div>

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
                {item.key === "ACTIVE" && (
                  <span style={{ marginLeft: 6, opacity: 0.7 }}>
                    {orders.filter((order) => ACTIVE.includes(order.status)).length}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="search-box">
            <Search size={16} />
            <input
              className="input"
              placeholder="Search reference, item..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search your orders"
            />
          </div>
        </div>

        {error && (
          <div className="alert-strip alert-strip--danger" style={{ marginBottom: 18 }}>
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="loading-screen">
            <div>
              <Spinner large />
              <span>Brewing your order history...</span>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title={orders.length === 0 ? "No orders yet" : "No orders match this filter"}
            message={
              orders.length === 0
                ? "Your first cup is waiting. Browse the menu, build a cart, and check out when you are ready."
                : "Try another tab or clear your search."
            }
            action={
              <Link to="/menu" className="btn btn--primary">
                Browse the menu <ArrowRight size={16} />
              </Link>
            }
          />
        ) : (
          <div className="orders-list">
            {filtered.map((order) => (
              <Link key={order.id} to={`/my-orders/${order.id}`} className="order-card">
                <div>
                  <div className="split" style={{ justifyContent: "flex-start", gap: 10 }}>
                    <span className="order-card__ref">{order.reference}</span>
                    <StatusBadge status={order.status} />
                    <StatusBadge
                      status={order.paymentStatus}
                      label={order.paymentStatus.replace(/_/g, " ")}
                    />
                  </div>
                  <div className="order-meta">
                    <span>
                      {order.items?.length || 0} item(s) ·{" "}
                      {order.items
                        ?.slice(0, 2)
                        .map((item) => `${item.quantity}× ${item.productName}`)
                        .join(", ")}
                      {(order.items?.length || 0) > 2 ? "..." : ""}
                    </span>
                    <span>Placed {dateTime(order.createdAt)}</span>
                    <span>Pickup {dateTime(order.pickupTime)}</span>
                    <span>{order.paymentMethod === "GCASH" ? "GCash" : "Cash on pickup"}</span>
                  </div>
                </div>
                <div className="order-card__right">
                  <span className="order-total">{money(order.total)}</span>
                  <span className="btn btn--outline btn--sm">
                    View details <ArrowRight size={14} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
