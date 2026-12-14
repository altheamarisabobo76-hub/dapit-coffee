import { useCallback, useEffect, useMemo, useState } from "react";
import { Building2, Mail, Pencil, Phone, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import { adminApi } from "../../api/endpoints.js";
import { getErrorMessage } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import { dateOnly } from "../../utils/format.js";
import Modal from "../../components/Modal.jsx";
import Spinner from "../../components/Spinner.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ConfirmModal from "../../components/ConfirmModal.jsx";

const EMPTY = {
  name: "",
  contactPerson: "",
  phone: "",
  email: "",
  address: "",
  notes: "",
  active: true,
};

export default function AdminSuppliers() {
  const toast = useToast();
  const [suppliers, setSuppliers] = useState([]);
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
      const rows = await adminApi.suppliers();
      setSuppliers(Array.isArray(rows) ? rows : []);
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
    if (!term) return suppliers;
    return suppliers.filter(
      (supplier) =>
        supplier.name.toLowerCase().includes(term) ||
        (supplier.contactPerson || "").toLowerCase().includes(term) ||
        (supplier.email || "").toLowerCase().includes(term)
    );
  }, [suppliers, search]);

  const openCreate = () => {
    setForm(EMPTY);
    setFormError("");
    setEditor({ mode: "create" });
  };

  const openEdit = (supplier) => {
    setForm({
      name: supplier.name,
      contactPerson: supplier.contactPerson || "",
      phone: supplier.phone || "",
      email: supplier.email || "",
      address: supplier.address || "",
      notes: supplier.notes || "",
      active: Boolean(supplier.active),
    });
    setFormError("");
    setEditor({ mode: "edit", supplier });
  };

  const save = async (event) => {
    event.preventDefault();
    setFormError("");
    if (!form.name.trim()) return setFormError("Supplier name is required.");
    const payload = {
      name: form.name.trim(),
      contactPerson: form.contactPerson.trim() || undefined,
      phone: form.phone.trim() || undefined,
      email: form.email.trim() || undefined,
      address: form.address.trim() || undefined,
      notes: form.notes.trim() || undefined,
      active: form.active,
    };
    setSaving(true);
    try {
      if (editor.mode === "create") {
        await adminApi.createSupplier(payload);
        toast.success(`${payload.name} added.`);
      } else {
        await adminApi.updateSupplier(editor.supplier.id, payload);
        toast.success(`${payload.name} updated.`);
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
    await adminApi.deleteSupplier(deleteTarget.id);
    toast.success(`${deleteTarget.name} deactivated.`);
    await load(true);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Stock</span>
          <h1>Suppliers</h1>
          <p>Track the vendors who deliver your beans, dairy, syrups and packaging.</p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--outline btn--sm" onClick={() => load(true)} disabled={refreshing}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button type="button" className="btn btn--primary btn--sm" onClick={openCreate}>
            <Plus size={15} /> New supplier
          </button>
        </div>
      </div>

      <div className="toolbar">
        <span className="help">{suppliers.length} supplier(s) on record</span>
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            placeholder="Search suppliers..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search suppliers"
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
              <span>Loading suppliers...</span>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No suppliers found"
            message="Add the vendors you buy ingredients from."
            action={
              <button type="button" className="btn btn--primary" onClick={openCreate}>
                <Plus size={16} /> New supplier
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Supplier</th>
                  <th>Contact</th>
                  <th>Items</th>
                  <th>Added</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((supplier) => (
                  <tr key={supplier.id}>
                    <td>
                      <div className="table-main">{supplier.name}</div>
                      {supplier.address && <div className="help">{supplier.address}</div>}
                    </td>
                    <td>
                      {supplier.contactPerson || "—"}
                      <div className="help" style={{ display: "grid", gap: 2 }}>
                        {supplier.phone && (
                          <span><Phone size={11} /> {supplier.phone}</span>
                        )}
                        {supplier.email && (
                          <span><Mail size={11} /> {supplier.email}</span>
                        )}
                      </div>
                    </td>
                    <td>{supplier.itemCount}</td>
                    <td>{dateOnly(supplier.createdAt)}</td>
                    <td>
                      <span className={`badge badge--${supplier.active ? "success" : "neutral"}`}>
                        {supplier.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button type="button" className="btn btn--outline btn--sm" onClick={() => openEdit(supplier)}>
                          <Pencil size={14} /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn--danger-soft btn--sm"
                          onClick={() => setDeleteTarget(supplier)}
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
        title={editor?.mode === "create" ? "New supplier" : "Edit supplier"}
        subtitle="Suppliers can be attached to inventory items when stock is received."
      >
        {editor && (
          <form className="stack" onSubmit={save}>
            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="supplier-name">Business name</label>
                <input
                  id="supplier-name"
                  className="input"
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  maxLength={120}
                  required
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="supplier-contact">Contact person</label>
                <input
                  id="supplier-contact"
                  className="input"
                  value={form.contactPerson}
                  onChange={(event) => setForm((current) => ({ ...current, contactPerson: event.target.value }))}
                  maxLength={120}
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="supplier-phone">Phone</label>
                <input
                  id="supplier-phone"
                  className="input"
                  value={form.phone}
                  onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
                  maxLength={30}
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="supplier-email">Email</label>
                <input
                  id="supplier-email"
                  type="email"
                  className="input"
                  value={form.email}
                  onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                  maxLength={150}
                />
              </div>
            </div>
            <div className="field">
              <label className="label" htmlFor="supplier-address">Address</label>
              <input
                id="supplier-address"
                className="input"
                value={form.address}
                onChange={(event) => setForm((current) => ({ ...current, address: event.target.value }))}
                maxLength={255}
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="supplier-notes">Notes</label>
              <textarea
                id="supplier-notes"
                className="textarea"
                value={form.notes}
                onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
                maxLength={500}
                placeholder="Delivery schedule, payment terms, minimum order..."
              />
            </div>
            <label className="help" style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => setForm((current) => ({ ...current, active: event.target.checked }))}
              />
              Active supplier
            </label>
            {formError && <p className="error-text">{formError}</p>}
            <div className="split">
              <span className="help">Deactivating keeps the supplier linked to past deliveries.</span>
              <div className="table-actions">
                <button type="button" className="btn btn--ghost" onClick={() => setEditor(null)} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  {saving ? <Spinner /> : null}
                  {editor.mode === "create" ? "Add supplier" : "Save changes"}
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
        title="Deactivate supplier"
        message={deleteTarget ? `${deleteTarget.name} will no longer be selectable for new stock deliveries.` : ""}
        confirmLabel="Deactivate"
        tone="danger"
      />
    </>
  );
}
