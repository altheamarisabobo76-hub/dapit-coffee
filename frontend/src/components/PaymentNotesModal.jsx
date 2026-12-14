import { useEffect, useState } from "react";
import { CheckCircle2, RotateCcw } from "lucide-react";
import Modal from "./Modal.jsx";
import Spinner from "./Spinner.jsx";

/**
 * Generic notes modal used for verifying or refunding a payment.
 * `onSubmit(notes)` must return a promise.
 */
export default function PaymentNotesModal({
  open,
  onClose,
  onSubmit,
  title,
  subtitle,
  label = "Notes (optional)",
  placeholder = "Add a note for the audit trail",
  confirmLabel = "Confirm",
  tone = "success",
  icon,
}) {
  const Icon = icon || (tone === "danger" ? RotateCcw : CheckCircle2);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setNotes("");
      setError("");
      setBusy(false);
    }
  }, [open]);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSubmit?.(notes.trim() || undefined);
      onClose?.();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "The action could not be completed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onClose}
      title={title}
      subtitle={subtitle}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" form="payment-notes-form" className={`btn btn--${tone}`} disabled={busy}>
            {busy ? <Spinner /> : <Icon size={16} />} {confirmLabel}
          </button>
        </>
      }
    >
      <form id="payment-notes-form" className="stack" onSubmit={submit}>
        <div className="field">
          <label className="label" htmlFor="payment-action-notes">{label}</label>
          <textarea
            id="payment-action-notes"
            className="textarea"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            maxLength={500}
            placeholder={placeholder}
          />
        </div>
        {error && <p className="error-text">{error}</p>}
      </form>
    </Modal>
  );
}
