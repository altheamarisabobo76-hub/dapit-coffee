import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import Modal from "./Modal.jsx";
import Spinner from "./Spinner.jsx";

export default function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title = "Are you sure?",
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "primary",
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setBusy(false);
      setError("");
    }
  }, [open]);

  const handleConfirm = async () => {
    setBusy(true);
    setError("");
    try {
      await onConfirm?.();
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
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn btn--${tone}`}
            onClick={handleConfirm}
            disabled={busy}
          >
            {busy ? <Spinner /> : <AlertTriangle size={16} />} {confirmLabel}
          </button>
        </>
      }
    >
      <div className="stack">
        {message && <p style={{ fontSize: 14, lineHeight: 1.6, color: "var(--muted)" }}>{message}</p>}
        {error && <p className="error-text">{error}</p>}
      </div>
    </Modal>
  );
}
