import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Ban, CheckCircle2, Clock, RefreshCw, Smartphone } from "lucide-react";
import { orderApi } from "../api/endpoints.js";
import { getErrorMessage } from "../api/client.js";
import { useToast } from "../context/ToastContext.jsx";
import { dateTime, money } from "../utils/format.js";
import OrderDetailPanel from "../components/OrderDetailPanel.jsx";
import GcashSubmitForm from "../components/GcashSubmitForm.jsx";
import CancelOrderModal from "../components/CancelOrderModal.jsx";
import { LoadingScreen } from "../components/Spinner.jsx";
import EmptyState from "../components/EmptyState.jsx";
import StatusBadge from "../components/StatusBadge.jsx";

export default function OrderDetail() {
  const { id } = useParams();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [cancelOpen, setCancelOpen] = useState(false);

  const load = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const data = await orderApi.get(id);
        setOrder(data);
        setError("");
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id]
  );

  useEffect(() => {
    load();
    const interval = setInterval(() => load(true), 30000);
    return () => clearInterval(interval);
  }, [load]);

  const handleSubmitted = async () => {
    await load(true);
    toast.success("GCash reference submitted. Staff will verify it shortly.");
  };

  const handleCancel = async (reason) => {
    try {
      const updated = await orderApi.cancel(id, { reason });
      setOrder(updated);
      toast.success("Order cancelled. Ingredients were restored where eligible.");
    } catch (err) {
      toast.error(getErrorMessage(err));
      throw err;
    }
  };

  if (loading) return <LoadingScreen label="Fetching your order..." />;

  if (error || !order) {
    return (
      <div className="page container">
        <EmptyState
          title="Order not found"
          message={error || "This order may have been removed or belongs to another account."}
          action={
            <Link to="/my-orders" className="btn btn--primary">
              Back to my orders
            </Link>
          }
        />
      </div>
    );
  }

  const canCancel = ["PENDING", "ACCEPTED"].includes(order.status);
  const canSubmitGcash =
    order.paymentMethod === "GCASH" &&
    ["UNPAID", "REJECTED"].includes(order.paymentStatus) &&
    order.status !== "CANCELLED";
  const pendingVerification = order.paymentStatus === "PENDING_VERIFICATION";
  const paid = order.paymentStatus === "PAID";

  return (
    <div className="page">
      <div className="container">
        <div className="split" style={{ marginBottom: 20 }}>
          <Link to="/my-orders" className="btn btn--ghost btn--sm" style={{ paddingLeft: 0 }}>
            <ArrowLeft size={15} /> Back to my orders
          </Link>
          <button type="button" className="btn btn--outline btn--sm" onClick={() => load(true)} disabled={refreshing}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>

        <div className="order-layout">
          <div className="stack">
            <OrderDetailPanel
              order={order}
              actions={
                <>
                  {canCancel && (
                    <button type="button" className="btn btn--danger-soft btn--sm" onClick={() => setCancelOpen(true)}>
                      <Ban size={15} /> Cancel order
                    </button>
                  )}
                  {paid && (
                    <span className="badge badge--success">
                      <CheckCircle2 size={12} /> Payment confirmed
                    </span>
                  )}
                  {pendingVerification && (
                    <span className="badge badge--warning">
                      <Clock size={12} /> Waiting for staff verification
                    </span>
                  )}
                </>
              }
            />

            {canSubmitGcash && (
              <div className="card">
                <div className="card__header">
                  <div>
                    <span className="card__title">
                      <Smartphone size={16} style={{ verticalAlign: "-3px" }} />{" "}
                      {order.paymentStatus === "REJECTED" ? "Resubmit your GCash payment" : "Submit your GCash payment"}
                    </span>
                    <span className="card__subtitle">
                      {money(order.total)} due for order {order.reference}
                    </span>
                  </div>
                  <StatusBadge status={order.paymentStatus} />
                </div>
                <div className="card__body">
                  {order.payment?.rejectionReason && (
                    <div className="alert-strip alert-strip--danger" style={{ marginBottom: 16 }}>
                      <span>
                        <strong>Previous payment was rejected:</strong> {order.payment.rejectionReason}
                      </span>
                    </div>
                  )}
                  <GcashSubmitForm order={order} onSubmitted={handleSubmitted} />
                </div>
              </div>
            )}

            {pendingVerification && (
              <div className="alert-strip alert-strip--info">
                <Clock size={16} />
                <span>
                  Your GCash reference <strong>{order.payment?.gcashReference}</strong> was submitted on{" "}
                  {dateTime(order.payment?.submittedAt)}. Our staff will verify it against the shop transaction
                  records. You will receive a notification once it is confirmed.
                </span>
              </div>
            )}
          </div>

          <aside className="card summary-card">
            <h3 style={{ fontSize: 21, marginBottom: 4 }}>Need help?</h3>
            <p className="help" style={{ marginBottom: 16 }}>
              Show this reference at the counter when picking up.
            </p>
            <div className="summary-row">
              <span>Reference</span>
              <strong>{order.reference}</strong>
            </div>
            <div className="summary-row">
              <span>Pickup</span>
              <span>{dateTime(order.pickupTime)}</span>
            </div>
            <div className="summary-row">
              <span>Contact</span>
              <span>{order.contactNumber}</span>
            </div>
            <div className="summary-row summary-row--total">
              <span>Total</span>
              <strong>{money(order.total)}</strong>
            </div>
            <div className="alert-strip alert-strip--info" style={{ marginTop: 16 }}>
              <Clock size={15} />
              <span>
                Orders move from received → preparing → ready for pickup. Refresh this page to see the latest
                status.
              </span>
            </div>
            <Link to="/menu" className="btn btn--outline btn--block" style={{ marginTop: 14 }}>
              Order something else
            </Link>
          </aside>
        </div>

        <CancelOrderModal
          open={cancelOpen}
          order={order}
          onClose={() => setCancelOpen(false)}
          onConfirm={handleCancel}
        />
      </div>
    </div>
  );
}
