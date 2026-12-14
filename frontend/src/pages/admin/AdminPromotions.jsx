import { useCallback, useEffect, useMemo, useState } from "react";
import { BadgePercent, Pencil, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import { adminApi } from "../../api/endpoints.js";
import { getErrorMessage } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import { dateTime, money, titleCase } from "../../utils/format.js";
import Modal from "../../components/Modal.jsx";
import Spinner from "../../components/Spinner.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ConfirmModal from "../../components/ConfirmModal.jsx";

const EMPTY = {
  code: "",
  name: "",
  description: "",
  discountType: "PERCENT",
  discountValue: "10",
  minimumSpend: "0",
  startsAt: "",
  endsAt: "",
  usageLimit: "",
  active: true,
};

const toInput = (value) => (value ? String(value).slice(0, 16) : "");

export default function AdminPromotions() {
  const toast = useToast();
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const rows = await adminApi.promotions();
      setPromotions(Array.isArray(rows) ? rows : []);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return promotions;
    return promotions.filter(
      (promo) =>
        promo.code.toLowerCase().includes(term) || promo.name.toLowerCase().includes(term)
    );
  }, [promotions, search]);

  const openCreate = () => {
    setForm(EMPTY);
    setFormError("");
    setEditor({ mode: "create" });
  };

  const openEdit = (promotion) => {
    setForm({
      code: promotion.code,
      name: promotion.name,
      description: promotion.description || "",
      discountType: promotion.discountType,
      discountValue: String(promotion.discountValue),
      minimumSpend: String(promotion.minimumSpend ?? 0),
      startsAt: toInput(promotion.startsAt),
      endsAt: toInput(promotion.endsAt),
      usageLimit: promotion.usageLimit ?? "",
      active: Boolean(promotion.active),
    });
    setFormError("");
    setEditor({ mode: "edit", promotion });
  };

  const save = async (event) => {
    event.preventDefault();
    setFormError("");
    if (!form.code.trim() || !form.name.trim()) {
      return setFormError("Promo code and name are required.");
    }
    if (!(Number(form.discountValue) > 0)) {
      return setFormError("Discount value must be greater than zero.");
    }
    const payload = {
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      minimumSpend: Number(form.minimumSpend) || 0,
      startsAt: form.startsAt ? `${form.startsAt}:00` : undefined,
      endsAt: form.endsAt ? `${form.endsAt}:00` : undefined,
      usageLimit: form.usageLimit === "" ? undefined : Number(form.usageLimit),
      active: form.active,
    };
    setSaving(true);
    try {
      if (editor.mode === "create") {
        await adminApi.createPromotion(payload);
        toast.success(`Promotion ${payload.code} created.`);
      } else {
        await adminApi.updatePromotion(editor.promotion.id, payload);
        toast.success(`Promotion ${payload.code} updated.`);
      }
      setEditor(null);
      await load(true);
    } catch (err) {
      const message = getErrorMessage(err);
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    await adminApi.deletePromotion(deleteTarget.id);
    toast.success(`${deleteTarget.code} deactivated.`);
    await load(true);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Marketing</span>
          <h1>Promotions</h1>
          <p>Promo codes are validated on the server and applied to the order total.</p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--outline btn--sm" onClick={() => load(true)} disabled={refreshing}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button type="button" className="btn btn--primary btn--sm" onClick={openCreate}>
            <Plus size={15} /> New promotion
          </button>
        </div>
      </div>

      <div className="toolbar">
        <span className="help">{promotions.length} promotion(s) configured</span>
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            placeholder="Search code or name..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search promotions"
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
              <span>Loading promotions...</span>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={BadgePercent}
            title="No promotions yet"
            message="Create a code customers can enter at checkout."
            action={
              <button type="button" className="btn btn--primary" onClick={openCreate}>
                <Plus size={16} /> New promotion
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Discount</th>
                  <th>Minimum</th>
                  <th>Usage</th>
                  <th>Window</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((promo) => (
                  <tr key={promo.id}>
                    <td className="table-main">{promo.code}</td>
                    <td>
                      {promo.name}
                      {promo.description && (
                        <div className="help" style={{ maxWidth: 280 }}>{promo.description}</div>
                      )}
                    </td>
                    <td>
                      {promo.discountType === "PERCENT"
                        ? `${Number(promo.discountValue)}%`
                        : money(promo.discountValue)}
                    </td>
                    <td>{money(promo.minimumSpend)}</td>
                    <td>
                      {promo.usedCount}
                      {promo.usageLimit ? ` / ${promo.usageLimit}` : ""}
                    </td>
                    <td className="help">
                      {promo.startsAt ? dateTime(promo.startsAt) : "Any time"}
                      <br />
                      {promo.endsAt ? dateTime(promo.endsAt) : "No expiry"}
                    </td>
                    <td>
                      <span className={`badge badge--${promo.currentlyActive ? "success" : promo.active ? "warning" : "neutral"}`}>
                        {promo.currentlyActive ? "Live" : promo.active ? "Scheduled/Expired" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button type="button" className="btn btn--outline btn--sm" onClick={() => openEdit(promo)}>
                          <Pencil size={14} /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn--danger-soft btn--sm"
                          onClick={() => setDeleteTarget(promo)}
                        >
                          <Trash2 size={14} /> Deactivate
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(editor)}
        onClose={() => !saving && setEditor(null)}
        title={editor?.mode === "create" ? "New promotion" : "Edit promotion"}
        subtitle="Percent discounts apply to the server-calculated subtotal."
      >
        {editor && (
          <form className="stack" onSubmit={save}>
            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="promo-code">Promo code</label>
                <input
                  id="promo-code"
                  className="input"
                  value={form.code}
                  onChange={(event) => setForm((current) => ({ ...current, code: event.target.value.toUpperCase() }))}
                  maxLength={40}
                  required
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="promo-name">Name</label>
                <input
                  id="promo-name"
                  className="input"
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  maxLength={120}
                  required
                />
              </div>
            </div>
            <div className="field">
              <label className="label" htmlFor="promo-description">Description</label>
              <textarea
                id="promo-description"
                className="textarea"
                value={form.description}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                maxLength={500}
              />
            </div>
            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="promo-type">Discount type</label>
                <select
                  id="promo-type"
                  className="select"
                  value={form.discountType}
                  onChange={(event) => setForm((current) => ({ ...current, discountType: event.target.value }))}
                >
                  <option value="PERCENT">Percent (%)</option>
                  <option value="FIXED">Fixed amount (PHP)</option>
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="promo-value">
                  {form.discountType === "PERCENT" ? "Percent off" : "Amount off"}
                </label>
                <input
                  id="promo-value"
                  type="number"
                  min="0.01"
                  step="0.01"
                  className="input"
                  value={form.discountValue}
                  onChange={(event) => setForm((current) => ({ ...current, discountValue: event.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="promo-minimum">Minimum spend</label>
                <input
                  id="promo-minimum"
                  type="number"
                  min="0"
                  step="0.01"
                  className="input"
                  value={form.minimumSpend}
                  onChange={(event) => setForm((current) => ({ ...current, minimumSpend: event.target.value }))}
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="promo-limit">Usage limit (optional)</label>
                <input
                  id="promo-limit"
                  type="number"
                  min="1"
                  className="input"
                  value={form.usageLimit}
                  onChange={(event) => setForm((current) => ({ ...current, usageLimit: event.target.value }))}
                  placeholder="Unlimited"
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="promo-start">Starts at (optional)</label>
                <input
                  id="promo-start"
                  type="datetime-local"
                  className="input"
                  value={form.startsAt}
                  onChange={(event) => setForm((current) => ({ ...current, startsAt: event.target.value }))}
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="promo-end">Ends at (optional)</label>
                <input
                  id="promo-end"
                  type="datetime-local"
                  className="input"
                  value={form.endsAt}
                  onChange={(event) => setForm((current) => ({ ...current, endsAt: event.target.value }))}
                />
              </div>
            </div>
            <label className="help" style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => setForm((current) => ({ ...current, active: event.target.checked }))}
              />
              Active
            </label>
            {formError && <p className="error-text">{formError}</p>}
            <div className="split">
              <span className="help">Codes are stored in uppercase and matched case-insensitively.</span>
              <div className="table-actions">
                <button type="button" className="btn btn--ghost" onClick={() => setEditor(null)} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  {saving ? <Spinner /> : null}
                  {editor.mode === "create" ? "Create promotion" : "Save changes"}
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={remove}
        title="Deactivate promotion"
        message={deleteTarget ? `${deleteTarget.code} will stop working at checkout immediately.` : ""}
        confirmLabel="Deactivate"
        tone="danger"
      />
    </>
  );
}
