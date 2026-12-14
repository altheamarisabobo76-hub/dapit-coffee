import { useEffect, useState } from "react";
import { Copy, ImagePlus, Smartphone } from "lucide-react";
import { menuApi, paymentApi } from "../api/endpoints.js";
import { getErrorMessage } from "../api/client.js";
import { useToast } from "../context/ToastContext.jsx";
import { money } from "../utils/format.js";
import Spinner from "./Spinner.jsx";

export default function GcashSubmitForm({ order, onSubmitted, compact = false }) {
  const toast = useToast();
  const [settings, setSettings] = useState(null);
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [proof, setProof] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    menuApi
      .publicSettings()
      .then((data) => active && setSettings(data))
      .catch(() => active && setSettings({}));
    return () => {
      active = false;
    };
  }, []);

  const copy = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied.`);
    } catch {
      toast.error("Copy failed. Please select the text manually.");
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (reference.trim().length < 4) {
      setError("Please enter the GCash reference ID (at least 4 characters).");
      return;
    }
    setSubmitting(true);
    try {
      let payment = await paymentApi.submitGcash({
        orderId: order.id,
        gcashReference: reference.trim(),
        submittedAmount: Number(order.total),
        notes: notes.trim() || undefined,
      });
      if (proof) {
        try {
          payment = await paymentApi.uploadProof(payment.id, proof);
          toast.success("Proof of payment uploaded with your reference.");
        } catch (uploadError) {
          toast.error(
            `Reference submitted, but the proof upload failed: ${getErrorMessage(uploadError)}`
          );
        }
      }
      toast.success("GCash reference submitted. Staff will verify your payment.");
      setReference("");
      setNotes("");
      setProof(null);
      onSubmitted?.(payment);
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const accountName = settings?.["gcash.account_name"] || "Dapit Coffee";
  const accountNumber = settings?.["gcash.account_number"] || "0917 123 4567";
  const instructions =
    settings?.["gcash.instructions"] ||
    "Send the exact amount to the Dapit Coffee GCash account, then enter the GCash reference ID below.";

  return (
    <div className="stack">
      <div className="gcash-box">
        <h4>
          <Smartphone size={15} style={{ verticalAlign: "-2px" }} /> Pay via GCash
        </h4>
        <div className="gcash-account">
          <span>Account name</span>
          <strong>{accountName}</strong>
          <span>Mobile number</span>
          <strong style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {accountNumber}
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => copy(accountNumber, "GCash number")}
            >
              <Copy size={13} /> Copy
            </button>
          </strong>
          <span>Exact amount to send</span>
          <strong>{money(order.total)}</strong>
        </div>
        <p style={{ fontSize: 12.5, color: "#3d6b92", lineHeight: 1.55 }}>{instructions}</p>
      </div>

      <form className="stack" onSubmit={submit}>
        <div className="field">
          <label className="label" htmlFor={`gcash-ref-${order.id}`}>
            GCash reference ID
          </label>
          <input
            id={`gcash-ref-${order.id}`}
            className="input"
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            placeholder="e.g. 1234 567 890123"
            maxLength={100}
            required
          />
          <span className="help">
            Find the reference number in your GCash receipt. Each reference can only be used once.
          </span>
        </div>
        <div className="field">
          <label className="label" htmlFor={`gcash-proof-${order.id}`}>
            <ImagePlus size={14} style={{ verticalAlign: "-2px" }} /> Proof of payment (optional)
          </label>
          <input
            id={`gcash-proof-${order.id}`}
            className="input"
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={(event) => setProof(event.target.files?.[0] || null)}
          />
          <span className="help">
            Attach a screenshot of your GCash receipt (JPG, PNG, WEBP, or PDF, up to 5 MB). This helps staff
            verify your payment faster.
          </span>
          {proof && (
            <span className="help" style={{ color: "var(--success)" }}>
              Selected: {proof.name} ({Math.round(proof.size / 1024)} KB)
            </span>
          )}
        </div>
        {!compact && (
          <div className="field">
            <label className="label" htmlFor={`gcash-notes-${order.id}`}>
              Notes (optional)
            </label>
            <input
              id={`gcash-notes-${order.id}`}
              className="input"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Anything our staff should know about this payment"
              maxLength={500}
            />
          </div>
        )}
        {error && <p className="error-text">{error}</p>}
        <button type="submit" className="btn btn--accent btn--block" disabled={submitting}>
          {submitting ? <Spinner /> : <Smartphone size={16} />}
          {submitting ? "Submitting..." : `Submit payment of ${money(order.total)}`}
        </button>
      </form>
    </div>
  );
}
