import { useState } from "react";
import { XCircle } from "lucide-react";
import Modal from "./Modal.jsx";
import Spinner from "./Spinner.jsx";

export default function CancelOrderModal({ open, order, onClose, onConfirm }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      await onConfirm(reason.trim() || "Cancelled by shop");
      setReason("");
      onClose?.();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Cancel this order?"
      subtitle={order ? `${order.reference} · ${order.customerName}` : ""}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
            Keep order
          </button>
          <button type="submit" form="cancel-order-form" className="btn btn--danger" disabled={busy}>
            {busy ? <Spinner /> : <XCircle size={16} />} Cancel order
          </button>
        </>
      }
    >
      <form id="cancel-order-form" className="stack" onSubmit={submit}>
        <div className="alert-strip alert-strip--warning">
          <span>
            Ingredients are restored automatically only for orders that are still pending or accepted.
            Paid orders may need a refund recorded separately.
          </span>
        </div>
        <div className="field">
          <label className="label" htmlFor="cancel-reason">Reason</label>
          <textarea
            id="cancel-reason"
            className="textarea"
            value={reason}
            maxLength={500}
            onChange={(event) => setReason(event.target.value)}
            placeholder="e.g. Customer requested cancellation"
          />
        </div>
      </form>
    </Modal>
  );
}
