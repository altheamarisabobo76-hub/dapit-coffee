import { useCallback, useEffect, useMemo, useState } from "react";
import { Coffee, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { adminApi } from "../../api/endpoints.js";
import { getErrorMessage } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import { money } from "../../utils/format.js";
import Modal from "../../components/Modal.jsx";
import Spinner from "../../components/Spinner.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ConfirmModal from "../../components/ConfirmModal.jsx";

const EMPTY_SIZE = { name: "", priceAdjustment: "0", displayOrder: 0, active: true };
const EMPTY_ADDON = { name: "", price: "0", displayOrder: 0, active: true };

export default function AdminOptions() {
  const toast = useToast();
  const [tab, setTab] = useState("SIZES");
  const [products, setProducts] = useState([]);
  const [addOns, setAddOns] = useState([]);
  const [productId, setProductId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sizeEditor, setSizeEditor] = useState(null);
  const [sizeForm, setSizeForm] = useState(EMPTY_SIZE);
  const [addOnEditor, setAddOnEditor] = useState(null);
  const [addOnForm, setAddOnForm] = useState(EMPTY_ADDON);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [sizeTarget, setSizeTarget] = useState(null);
  const [addOnTarget, setAddOnTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [productRows, addOnRows] = await Promise.all([adminApi.products(), adminApi.addOns()]);
      const list = Array.isArray(productRows) ? productRows : [];
      setProducts(list);
      setAddOns(Array.isArray(addOnRows) ? addOnRows : []);
      setProductId((current) => current || (list[0] ? String(list[0].id) : ""));
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const selectedProduct = useMemo(
    () => products.find((product) => String(product.id) === String(productId)) || null,
    [products, productId]
  );
  const sizes = useMemo(() => selectedProduct?.sizes || [], [selectedProduct]);

  const openSizeCreate = () => {
    if (!selectedProduct) return;
    setSizeForm({ ...EMPTY_SIZE, displayOrder: sizes.length + 1 });
    setFormError("");
    setSizeEditor({ mode: "create" });
  };

  const openSizeEdit = (size) => {
    setSizeForm({
      name: size.name,
      priceAdjustment: String(size.priceAdjustment),
      displayOrder: size.displayOrder ?? 0,
      active: Boolean(size.active),
    });
    setFormError("");
    setSizeEditor({ mode: "edit", size });
  };

  const saveSize = async (event) => {
    event.preventDefault();
    setFormError("");
    if (!sizeForm.name.trim()) return setFormError("Size name is required.");
    const payload = {
      name: sizeForm.name.trim(),
      priceAdjustment: Number(sizeForm.priceAdjustment) || 0,
      displayOrder: Number(sizeForm.displayOrder) || 0,
      active: sizeForm.active,
    };
    setSaving(true);
    try {
      if (sizeEditor.mode === "create") {
        await adminApi.createSize(selectedProduct.id, payload);
        toast.success(`${payload.name} added to ${selectedProduct.name}.`);
      } else {
        await adminApi.updateSize(sizeEditor.size.id, payload);
        toast.success(`${payload.name} updated.`);
      }
      setSizeEditor(null);
      await load();
    } catch (err) {
      const message = getErrorMessage(err);
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const removeSize = async () => {
    await adminApi.deleteSize(sizeTarget.id);
    toast.success(`${sizeTarget.name} deactivated.`);
    await load();
  };

  const openAddOnCreate = () => {
    setAddOnForm({ ...EMPTY_ADDON, displayOrder: addOns.length + 1 });
    setFormError("");
    setAddOnEditor({ mode: "create" });
  };

  const openAddOnEdit = (addOn) => {
    setAddOnForm({
      name: addOn.name,
      price: String(addOn.price),
      displayOrder: addOn.displayOrder ?? 0,
      active: Boolean(addOn.active),
    });
    setFormError("");
    setAddOnEditor({ mode: "edit", addOn });
  };

  const saveAddOn = async (event) => {
    event.preventDefault();
    setFormError("");
    if (!addOnForm.name.trim()) return setFormError("Add-on name is required.");
    const payload = {
      name: addOnForm.name.trim(),
      price: Number(addOnForm.price) || 0,
      displayOrder: Number(addOnForm.displayOrder) || 0,
      active: addOnForm.active,
    };
    setSaving(true);
    try {
      if (addOnEditor.mode === "create") {
        await adminApi.createAddOn(payload);
        toast.success(`${payload.name} created.`);
      } else {
        await adminApi.updateAddOn(addOnEditor.addOn.id, payload);
        toast.success(`${payload.name} updated.`);
      }
      setAddOnEditor(null);
      await load();
    } catch (err) {
      const message = getErrorMessage(err);
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const removeAddOn = async () => {
    await adminApi.deleteAddOn(addOnTarget.id);
    toast.success(`${addOnTarget.name} deactivated.`);
    await load();
  };

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Catalog</span>
          <h1>Sizes &amp; add-ons</h1>
          <p>Charge more for larger drinks and offer extras like oat milk or an extra shot.</p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--outline btn--sm" onClick={load} disabled={loading}>
            <RefreshCw size={15} /> Refresh
          </button>
          {tab === "SIZES" ? (
            <button type="button" className="btn btn--primary btn--sm" onClick={openSizeCreate} disabled={!selectedProduct}>
              <Plus size={15} /> New size
            </button>
          ) : (
            <button type="button" className="btn btn--primary btn--sm" onClick={openAddOnCreate}>
              <Plus size={15} /> New add-on
            </button>
          )}
        </div>
      </div>

      <div className="tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "SIZES"}
          className={`tab${tab === "SIZES" ? " is-active" : ""}`}
          onClick={() => setTab("SIZES")}
        >
          Product sizes
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "ADDONS"}
          className={`tab${tab === "ADDONS" ? " is-active" : ""}`}
          onClick={() => setTab("ADDONS")}
        >
          Global add-ons
        </button>
      </div>

      {error && (
        <div className="alert-strip alert-strip--danger" style={{ marginBottom: 18 }}>
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="card loading-screen">
          <div>
            <Spinner large />
            <span>Loading options...</span>
          </div>
        </div>
      ) : tab === "SIZES" ? (
        <div className="stack">
          <div className="card">
            <div className="card__body">
              <div className="field" style={{ maxWidth: 440, margin: 0 }}>
                <label className="label" htmlFor="size-product">Product</label>
                <select
                  id="size-product"
                  className="select"
                  value={productId}
                  onChange={(event) => setProductId(event.target.value)}
                >
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} · {money(product.price)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="card card--flush">
            {!selectedProduct ? (
              <EmptyState icon={Coffee} title="No products" message="Add menu products first." />
            ) : sizes.length === 0 ? (
              <EmptyState
                icon={Coffee}
                title="No sizes configured"
                message={`${selectedProduct.name} is sold at its base price only. Add sizes to offer Small, Medium or Large.`}
                action={
                  <button type="button" className="btn btn--primary" onClick={openSizeCreate}>
                    <Plus size={16} /> Add size
                  </button>
                }
              />
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Size</th>
                      <th>Price adjustment</th>
                      <th>Final price</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sizes.map((size) => (
                      <tr key={size.id}>
                        <td><span className="badge badge--neutral">{size.displayOrder}</span></td>
                        <td className="table-main">{size.name}</td>
                        <td>{Number(size.priceAdjustment) === 0 ? "Included" : `+${money(size.priceAdjustment)}`}</td>
                        <td>{money(Number(selectedProduct.price) + Number(size.priceAdjustment))}</td>
                        <td>
                          <span className={`badge badge--${size.active ? "success" : "neutral"}`}>
                            {size.active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td>
                          <div className="table-actions">
                            <button type="button" className="btn btn--outline btn--sm" onClick={() => openSizeEdit(size)}>
                              <Pencil size={14} /> Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn--danger-soft btn--sm"
                              onClick={() => setSizeTarget(size)}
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
        </div>
      ) : (
        <div className="card card--flush">
          {addOns.length === 0 ? (
            <EmptyState
              icon={Coffee}
              title="No add-ons yet"
              message="Create extras customers can add to any drink."
              action={
                <button type="button" className="btn btn--primary" onClick={openAddOnCreate}>
                  <Plus size={16} /> New add-on
                </button>
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Add-on</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {addOns.map((addOn) => (
                    <tr key={addOn.id}>
                      <td><span className="badge badge--neutral">{addOn.displayOrder}</span></td>
                      <td className="table-main">{addOn.name}</td>
                      <td>{Number(addOn.price) === 0 ? "Free" : money(addOn.price)}</td>
                      <td>
                        <span className={`badge badge--${addOn.active ? "success" : "neutral"}`}>
                          {addOn.active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button type="button" className="btn btn--outline btn--sm" onClick={() => openAddOnEdit(addOn)}>
                            <Pencil size={14} /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn--danger-soft btn--sm"
                            onClick={() => setAddOnTarget(addOn)}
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
      )}

      <Modal
        open={Boolean(sizeEditor)}
        onClose={() => !saving && setSizeEditor(null)}
        title={sizeEditor?.mode === "create" ? "New size" : "Edit size"}
        subtitle={selectedProduct ? `For ${selectedProduct.name}` : ""}
      >
        {sizeEditor && (
          <form className="stack" onSubmit={saveSize}>
            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="size-name">Size name</label>
                <input
                  id="size-name"
                  className="input"
                  value={sizeForm.name}
                  onChange={(event) => setSizeForm((current) => ({ ...current, name: event.target.value }))}
                  maxLength={60}
                  placeholder="Small, Medium, Large..."
                  required
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="size-adjustment">Price adjustment (PHP)</label>
                <input
                  id="size-adjustment"
                  type="number"
                  step="0.01"
                  className="input"
                  value={sizeForm.priceAdjustment}
                  onChange={(event) => setSizeForm((current) => ({ ...current, priceAdjustment: event.target.value }))}
                />
              </div>
            </div>
            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="size-order">Display order</label>
                <input
                  id="size-order"
                  type="number"
                  className="input"
                  value={sizeForm.displayOrder}
                  onChange={(event) => setSizeForm((current) => ({ ...current, displayOrder: event.target.value }))}
                />
              </div>
              <label className="help" style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 26 }}>
                <input
                  type="checkbox"
                  checked={sizeForm.active}
                  onChange={(event) => setSizeForm((current) => ({ ...current, active: event.target.checked }))}
                />
                Active
              </label>
            </div>
            {formError && <p className="error-text">{formError}</p>}
            <div className="split">
              <span className="help">The adjustment is added to the product base price.</span>
              <div className="table-actions">
                <button type="button" className="btn btn--ghost" onClick={() => setSizeEditor(null)} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  {saving ? <Spinner /> : null}
                  {sizeEditor.mode === "create" ? "Add size" : "Save changes"}
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(addOnEditor)}
        onClose={() => !saving && setAddOnEditor(null)}
        title={addOnEditor?.mode === "create" ? "New add-on" : "Edit add-on"}
        subtitle="Add-ons are offered on coffee-bar drinks — not sodas or food."
      >
        {addOnEditor && (
          <form className="stack" onSubmit={saveAddOn}>
            <div className="field">
              <label className="label" htmlFor="addon-name">Name</label>
              <input
                id="addon-name"
                className="input"
                value={addOnForm.name}
                onChange={(event) => setAddOnForm((current) => ({ ...current, name: event.target.value }))}
                maxLength={80}
                placeholder="Extra espresso shot, oat milk..."
                required
              />
            </div>
            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="addon-price">Price (PHP)</label>
                <input
                  id="addon-price"
                  type="number"
                  min="0"
                  step="0.01"
                  className="input"
                  value={addOnForm.price}
                  onChange={(event) => setAddOnForm((current) => ({ ...current, price: event.target.value }))}
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="addon-order">Display order</label>
                <input
                  id="addon-order"
                  type="number"
                  className="input"
                  value={addOnForm.displayOrder}
                  onChange={(event) => setAddOnForm((current) => ({ ...current, displayOrder: event.target.value }))}
                />
              </div>
            </div>
            <label className="help" style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="checkbox"
                checked={addOnForm.active}
                onChange={(event) => setAddOnForm((current) => ({ ...current, active: event.target.checked }))}
              />
              Active
            </label>
            {formError && <p className="error-text">{formError}</p>}
            <div className="split">
              <span className="help">Free add-ons are still shown to customers.</span>
              <div className="table-actions">
                <button type="button" className="btn btn--ghost" onClick={() => setAddOnEditor(null)} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  {saving ? <Spinner /> : null}
                  {addOnEditor.mode === "create" ? "Create add-on" : "Save changes"}
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(sizeTarget)}
        onClose={() => setSizeTarget(null)}
        onConfirm={removeSize}
        title="Deactivate size"
        message={sizeTarget ? `${sizeTarget.name} will no longer be offered for this product.` : ""}
        confirmLabel="Deactivate"
        tone="danger"
      />
      <ConfirmModal
        open={Boolean(addOnTarget)}
        onClose={() => setAddOnTarget(null)}
        onConfirm={removeAddOn}
        title="Deactivate add-on"
        message={addOnTarget ? `${addOnTarget.name} will no longer be offered at checkout.` : ""}
        confirmLabel="Deactivate"
        tone="danger"
      />
    </>
  );
}
