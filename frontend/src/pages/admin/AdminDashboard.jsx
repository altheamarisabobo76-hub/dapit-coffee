import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  BadgeDollarSign,
  Boxes,
  CreditCard,
  PackageX,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { adminApi } from "../../api/endpoints.js";
import { getErrorMessage } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import { compactMoney, dateTime, money } from "../../utils/format.js";
import StatCard from "../../components/StatCard.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import Spinner from "../../components/Spinner.jsx";

export default function AdminDashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const fresh = await adminApi.dashboard();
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
    const interval = setInterval(() => load(true), 60000);
    return () => clearInterval(interval);
  }, [load]);

  if (loading) {
    return (
      <div className="loading-screen">
        <div>
          <Spinner large />
          <span>Pulling together today's numbers...</span>
        </div>
      </div>
    );
  }

  const summary = data?.summary || {};
  const sales = data?.sales || {};
  const chartData = (sales.revenueByDay || []).map((day) => ({
    name: day.label,
    revenue: Number(day.revenue || 0),
    orders: day.orders,
  }));

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Business overview</span>
          <h1>Administrator dashboard</h1>
          <p>Revenue, order flow, payment verification, and stock health in one place.</p>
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
          <Link to="/admin/reports" className="btn btn--primary btn--sm">
            <TrendingUp size={15} /> Open reports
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
          label="Total revenue"
          value={money(summary.totalRevenue)}
          hint={`${money(summary.todayRevenue)} today`}
          icon={BadgeDollarSign}
          dark
        />
        <StatCard
          label="Total orders"
          value={summary.totalOrders ?? 0}
          hint={`${summary.todayOrders ?? 0} placed today`}
          icon={ShoppingBag}
        />
        <StatCard
          label="Active orders"
          value={summary.activeOrders ?? 0}
          hint={`${summary.pendingOrders ?? 0} waiting for acceptance`}
          icon={CreditCard}
        />
        <StatCard
          label="Payments to verify"
          value={summary.pendingPayments ?? 0}
          hint="GCash references in the queue"
          icon={CreditCard}
        />
      </div>

      <div className="stat-grid">
        <StatCard label="Customers" value={summary.totalCustomers ?? 0} hint="Registered accounts" icon={Users} />
        <StatCard label="Staff" value={summary.totalStaff ?? 0} hint="Baristas and staff accounts" icon={Users} />
        <StatCard label="Active products" value={summary.totalProducts ?? 0} hint="Live on the menu" icon={ShoppingBag} />
        <StatCard
          label="Stock warnings"
          value={`${summary.lowStockCount ?? 0} low · ${summary.outOfStockCount ?? 0} out`}
          hint={`${summary.openAlerts ?? 0} open alert(s)`}
          icon={Boxes}
        />
      </div>

      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="chart-card">
          <div className="chart-card__head">
            <div>
              <h3>Revenue, last 7 days</h3>
              <p>Paid orders only, in Philippine pesos.</p>
            </div>
            <span className="badge badge--success">{money(sales.totalRevenue)}</span>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#efe7df" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#7b6a5e" }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: "#7b6a5e" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value) => compactMoney(value)}
                />
                <Tooltip
                  formatter={(value, name) => (name === "revenue" ? money(value) : value)}
                  contentStyle={{ borderRadius: 12, border: "1px solid #e7ddd3", fontSize: 12 }}
                />
                <Bar dataKey="revenue" fill="#b87955" radius={[7, 7, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="summary-row" style={{ borderTop: "1px solid var(--line)", marginTop: 8 }}>
            <span>Paid orders in range</span>
            <strong>{sales.paidOrders ?? 0}</strong>
          </div>
          <div className="summary-row">
            <span>Average order value</span>
            <strong>{money(sales.averageOrderValue)}</strong>
          </div>
        </div>

        <div className="card card--flush">
          <div className="card__header">
            <div>
              <span className="card__title">Top products</span>
              <span className="card__subtitle">By paid revenue in the last 7 days</span>
            </div>
            <Link to="/admin/reports" className="btn btn--ghost btn--sm">
              Reports <ArrowRight size={14} />
            </Link>
          </div>
          {(sales.topProducts || []).length === 0 ? (
            <div className="table-empty">No paid orders in this window yet.</div>
          ) : (
            <div className="card__body stack stack--sm">
              {(sales.topProducts || []).slice(0, 6).map((product, index) => {
                const max = Number(sales.topProducts?.[0]?.revenue || 1);
                return (
                  <div key={product.name}>
                    <div className="split" style={{ gap: 8 }}>
                      <span style={{ fontSize: 13, fontWeight: 600 }}>
                        {index + 1}. {product.name}
                      </span>
                      <strong style={{ fontSize: 13 }}>{money(product.revenue)}</strong>
                    </div>
                    <div style={{ height: 7, borderRadius: 99, background: "#f1eae3", marginTop: 5 }}>
                      <div
                        style={{
                          width: `${Math.max(4, Math.round((Number(product.revenue) / max) * 100))}%`,
                          height: "100%",
                          borderRadius: 99,
                          background: "linear-gradient(90deg, #b87955, #6f4935)",
                        }}
                      />
                    </div>
                    <span className="help">{product.quantity} sold</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="card card--flush">
          <div className="card__header">
            <div>
              <span className="card__title">Recent orders</span>
              <span className="card__subtitle">Newest first</span>
            </div>
            <Link to="/admin/orders" className="btn btn--ghost btn--sm">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          {(data?.recentOrders || []).length === 0 ? (
            <div className="table-empty">No orders yet.</div>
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
                      <td>
                        <StatusBadge status={order.status} />
                      </td>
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
              <span className="card__title">Needs attention</span>
              <span className="card__subtitle">Payments and low stock</span>
            </div>
            <Link to="/admin/inventory" className="btn btn--ghost btn--sm">
              Inventory <ArrowRight size={14} />
            </Link>
          </div>
          <div className="card__body stack stack--sm">
            {(data?.pendingPayments || []).length === 0 && (data?.openAlerts || []).length === 0 && (
              <div className="table-empty" style={{ padding: 18 }}>
                Nothing urgent. Everything is verified and stocked.
              </div>
            )}
            {(data?.pendingPayments || []).map((payment) => (
              <div key={`payment-${payment.id}`} className="alert-row">
                <span className="alert-row__icon alert-row__icon--warning">
                  <CreditCard size={15} />
                </span>
                <div style={{ flex: 1 }}>
                  <strong>{payment.orderReference}</strong>
                  <p>
                    {payment.customerName} · {payment.gcashReference} · {money(payment.expectedAmount)}
                  </p>
                </div>
                <Link to="/admin/payments" className="btn btn--outline btn--sm">
                  Verify
                </Link>
              </div>
            ))}
            {(data?.openAlerts || []).map((alert) => (
              <div key={`alert-${alert.id}`} className="alert-row">
                <span
                  className={`alert-row__icon ${
                    alert.alertType === "OUT_OF_STOCK" ? "alert-row__icon--danger" : "alert-row__icon--warning"
                  }`}
                >
                  {alert.alertType === "OUT_OF_STOCK" ? <PackageX size={15} /> : <AlertTriangle size={15} />}
                </span>
                <div style={{ flex: 1 }}>
                  <strong>{alert.itemName}</strong>
                  <p>{alert.message}</p>
                </div>
                <Link to="/admin/inventory" className="btn btn--outline btn--sm">
                  Restock
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
