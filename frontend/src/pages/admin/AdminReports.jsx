import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Boxes,
  CreditCard,
  Download,
  Printer,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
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
import {
  compactMoney,
  dateOnly,
  dateTime,
  downloadBlob,
  downloadCsv,
  money,
  number,
  titleCase,
} from "../../utils/format.js";
import StatCard from "../../components/StatCard.jsx";
import Spinner from "../../components/Spinner.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";

const TABS = [
  { key: "SALES", label: "Sales", icon: TrendingUp },
  { key: "INVENTORY", label: "Inventory", icon: Boxes },
  { key: "PAYMENTS", label: "Payments", icon: CreditCard },
  { key: "ORDERS", label: "Orders", icon: ShoppingBag },
];

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const daysAgo = (days) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

export default function AdminReports() {
  const toast = useToast();
  const [tab, setTab] = useState("SALES");
  const [from, setFrom] = useState(daysAgo(29));
  const [to, setTo] = useState(today());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState("");

  const load = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        let result;
        if (tab === "SALES") result = await adminApi.salesReport({ from, to });
        else if (tab === "INVENTORY") result = await adminApi.inventoryReport();
        else if (tab === "PAYMENTS") result = await adminApi.paymentsReport();
        else result = await adminApi.ordersReport();
        setData(result);
        setError("");
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [tab, from, to]
  );

  useEffect(() => {
    load();
  }, [load]);

  const chartData = useMemo(
    () =>
      (data?.revenueByDay || []).map((day) => ({
        name: day.label,
        revenue: Number(day.revenue || 0),
        orders: day.orders,
      })),
    [data]
  );

  const exportProducts = () => {
    if (!data) return;
    const ok = downloadCsv(
      `dapit-top-products-${from}-to-${to}.csv`,
      data.topProducts || [],
      [
        { key: "name", label: "Product" },
        { key: "quantity", label: "Quantity" },
        { key: "revenue", label: "Revenue" },
      ]
    );
    toast[ok ? "success" : "warning"](ok ? "Product report downloaded." : "No rows to export.");
  };

  const exportServer = async (format) => {
    setExporting(format);
    try {
      const response = await adminApi.salesExport({ from, to, format });
      const extension = format === "pdf" ? "pdf" : "csv";
      downloadBlob(response.data, `dapit-sales-${from}-to-${to}.${extension}`);
      toast.success(`Sales ${format.toUpperCase()} downloaded.`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setExporting("");
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Insights</span>
          <h1>Reports</h1>
          <p>Every figure is aggregated from live MySQL records — no static sample data.</p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--outline btn--sm" onClick={() => load(true)} disabled={refreshing}>
            <RefreshCw size={15} /> Refresh
          </button>
          {tab === "SALES" && (
            <>
              <button type="button" className="btn btn--outline btn--sm" onClick={exportProducts}>
                <Download size={15} /> Products CSV
              </button>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => exportServer("csv")}
                disabled={exporting !== ""}
              >
                <Download size={15} /> Sales CSV
              </button>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => exportServer("pdf")}
                disabled={exporting !== ""}
              >
                <Download size={15} /> Sales PDF
              </button>
              <button type="button" className="btn btn--primary btn--sm" onClick={() => window.print()}>
                <Printer size={15} /> Print
              </button>
            </>
          )}
        </div>
      </div>

      <div className="toolbar">
        <div className="tabs">
          {TABS.map((entry) => (
            <button
              key={entry.key}
              type="button"
              className={`tab${tab === entry.key ? " is-active" : ""}`}
              onClick={() => setTab(entry.key)}
            >
              {entry.label}
            </button>
          ))}
        </div>
        {tab === "SALES" && (
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <label className="help" htmlFor="report-from">From</label>
            <input
              id="report-from"
              type="date"
              className="input"
              style={{ width: 160 }}
              value={from}
              max={to}
              onChange={(event) => setFrom(event.target.value)}
            />
            <label className="help" htmlFor="report-to">To</label>
            <input
              id="report-to"
              type="date"
              className="input"
              style={{ width: 160 }}
              value={to}
              min={from}
              onChange={(event) => setTo(event.target.value)}
            />
          </div>
        )}
      </div>

      {error && (
        <div className="alert-strip alert-strip--danger" style={{ marginBottom: 18 }}>
          <span>{error}</span>
        </div>
      )}

      {loading || !data ? (
        <div className="loading-screen">
          <div>
            <Spinner large />
            <span>Building the report...</span>
          </div>
        </div>
      ) : tab === "SALES" ? (
        <>
          <div className="stat-grid">
            <StatCard label="Revenue in range" value={money(data.totalRevenue)} hint={`${data.paidOrders} paid order(s)`} icon={TrendingUp} dark />
            <StatCard label="Orders in range" value={data.totalOrders} hint={`${data.completedOrders} completed`} icon={ShoppingBag} />
            <StatCard label="Average order value" value={money(data.averageOrderValue)} hint="Paid orders only" icon={BarChart3} />
            <StatCard label="Cancelled" value={data.cancelledOrders} hint={`${data.paidOrders} paid`} icon={ShoppingBag} />
          </div>

          <div className="chart-card">
            <div className="chart-card__head">
              <div>
                <h3>Daily revenue</h3>
                <p>
                  {dateOnly(data.from)} – {dateOnly(data.to)}
                </p>
              </div>
              <span className="badge badge--success">PHP</span>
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
                  <Bar dataKey="revenue" fill="#b87955" radius={[7, 7, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid-2" style={{ alignItems: "start" }}>
            <div className="card card--flush">
              <div className="card__header">
                <span className="card__title">Top products</span>
              </div>
              {(data.topProducts || []).length === 0 ? (
                <div className="table-empty">No paid products in this range.</div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Quantity</th>
                        <th>Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.topProducts.map((product) => (
                        <tr key={product.name}>
                          <td className="table-main">{product.name}</td>
                          <td>{product.quantity}</td>
                          <td>
                            <strong>{money(product.revenue)}</strong>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="stack">
              <div className="card card--flush">
                <div className="card__header">
                  <span className="card__title">Revenue by category</span>
                </div>
                {(data.categoryBreakdown || []).length === 0 ? (
                  <div className="table-empty">No category revenue yet.</div>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Category</th>
                          <th>Revenue</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.categoryBreakdown.map((category) => (
                          <tr key={category.name}>
                            <td>{category.name}</td>
                            <td>
                              <strong>{money(category.revenue)}</strong>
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
                  <span className="card__title">Payment methods</span>
                </div>
                {(data.paymentBreakdown || []).length === 0 ? (
                  <div className="table-empty">No payments in range.</div>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Method</th>
                          <th>Count</th>
                          <th>Paid amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.paymentBreakdown.map((payment) => (
                          <tr key={payment.method}>
                            <td>{titleCase(payment.method)}</td>
                            <td>{payment.count}</td>
                            <td>
                              <strong>{money(payment.amount)}</strong>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="card card--flush">
            <div className="card__header">
              <span className="card__title">Order status breakdown</span>
            </div>
            <div className="card__body" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {Object.entries(data.statusBreakdown || {}).map(([status, count]) => (
                <span key={status} className="badge badge--neutral">
                  {titleCase(status)}: {count}
                </span>
              ))}
              {Object.keys(data.statusBreakdown || {}).length === 0 && (
                <span className="help">No orders in this range.</span>
              )}
            </div>
          </div>
        </>
      ) : tab === "INVENTORY" ? (
        <>
          <div className="stat-grid">
            <StatCard label="Ingredients" value={data.totalIngredients} hint={`${data.availableItems} healthy`} icon={Boxes} />
            <StatCard label="Stock value" value={money(data.totalStockValue)} hint="On-hand × unit cost" icon={TrendingUp} dark />
            <StatCard label="Low stock" value={data.lowStockCount} hint="At or below minimum" icon={Boxes} />
            <StatCard label="Out of stock" value={data.outOfStockCount} hint="Zero on hand" icon={Boxes} />
          </div>

          <div className="grid-2" style={{ alignItems: "start" }}>
            <div className="card card--flush">
              <div className="card__header">
                <span className="card__title">Needs restocking</span>
              </div>
              {(data.lowStockItems || []).length === 0 && (data.outOfStockItems || []).length === 0 ? (
                <div className="table-empty">All ingredients are above their minimums.</div>
              ) : (
                <div className="card__body alert-list">
                  {[...(data.outOfStockItems || []), ...(data.lowStockItems || [])].map((item) => (
                    <div key={item.id} className="alert-row">
                      <span className={`alert-row__icon ${item.outOfStock ? "alert-row__icon--danger" : "alert-row__icon--warning"}`}>
                        <Boxes size={15} />
                      </span>
                      <div>
                        <strong>{item.name}</strong>
                        <p>
                          {number(item.currentStock, 2)} {item.unit} left · minimum {number(item.minimumStock, 2)} {item.unit}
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
                <span className="card__title">Value by category</span>
              </div>
              {(data.valueByCategory || []).length === 0 ? (
                <div className="table-empty">No inventory value recorded.</div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Category</th>
                        <th>Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.valueByCategory.map((category) => (
                        <tr key={category.category}>
                          <td>{category.category}</td>
                          <td>
                            <strong>{money(category.value)}</strong>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="card card--flush">
            <div className="card__header">
              <span className="card__title">Full stock list</span>
              <span className="card__subtitle">{data.items?.length || 0} item(s)</span>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Category</th>
                    <th>On hand</th>
                    <th>Minimum</th>
                    <th>Unit cost</th>
                    <th>Value</th>
                    <th>Expires</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.items || []).map((item) => (
                    <tr key={item.id}>
                      <td className="table-main">{item.name}</td>
                      <td>{item.category}</td>
                      <td>
                        {number(item.currentStock, 2)} {item.unit}
                      </td>
                      <td>{number(item.minimumStock, 2)}</td>
                      <td>{money(item.unitCost)}</td>
                      <td>{money(item.stockValue)}</td>
                      <td>{item.expirationDate ? dateOnly(item.expirationDate) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : tab === "PAYMENTS" ? (
        <>
          <div className="stat-grid">
            <StatCard label="Collected" value={money(data.paidTotal)} hint={`${data.totalPayments} payment record(s)`} icon={CreditCard} dark />
            <StatCard label="GCash collected" value={money(data.gcashTotal)} hint="Verified references" icon={CreditCard} />
            <StatCard label="Cash collected" value={money(data.cashTotal)} hint="Recorded at the counter" icon={CreditCard} />
            <StatCard label="Pending verification" value={data.pendingCount} hint={`${money(data.pendingTotal)} awaiting review`} icon={CreditCard} />
          </div>

          <div className="card card--flush">
            <div className="card__header">
              <span className="card__title">Payment status mix</span>
            </div>
            <div className="card__body" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {Object.entries(data.byStatus || {}).map(([status, count]) => (
                <StatusBadge key={status} status={status} label={`${titleCase(status)}: ${count}`} />
              ))}
              <span className="badge badge--neutral">Refunded: {data.refundedCount}</span>
            </div>
          </div>

          <div className="card card--flush">
            <div className="card__header">
              <span className="card__title">Payment records</span>
              <span className="card__subtitle">Newest first</span>
            </div>
            {(data.payments || []).length === 0 ? (
              <div className="table-empty">No payments recorded yet.</div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Method</th>
                      <th>Expected</th>
                      <th>Submitted</th>
                      <th>Reference</th>
                      <th>Status</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data.payments || []).slice(0, 60).map((payment) => (
                      <tr key={payment.id}>
                        <td className="table-main">{payment.orderReference}</td>
                        <td>{payment.customerName}</td>
                        <td>{titleCase(payment.method)}</td>
                        <td>{money(payment.expectedAmount)}</td>
                        <td>{payment.submittedAmount ? money(payment.submittedAmount) : "—"}</td>
                        <td style={{ maxWidth: 170, wordBreak: "break-word" }}>{payment.gcashReference || "—"}</td>
                        <td>
                          <StatusBadge status={payment.status} />
                        </td>
                        <td>{dateTime(payment.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card card--flush">
            <div className="card__header">
              <span className="card__title">Verification audit trail</span>
            </div>
            {(data.verifications || []).length === 0 ? (
              <div className="table-empty">No verification actions yet.</div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>When</th>
                      <th>Order</th>
                      <th>Action</th>
                      <th>Reference</th>
                      <th>Expected</th>
                      <th>Submitted</th>
                      <th>Staff</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data.verifications || []).slice(0, 60).map((row) => (
                      <tr key={row.id}>
                        <td>{dateTime(row.createdAt)}</td>
                        <td>
                          <div className="table-main">{row.orderReference}</div>
                          <div className="table-sub">{row.customerName}</div>
                        </td>
                        <td>
                          <span
                            className={`badge badge--${
                              row.action === "VERIFIED" ? "success" : row.action === "REJECTED" ? "danger" : "neutral"
                            }`}
                          >
                            {titleCase(row.action)}
                          </span>
                        </td>
                        <td>{row.gcashReference || "—"}</td>
                        <td>{money(row.expectedAmount)}</td>
                        <td>{row.submittedAmount ? money(row.submittedAmount) : "—"}</td>
                        <td>{row.staffName || "—"}</td>
                        <td style={{ maxWidth: 260 }}>{row.notes || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="stat-grid stat-grid--3">
            <StatCard label="Total orders" value={data.totalOrders} hint="All time" icon={ShoppingBag} dark />
            <StatCard label="Today" value={data.todayOrders} hint="Placed since midnight" icon={ShoppingBag} />
            <StatCard label="Cancelled" value={data.cancelledOrders} hint="All time" icon={ShoppingBag} />
          </div>

          <div className="card card--flush">
            <div className="card__header">
              <span className="card__title">Orders by status</span>
            </div>
            <div className="card__body" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {Object.entries(data.byStatus || {}).map(([status, count]) => (
                <StatusBadge key={status} status={status} label={`${titleCase(status)}: ${count}`} />
              ))}
            </div>
          </div>

          <div className="card card--flush">
            <div className="card__header">
              <span className="card__title">Recent orders</span>
              <span className="card__subtitle">Latest 20</span>
            </div>
            {(data.recentOrders || []).length === 0 ? (
              <EmptyState title="No orders yet" message="Orders will appear here as soon as customers check out." />
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Customer</th>
                      <th>Items</th>
                      <th>Total</th>
                      <th>Payment</th>
                      <th>Status</th>
                      <th>Placed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data.recentOrders || []).map((order) => (
                      <tr key={order.id}>
                        <td className="table-main">{order.reference}</td>
                        <td>
                          <div>{order.customerName}</div>
                          <div className="table-sub">{order.contactNumber}</div>
                        </td>
                        <td>{order.items?.length || 0} line(s)</td>
                        <td>
                          <strong>{money(order.total)}</strong>
                        </td>
                        <td>
                          <StatusBadge status={order.paymentStatus} />
                        </td>
                        <td>
                          <StatusBadge status={order.status} />
                        </td>
                        <td>{dateTime(order.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}
