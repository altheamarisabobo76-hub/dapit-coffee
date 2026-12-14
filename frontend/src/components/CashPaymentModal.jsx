import { useEffect, useState } from "react";
import { Banknote } from "lucide-react";
import Modal from "./Modal.jsx";
import Spinner from "./Spinner.jsx";
import { paymentApi } from "../api/endpoints.js";
import { getErrorMessage } from "../api/client.js";
import { useToast } from "../context/ToastContext.jsx";
import { money } from "../utils/format.js";

export default function CashPaymentModal({ open, order, onClose, onDone }) {
  const toast = useToast();
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open && order) {
      setAmount(String(order.total ?? ""));
      setNotes("");
      setError("");
    }
  }, [open, order]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    const value = Number(amount);
    if (!Number.isFinite(value) || value < Number(order.total)) {
      setError(`Amount received must be at least ${money(order.total)}.`);
      return;
    }
    setBusy(true);
    try {
      const payment = await paymentApi.recordCash({
        orderId: order.id,
        amountReceived: value,
        notes: notes.trim() || undefined,
      });
      toast.success(`Cash payment recorded for ${order.reference}.`);
      onDone?.(payment);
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
      title="Record cash payment"
      subtitle={order ? `${order.reference} · Total ${money(order.total)}` : ""}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" form="cash-payment-form" className="btn btn--primary" disabled={busy}>
            {busy ? <Spinner /> : <Banknote size={16} />} Record payment
          </button>
        </>
      }
    >
      <form id="cash-payment-form" className="stack" onSubmit={submit}>
        <div className="summary-row">
          <span>Order total</span>
          <strong>{money(order?.total)}</strong>
        </div>
        <div className="field">
          <label className="label" htmlFor="cash-amount">Amount received</label>
          <input
            id="cash-amount"
            className="input"
            type="number"
            min={order?.total || 0}
            step="0.01"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            required
          />
          <span className="help">Enter the cash handed over at the counter. Change is not stored.</span>
        </div>
        <div className="field">
          <label className="label" htmlFor="cash-notes">Notes (optional)</label>
          <textarea
            id="cash-notes"
            className="textarea"
            value={notes}
            maxLength={500}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="e.g. Paid at counter, change given"
          />
        </div>
        {error && <p className="error-text">{error}</p>}
      </form>
    </Modal>
  );
}
