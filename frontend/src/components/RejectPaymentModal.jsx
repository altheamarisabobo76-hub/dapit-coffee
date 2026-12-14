import { useEffect, useState } from "react";
import { ShieldX } from "lucide-react";
import Modal from "./Modal.jsx";
import Spinner from "./Spinner.jsx";
import { staffApi } from "../api/endpoints.js";
import { getErrorMessage } from "../api/client.js";
import { useToast } from "../context/ToastContext.jsx";
import { money } from "../utils/format.js";

export default function RejectPaymentModal({ open, payment, onClose, onDone }) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setReason("");
      setError("");
    }
  }, [open]);

  const submit = async (event) => {
    event.preventDefault();
    if (reason.trim().length < 4) {
      setError("Please provide a clear rejection reason for the customer.");
      return;
    }
    setBusy(true);
    try {
      const result = await staffApi.rejectPayment(payment.id, { reason: reason.trim() });
      toast.success(`Payment rejected for ${payment.orderReference}.`);
      onDone?.(result);
      onClose?.();
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Reject GCash payment"
      subtitle={payment ? `${payment.orderReference} · ${money(payment.expectedAmount)}` : ""}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
            Keep pending
          </button>
          <button type="submit" form="reject-payment-form" className="btn btn--danger" disabled={busy}>
            {busy ? <Spinner /> : <ShieldX size={16} />} Reject payment
          </button>
        </>
      }
    >
      <form id="reject-payment-form" className="stack" onSubmit={submit}>
        {payment?.gcashReference && (
          <div className="alert-strip alert-strip--info">
            <span>
              Reference <strong>{payment.gcashReference}</strong> submitted by {payment.customerName}.
            </span>
          </div>
        )}
        <div className="field">
          <label className="label" htmlFor="rejection-reason">Reason for rejection</label>
          <textarea
            id="rejection-reason"
            className="textarea"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={500}
            placeholder="e.g. Reference not found in our GCash transactions. Please double-check and resubmit."
            required
          />
          <span className="help">The customer receives this reason by notification.</span>
        </div>
        {error && <p className="error-text">{error}</p>}
      </form>
    </Modal>
  );
}
