import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, CreditCard, RefreshCw, RotateCcw, Search, ShieldX } from "lucide-react";
import { staffApi } from "../api/endpoints.js";
import { getErrorMessage } from "../api/client.js";
import { useToast } from "../context/ToastContext.jsx";
import { dateTime, money, titleCase } from "../utils/format.js";
import StatusBadge from "./StatusBadge.jsx";
import Spinner from "./Spinner.jsx";
import EmptyState from "./EmptyState.jsx";
import PaymentNotesModal from "./PaymentNotesModal.jsx";
import RejectPaymentModal from "./RejectPaymentModal.jsx";

const TABS = [
  { key: "PENDING", label: "Pending verification" },
  { key: "GCASH", label: "GCash payments" },
  { key: "CASH", label: "Cash payments" },
  { key: "VERIFICATIONS", label: "Verification log" },
];

export default function PaymentsWorkspace({
  title = "Payments",
  subtitle = "Verify GCash references, record cash, and review the audit trail.",
  api = staffApi,
}) {
  const toast = useToast();
  const [tab, setTab] = useState("PENDING");
  const [rows, setRows] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [verifyTarget, setVerifyTarget] = useState(null);
  const [refundTarget, setRefundTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);

  const load = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const [data, pending] = await Promise.all([
          tab === "PENDING"
            ? api.pendingPayments()
            : tab === "GCASH"
            ? api.gcashPayments()
            : tab === "CASH"
            ? api.cashPayments()
            : api.verifications(),
          api.pendingPayments().catch(() => []),
        ]);
        setRows(Array.isArray(data) ? data : []);
        setPendingCount(Array.isArray(pending) ? pending.length : 0);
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
  }, [load]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((row) =>
      JSON.stringify(row).toLowerCase().includes(term)
    );
  }, [rows, search]);

  const afterAction = async (message) => {
    toast.success(message);
    await load(true);
  };

  const handleVerify = async (notes) => {
    await staffApi.verifyPayment(verifyTarget.id, notes ? { notes } : {});
    await afterAction(`Payment for ${verifyTarget.orderReference} verified.`);
  };

  const handleReject = async () => {
    await load(true);
  };

  const handleRefund = async (notes) => {
    await staffApi.refundPayment(refundTarget.id, notes ? { notes } : {});
    await afterAction(`Payment for ${refundTarget.orderReference} marked as refunded.`);
  };

  const isVerificationTab = tab === "VERIFICATIONS";

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Finance</span>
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
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`tab${tab === item.key ? " is-active" : ""}`}
              onClick={() => setTab(item.key)}
            >
              {item.label}
              {item.key === "PENDING" && pendingCount > 0 && (
                <span style={{ marginLeft: 6, opacity: 0.75 }}>{pendingCount}</span>
              )}
            </button>
          ))}
        </div>
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            placeholder="Search reference, customer, status..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search payments"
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
              <span>Loading payment records...</span>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title={isVerificationTab ? "No verification actions yet" : "Nothing here right now"}
            message={
              isVerificationTab
                ? "Every verify, reject, and refund action will appear in this audit trail."
                : "New payment submissions will appear here as customers check out."
            }
          />
        ) : isVerificationTab ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Order</th>
                  <th>Action</th>
                  <th>GCash reference</th>
                  <th>Expected</th>
                  <th>Submitted</th>
                  <th>Staff</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id}>
                    <td>{dateTime(row.createdAt)}</td>
                    <td>
                      <div className="table-main">{row.orderReference}</div>
                      <div className="table-sub">{row.customerName}</div>
                    </td>
                    <td>
                      <StatusBadge
                        status={
                          row.action === "VERIFIED" ? "PAID" : row.action === "REJECTED" ? "REJECTED" : "REFUNDED"
                        }
                        label={titleCase(row.action)}
                      />
                    </td>
                    <td>{row.gcashReference || "—"}</td>
                    <td>{money(row.expectedAmount)}</td>
                    <td>{row.submittedAmount ? money(row.submittedAmount) : "—"}</td>
                    <td>{row.staffName || "—"}</td>
                    <td style={{ maxWidth: 260 }}>
                      <span className="table-sub">{row.notes || "—"}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
                  <th>GCash reference</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((payment) => (
                  <tr key={payment.id}>
                    <td>
                      <div className="table-main">{payment.orderReference}</div>
                      <div className="table-sub">{payment.method}</div>
                    </td>
                    <td>{payment.customerName}</td>
                    <td>{payment.method === "GCASH" ? "GCash" : "Cash"}</td>
                    <td>{money(payment.expectedAmount)}</td>
                    <td>{payment.submittedAmount ? money(payment.submittedAmount) : "—"}</td>
                    <td style={{ maxWidth: 180, wordBreak: "break-word" }}>{payment.gcashReference || "—"}</td>
                    <td>
                      <div style={{ display: "grid", gap: 4, justifyItems: "start" }}>
                        <StatusBadge status={payment.status} label={titleCase(payment.status)} />
                        {payment.rejectionReason && (
                          <span className="table-sub" style={{ maxWidth: 220 }}>
                            {payment.rejectionReason}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>{payment.submittedAt ? dateTime(payment.submittedAt) : "—"}</td>
                    <td>
                      <div className="table-actions">
                        {payment.status === "PENDING_VERIFICATION" && (
                          <>
                            <button
                              type="button"
                              className="btn btn--success-soft btn--sm"
                              onClick={() => setVerifyTarget(payment)}
                            >
                              <CheckCircle2 size={14} /> Verify
                            </button>
                            <button
                              type="button"
                              className="btn btn--danger-soft btn--sm"
                              onClick={() => setRejectTarget(payment)}
                            >
                              <ShieldX size={14} /> Reject
                            </button>
                          </>
                        )}
                        {payment.status === "PAID" && (
                          <button
                            type="button"
                            className="btn btn--outline btn--sm"
                            onClick={() => setRefundTarget(payment)}
                          >
                            <RotateCcw size={14} /> Refund
                          </button>
                        )}
                        {!["PENDING_VERIFICATION", "PAID"].includes(payment.status) && (
                          <span className="table-sub">No action</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <PaymentNotesModal
        open={Boolean(verifyTarget)}
        onClose={() => setVerifyTarget(null)}
        onSubmit={handleVerify}
        title="Verify GCash payment"
        subtitle={
          verifyTarget
            ? `${verifyTarget.orderReference} · ${verifyTarget.gcashReference} · ${money(verifyTarget.expectedAmount)}`
            : ""
        }
        label="Verification notes (optional)"
        placeholder="e.g. Matched reference in GCash transaction history"
        confirmLabel="Verify payment"
        tone="success"
        icon={CheckCircle2}
      />

      <PaymentNotesModal
        open={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        onSubmit={handleRefund}
        title="Mark payment as refunded"
        subtitle={refundTarget ? `${refundTarget.orderReference} · ${money(refundTarget.expectedAmount)}` : ""}
        label="Refund notes (optional)"
        placeholder="e.g. Order cancelled after payment; refunded via GCash"
        confirmLabel="Mark refunded"
        tone="danger"
        icon={RotateCcw}
      />

      <RejectPaymentModal
        open={Boolean(rejectTarget)}
        payment={rejectTarget}
        onClose={() => setRejectTarget(null)}
        onDone={handleReject}
      />
    </>
  );
}
