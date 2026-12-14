import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  BadgeDollarSign,
  ChefHat,
  Clock,
  CreditCard,
  PackageX,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import { staffApi } from "../../api/endpoints.js";
import { getErrorMessage } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import { dateTime, money } from "../../utils/format.js";
import StatCard from "../../components/StatCard.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import Spinner from "../../components/Spinner.jsx";

export default function StaffDashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const fresh = await staffApi.dashboard();
      setData(fresh);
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
    const interval = setInterval(() => load(true), 30000);
    return () => clearInterval(interval);
  }, [load]);

  const summary = data?.summary || {};

  if (loading) {
    return (
      <div className="loading-screen">
        <div>
          <Spinner large />
          <span>Opening the counter...</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Today at the counter</span>
          <h1>Staff dashboard</h1>
          <p>Live order queue, payment verification, and stock warnings for your shift.</p>
        </div>
        <div className="page-head__actions">
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={() => {
              load(true);
              toast.info("Dashboard refreshed.");
            }}
            disabled={refreshing}
          >
            <RefreshCw size={15} /> Refresh
          </button>
          <Link to="/staff/orders" className="btn btn--primary btn--sm">
            <ShoppingBag size={15} /> Open order queue
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert-strip alert-strip--danger">
          <span>{error}</span>
        </div>
      )}

      <div className="stat-grid">
        <StatCard
          label="Today's orders"
          value={summary.todayOrders ?? 0}
          hint={`${summary.incomingOrders ?? 0} waiting for acceptance`}
          icon={ShoppingBag}
        />
        <StatCard
          label="Today's revenue"
          value={money(summary.todayRevenue)}
          hint="Paid orders recorded today"
          icon={TrendingUp}
          dark
        />
        <StatCard
          label="In preparation"
          value={summary.preparingOrders ?? 0}
          hint={`${summary.readyOrders ?? 0} ready for pickup`}
          icon={ChefHat}
        />
        <StatCard
          label="Payments to verify"
          value={summary.pendingPayments ?? 0}
          hint="GCash references waiting"
          icon={CreditCard}
        />
      </div>

      <div className="quick-actions">
        <Link to="/staff/orders" className="quick-action">
          <span className="quick-action__icon"><Clock size={17} /></span>
          <strong>Accept incoming orders</strong>
          <span>{summary.incomingOrders ?? 0} order(s) waiting</span>
        </Link>
        <Link to="/staff/payments" className="quick-action">
          <span className="quick-action__icon"><CheckIcon /></span>
          <strong>Verify GCash</strong>
          <span>{summary.pendingPayments ?? 0} pending reference(s)</span>
        </Link>
        <Link to="/staff/alerts" className="quick-action">
          <span className="quick-action__icon"><AlertTriangle size={17} /></span>
          <strong>Stock alerts</strong>
          <span>{summary.openAlerts ?? 0} open warning(s)</span>
        </Link>
        <Link to="/staff/orders" className="quick-action">
          <span className="quick-action__icon"><ShoppingBag size={17} /></span>
          <strong>Ready for pickup</strong>
          <span>{summary.readyOrders ?? 0} order(s) on the counter</span>
        </Link>
      </div>

      <div className="grid-2">
        <div className="card card--flush">
          <div className="card__header">
            <div>
              <span className="card__title">Recent orders</span>
              <span className="card__subtitle">Latest activity across the shop</span>
            </div>
            <Link to="/staff/orders" className="btn btn--ghost btn--sm">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          {(data?.recentOrders || []).length === 0 ? (
            <div className="table-empty">No orders have been placed yet.</div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.recentOrders || []).slice(0, 8).map((order) => (
                    <tr key={order.id}>
                      <td>
                        <div className="table-main">{order.reference}</div>
                        <div className="table-sub">{dateTime(order.createdAt)}</div>
                      </td>
                      <td>{order.customerName}</td>
                      <td>{money(order.total)}</td>
                      <td><StatusBadge status={order.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card card--flush">
          <div className="card__header">
            <div>
              <span className="card__title">Payments awaiting verification</span>
              <span className="card__subtitle">Verify against the GCash transaction list</span>
            </div>
            <Link to="/staff/payments" className="btn btn--ghost btn--sm">
              Review <ArrowRight size={14} />
            </Link>
          </div>
          {(data?.pendingPayments || []).length === 0 ? (
            <div className="table-empty">No GCash references are waiting. You are all caught up.</div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Reference</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.pendingPayments || []).map((payment) => (
                    <tr key={payment.id}>
                      <td className="table-main">{payment.orderReference}</td>
                      <td>{payment.customerName}</td>
                      <td style={{ maxWidth: 150, wordBreak: "break-word" }}>{payment.gcashReference}</td>
                      <td><strong>{money(payment.expectedAmount)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="card card--flush">
          <div className="card__header">
            <div>
              <span className="card__title">Low / out of stock</span>
              <span className="card__subtitle">Flagged by automatic inventory checks</span>
            </div>
            <Link to="/staff/alerts" className="btn btn--ghost btn--sm">
              Stock alerts <ArrowRight size={14} />
            </Link>
          </div>
          {(data?.lowStockItems || []).length === 0 ? (
            <div className="table-empty">All ingredients are above their minimum levels.</div>
          ) : (
            <div className="card__body alert-list">
              {(data?.lowStockItems || []).map((item) => (
                <div key={item.id} className="alert-row">
                  <span
                    className={`alert-row__icon ${
                      item.outOfStock ? "alert-row__icon--danger" : "alert-row__icon--warning"
                    }`}
                  >
                    {item.outOfStock ? <PackageX size={15} /> : <AlertTriangle size={15} />}
                  </span>
                  <div>
                    <strong>{item.name}</strong>
                    <p>
                      {Number(item.currentStock)} {item.unit} left · minimum {Number(item.minimumStock)} {item.unit}
                    </p>
                  </div>
                  <span className={`badge badge--${item.outOfStock ? "danger" : "warning"}`}>
                    {item.outOfStock ? "Out" : "Low"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card card--flush">
          <div className="card__header">
            <div>
              <span className="card__title">Open stock warnings</span>
              <span className="card__subtitle">Deduplicated alerts from inventory events</span>
            </div>
            <span className="badge badge--warning">{summary.openAlerts ?? 0} open</span>
          </div>
          {(data?.openAlerts || []).length === 0 ? (
            <div className="table-empty">No open alerts. Nice and quiet.</div>
          ) : (
            <div className="card__body alert-list">
              {(data?.openAlerts || []).map((alert) => (
                <div key={alert.id} className="alert-row">
                  <span
                    className={`alert-row__icon ${
                      alert.alertType === "OUT_OF_STOCK" ? "alert-row__icon--danger" : "alert-row__icon--warning"
                    }`}
                  >
                    <AlertTriangle size={15} />
                  </span>
                  <div>
                    <strong>{alert.itemName}</strong>
                    <p>{alert.message}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function CheckIcon() {
  return <BadgeDollarSign size={17} />;
}
