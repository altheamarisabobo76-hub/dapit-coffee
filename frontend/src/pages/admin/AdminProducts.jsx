import { useCallback, useEffect, useMemo, useState } from "react";
import { Coffee, Pencil, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import { adminApi } from "../../api/endpoints.js";
import { getErrorMessage } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import { money } from "../../utils/format.js";
import Modal from "../../components/Modal.jsx";
import Spinner from "../../components/Spinner.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ConfirmModal from "../../components/ConfirmModal.jsx";

const EMPTY = {
  name: "",
  description: "",
  price: "",
  categoryId: "",
  imageUrl: "",
  featured: false,
  bestSeller: false,
  manuallyDisabled: false,
  active: true,
};

export default function AdminProducts() {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [editor, setEditor] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const [productRows, categoryRows] = await Promise.all([adminApi.products(), adminApi.categories()]);
      setProducts(Array.isArray(productRows) ? productRows : []);
      setCategories(Array.isArray(categoryRows) ? categoryRows : []);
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
    return products.filter((product) => {
      const matchesCategory = categoryFilter === "ALL" || String(product.categoryId) === categoryFilter;
      const matchesTerm =
        !term ||
        product.name.toLowerCase().includes(term) ||
        (product.category || "").toLowerCase().includes(term) ||
        (product.description || "").toLowerCase().includes(term);
      return matchesCategory && matchesTerm;
    });
  }, [products, search, categoryFilter]);

  const openCreate = () => {
    setForm({ ...EMPTY, categoryId: categories[0]?.id ? String(categories[0].id) : "" });
    setFormError("");
    setEditor({ mode: "create" });
  };

  const openEdit = (product) => {
    setForm({
      name: product.name,
      description: product.description || "",
      price: String(product.price ?? ""),
      categoryId: String(product.categoryId ?? ""),
      imageUrl: product.imageUrl || "",
      featured: Boolean(product.featured),
      bestSeller: Boolean(product.bestSeller),
      manuallyDisabled: Boolean(product.manuallyDisabled),
      active: Boolean(product.active),
    });
    setFormError("");
    setEditor({ mode: "edit", product });
  };

  const closeEditor = () => {
    if (saving) return;
    setEditor(null);
  };

  const save = async (event) => {
    event.preventDefault();
    setFormError("");
    if (!form.name.trim()) return setFormError("Product name is required.");
    if (!form.categoryId) return setFormError("Choose a category.");
    if (form.price === "" || Number(form.price) < 0) return setFormError("Enter a valid price.");

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      price: Number(form.price),
      categoryId: Number(form.categoryId),
      imageUrl: form.imageUrl.trim() || undefined,
      featured: form.featured,
      bestSeller: form.bestSeller,
      manuallyDisabled: form.manuallyDisabled,
      active: form.active,
    };

    setSaving(true);
    try {
      if (editor.mode === "create") {
        await adminApi.createProduct(payload);
        toast.success(`${payload.name} added to the menu.`);
      } else {
        await adminApi.updateProduct(editor.product.id, payload);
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
    await adminApi.deleteProduct(deleteTarget.id);
    toast.success(`${deleteTarget.name} deactivated. Past orders keep their history.`);
    await load(true);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Catalog</span>
          <h1>Products</h1>
          <p>Prices here are the source of truth for every total the backend calculates.</p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--outline btn--sm" onClick={() => load(true)} disabled={refreshing}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button type="button" className="btn btn--primary btn--sm" onClick={openCreate}>
            <Plus size={15} /> New product
          </button>
        </div>
      </div>

      <div className="toolbar">
        <div className="tabs">
          <button
            type="button"
            className={`tab${categoryFilter === "ALL" ? " is-active" : ""}`}
            onClick={() => setCategoryFilter("ALL")}
          >
            All products ({products.length})
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              className={`tab${categoryFilter === String(category.id) ? " is-active" : ""}`}
              onClick={() => setCategoryFilter(String(category.id))}
            >
              {category.name}
            </button>
          ))}
        </div>
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            placeholder="Search products..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search products"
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
              <span>Loading the menu...</span>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Coffee}
            title="No products found"
            message="Try a different category or create a new product."
            action={
              <button type="button" className="btn btn--primary" onClick={openCreate}>
                <Plus size={16} /> New product
              </button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Cost</th>
                  <th>Flags</th>
                  <th>Recipe</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div className="table-main">{product.name}</div>
                      <div className="table-sub" style={{ maxWidth: 320 }}>
                        {product.description || "No description"}
                      </div>
                    </td>
                    <td>{product.category}</td>
                    <td>
                      <strong>{money(product.price)}</strong>
                    </td>
                    <td>{product.hasRecipe ? money(product.recipeCost) : "—"}</td>
                    <td>
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                        {product.featured && <span className="badge badge--accent">Featured</span>}
                        {product.bestSeller && <span className="badge badge--warning">Best seller</span>}
                        {product.manuallyDisabled && <span className="badge badge--danger">Manual off</span>}
                      </div>
                    </td>
                    <td>
                      <span className={`badge badge--${product.hasRecipe ? "success" : "neutral"}`}>
                        {product.hasRecipe ? "Tracked" : "None"}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge--${product.active ? "success" : "neutral"}`}>
                        {product.active ? "Active" : "Inactive"}
                      </span>
                      <div className="table-sub">{product.available ? "Orderable" : "Unavailable"}</div>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button type="button" className="btn btn--outline btn--sm" onClick={() => openEdit(product)}>
                          <Pencil size={14} /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn--danger-soft btn--sm"
                          onClick={() => setDeleteTarget(product)}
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
        onClose={closeEditor}
        title={editor?.mode === "create" ? "New product" : "Edit product"}
        subtitle="Products are soft-deactivated so past orders and reports keep their history."
        size="wide"
      >
        {editor && (
          <form className="stack" onSubmit={save}>
            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="product-name">Name</label>
                <input
                  id="product-name"
                  className="input"
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  maxLength={120}
                  required
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="product-category">Category</label>
                <select
                  id="product-category"
                  className="select"
                  value={form.categoryId}
                  onChange={(event) => setForm((current) => ({ ...current, categoryId: event.target.value }))}
                  required
                >
                  <option value="">Choose a category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="product-price">Price (PHP)</label>
                <input
                  id="product-price"
                  type="number"
                  min="0"
                  step="0.01"
                  className="input"
                  value={form.price}
                  onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="product-image">Image URL (optional)</label>
                <input
                  id="product-image"
                  className="input"
                  value={form.imageUrl}
                  onChange={(event) => setForm((current) => ({ ...current, imageUrl: event.target.value }))}
                  placeholder="https://..."
                  maxLength={500}
                />
              </div>
              <div className="field field--full">
                <label className="label" htmlFor="product-description">Description</label>
                <textarea
                  id="product-description"
                  className="textarea"
                  value={form.description}
                  onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                  maxLength={1000}
                />
              </div>
            </div>

            <div className="form-grid">
              <label className="help" style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(event) => setForm((current) => ({ ...current, featured: event.target.checked }))}
                />
                Featured on the home page
              </label>
              <label className="help" style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={form.bestSeller}
                  onChange={(event) => setForm((current) => ({ ...current, bestSeller: event.target.checked }))}
                />
                Mark as best seller
              </label>
              <label className="help" style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={form.manuallyDisabled}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, manuallyDisabled: event.target.checked }))
                  }
                />
                Temporarily hide from ordering
              </label>
              <label className="help" style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(event) => setForm((current) => ({ ...current, active: event.target.checked }))}
                />
                Active in the catalog
              </label>
            </div>

            {formError && <p className="error-text">{formError}</p>}

            <div className="split">
              <span className="help">
                Availability also depends on recipe ingredients. Out-of-stock ingredients hide a product
                automatically.
              </span>
              <div className="table-actions">
                <button type="button" className="btn btn--ghost" onClick={closeEditor} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  {saving ? <Spinner /> : null}
                  {editor.mode === "create" ? "Create product" : "Save changes"}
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
        title="Deactivate product"
        message={
          deleteTarget
            ? `${deleteTarget.name} will be hidden from the menu. Existing orders, payments, and reports are untouched.`
            : ""
        }
        confirmLabel="Deactivate"
        tone="danger"
      />
    </>
  );
}
