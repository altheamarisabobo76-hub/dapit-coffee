import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, RefreshCw, Search, Tags, Trash2 } from "lucide-react";
import { adminApi } from "../../api/endpoints.js";
import { getErrorMessage } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import Modal from "../../components/Modal.jsx";
import Spinner from "../../components/Spinner.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ConfirmModal from "../../components/ConfirmModal.jsx";

const EMPTY = { name: "", description: "", displayOrder: 0, active: true };

export default function AdminCategories() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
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
      const rows = await adminApi.categories();
      setCategories(Array.isArray(rows) ? rows : []);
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
    if (!term) return categories;
    return categories.filter(
      (category) =>
        category.name.toLowerCase().includes(term) ||
        (category.description || "").toLowerCase().includes(term)
    );
  }, [categories, search]);

  const openCreate = () => {
    setForm({ ...EMPTY, displayOrder: categories.length });
    setFormError("");
    setEditor({ mode: "create" });
  };

  const openEdit = (category) => {
    setForm({
      name: category.name,
      description: category.description || "",
      displayOrder: category.displayOrder ?? 0,
      active: Boolean(category.active),
    });
    setFormError("");
    setEditor({ mode: "edit", category });
  };

  const save = async (event) => {
    event.preventDefault();
    setFormError("");
    if (!form.name.trim()) return setFormError("Category name is required.");
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      displayOrder: Number(form.displayOrder) || 0,
      active: form.active,
    };
    setSaving(true);
    try {
      if (editor.mode === "create") {
        await adminApi.createCategory(payload);
        toast.success(`${payload.name} created.`);
      } else {
        await adminApi.updateCategory(editor.category.id, payload);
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
    await adminApi.deleteCategory(deleteTarget.id);
    toast.success(`${deleteTarget.name} deactivated.`);
    await load(true);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Catalog</span>
          <h1>Categories</h1>
          <p>Group the menu so guests can find their drink quickly.</p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--outline btn--sm" onClick={() => load(true)} disabled={refreshing}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button type="button" className="btn btn--primary btn--sm" onClick={openCreate}>
            <Plus size={15} /> New category
          </button>
        </div>
      </div>

      <div className="toolbar">
        <span className="help">{categories.length} categor{categories.length === 1 ? "y" : "ies"} configured</span>
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            placeholder="Search categories..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search categories"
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
              <span>Loading categories...</span>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Tags}
            title="No categories found"
            message="Create the first category to start organising the menu."
            action={
              <button type="button" className="btn btn--primary" onClick={openCreate}>
                <Plus size={16} /> New category
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Name</th>
                  <th>Description</th>
                  <th>Products</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((category) => (
                  <tr key={category.id}>
                    <td>
                      <span className="badge badge--neutral">{category.displayOrder}</span>
                    </td>
                    <td className="table-main">{category.name}</td>
                    <td style={{ maxWidth: 360 }}>{category.description || "—"}</td>
                    <td>{category.productCount}</td>
                    <td>
                      <span className={`badge badge--${category.active ? "success" : "neutral"}`}>
                        {category.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button type="button" className="btn btn--outline btn--sm" onClick={() => openEdit(category)}>
                          <Pencil size={14} /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn--danger-soft btn--sm"
                          onClick={() => setDeleteTarget(category)}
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
        title={editor?.mode === "create" ? "New category" : "Edit category"}
        subtitle="Categories are soft-deactivated to keep product history intact."
      >
        {editor && (
          <form className="stack" onSubmit={save}>
            <div className="field">
              <label className="label" htmlFor="category-name">Name</label>
              <input
                id="category-name"
                className="input"
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                maxLength={80}
                required
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="category-description">Description</label>
              <textarea
                id="category-description"
                className="textarea"
                value={form.description}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                maxLength={255}
              />
            </div>
            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="category-order">Display order</label>
                <input
                  id="category-order"
                  type="number"
                  className="input"
                  value={form.displayOrder}
                  onChange={(event) => setForm((current) => ({ ...current, displayOrder: event.target.value }))}
                />
              </div>
              <label className="help" style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 26 }}>
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(event) => setForm((current) => ({ ...current, active: event.target.checked }))}
                />
                Active on the menu
              </label>
            </div>
            {formError && <p className="error-text">{formError}</p>}
            <div className="split">
              <span className="help">Lower display order appears first.</span>
              <div className="table-actions">
                <button type="button" className="btn btn--ghost" onClick={() => setEditor(null)} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  {saving ? <Spinner /> : null}
                  {editor.mode === "create" ? "Create category" : "Save changes"}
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
        title="Deactivate category"
        message={
          deleteTarget
            ? `${deleteTarget.name} will be hidden from the menu. Products in it stay in the database.`
            : ""
        }
        confirmLabel="Deactivate"
        tone="danger"
      />
    </>
  );
}
