import { useMemo, useState } from "react";
import { Ban, CheckCircle2, ChefHat, Play, ThumbsUp } from "lucide-react";
import CancelOrderModal from "./CancelOrderModal.jsx";

const NEXT_ACTIONS = {
  PENDING: { status: "ACCEPTED", label: "Accept order", icon: ThumbsUp },
  ACCEPTED: { status: "PREPARING", label: "Start preparing", icon: Play },
  PREPARING: { status: "READY_FOR_PICKUP", label: "Mark ready", icon: ChefHat },
  READY_FOR_PICKUP: { status: "COMPLETED", label: "Complete order", icon: CheckCircle2 },
};

export default function OrderActions({ order, busy, onStatus, onCash, compact = false }) {
  const [cancelOpen, setCancelOpen] = useState(false);
  const next = useMemo(() => NEXT_ACTIONS[order?.status], [order?.status]);

  if (!order) return null;
  const closed = order.status === "COMPLETED" || order.status === "CANCELLED";
  const canCancel = !closed;
  const canRecordCash =
    order.paymentMethod === "CASH" &&
    !closed &&
    !["PAID", "REFUNDED"].includes(order.paymentStatus);

  const completeBlocked = next?.status === "COMPLETED" && order.paymentStatus !== "PAID";

  return (
    <>
      <div className="table-actions">
        {next && (
          <button
            type="button"
            className="btn btn--success btn--sm"
            disabled={busy || completeBlocked}
            title={completeBlocked ? "Record and verify payment first" : undefined}
            onClick={() => onStatus(next.status)}
          >
            <next.icon size={15} /> {compact ? next.label.replace(" order", "") : next.label}
          </button>
        )}
        {canRecordCash && (
          <button type="button" className="btn btn--outline btn--sm" disabled={busy} onClick={() => onCash(order)}>
            Record cash
          </button>
        )}
        {!closed && order.paymentStatus === "PENDING_VERIFICATION" && (
          <span className="badge badge--warning">GCash pending verification</span>
        )}
        {canCancel && (
          <button
            type="button"
            className="btn btn--danger-soft btn--sm"
            disabled={busy}
            onClick={() => setCancelOpen(true)}
          >
            <Ban size={15} /> Cancel
          </button>
        )}
        {closed && <span className="badge badge--neutral">No further actions</span>}
      </div>

      <CancelOrderModal
        open={cancelOpen}
        order={order}
        onClose={() => setCancelOpen(false)}
        onConfirm={(reason) => onStatus("CANCELLED", reason)}
      />
    </>
  );
}
