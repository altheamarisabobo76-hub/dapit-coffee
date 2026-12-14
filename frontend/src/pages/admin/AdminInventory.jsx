import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  Boxes,
  MinusCircle,
  PackagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { adminApi } from "../../api/endpoints.js";
import { getErrorMessage } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import { dateOnly, dateTime, money, number, titleCase } from "../../utils/format.js";
import Modal from "../../components/Modal.jsx";
import Spinner from "../../components/Spinner.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ConfirmModal from "../../components/ConfirmModal.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";

const EMPTY = {
  name: "",
  category: "Coffee",
  unit: "g",
  currentStock: "0",
  minimumStock: "0",
  unitCost: "0",
  expirationDate: "",
  active: true,
  supplierId: "",
};

const TABS = [
  { key: "ITEMS", label: "Ingredients" },
  { key: "ALERTS", label: "Stock alerts" },
  { key: "MOVEMENTS", label: "Stock movements" },
];

export default function AdminInventory() {
  const toast = useToast();
  const [tab, setTab] = useState("ITEMS");
  const [items, setItems] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [onlyLow, setOnlyLow] = useState(false);
  const [editor, setEditor] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [restockTarget, setRestockTarget] = useState(null);
  const [restockForm, setRestockForm] = useState({ quantity: "", reason: "Stock delivery", expirationDate: "", supplierId: "" });
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustForm, setAdjustForm] = useState({ quantity: "", reason: "" });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const [itemRows, supplierRows, alertRows, txRows] = await Promise.all([
          adminApi.inventory(),
          adminApi.suppliers(),
          adminApi.alerts(onlyOpen),
          adminApi.transactions(),
        ]);
        setItems(Array.isArray(itemRows) ? itemRows : []);
        setSuppliers(Array.isArray(supplierRows) ? supplierRows : []);
        setAlerts(Array.isArray(alertRows) ? alertRows : []);
        setTransactions(Array.isArray(txRows) ? txRows : []);
        setError("");
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [onlyOpen]
  );

  useEffect(() => {
    load();
  }, [load]);

  const filteredItems = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesTerm =
        !term ||
        item.name.toLowerCase().includes(term) ||
        (item.category || "").toLowerCase().includes(term);
      const matchesLow = !onlyLow || item.lowStock || item.outOfStock;
      return matchesTerm && matchesLow;
    });
  }, [items, search, onlyLow]);

  const filteredAlerts = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return alerts;
    return alerts.filter((alert) => JSON.stringify(alert).toLowerCase().includes(term));
  }, [alerts, search]);

  const filteredTransactions = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return transactions;
    return transactions.filter((tx) => JSON.stringify(tx).toLowerCase().includes(term));
  }, [transactions, search]);

  const openCreate = () => {
    setForm(EMPTY);
    setFormError("");
    setEditor({ mode: "create" });
  };

  const openEdit = (item) => {
    setForm({
      name: item.name,
      category: item.category,
      unit: item.unit,
      currentStock: String(item.currentStock),
      minimumStock: String(item.minimumStock),
      unitCost: String(item.unitCost),
      expirationDate: item.expirationDate || "",
      active: Boolean(item.active),
      supplierId: item.supplierId ? String(item.supplierId) : "",
    });
    setFormError("");
    setEditor({ mode: "edit", item });
  };

  const saveItem = async (event) => {
    event.preventDefault();
    setFormError("");
    if (!form.name.trim() || !form.category.trim() || !form.unit.trim()) {
      return setFormError("Name, category, and unit are required.");
    }
    if (Number(form.currentStock) < 0 || Number(form.minimumStock) < 0 || Number(form.unitCost) < 0) {
      return setFormError("Stock and cost values cannot be negative.");
    }
    const payload = {
      name: form.name.trim(),
      category: form.category.trim(),
      unit: form.unit.trim(),
      currentStock: Number(form.currentStock || 0),
      minimumStock: Number(form.minimumStock || 0),
      unitCost: Number(form.unitCost || 0),
      expirationDate: form.expirationDate || null,
      active: form.active,
      supplierId: form.supplierId === "" ? null : Number(form.supplierId),
    };
    setSaving(true);
    try {
      if (editor.mode === "create") {
        await adminApi.createInventory(payload);
        toast.success(`${payload.name} added to inventory.`);
      } else {
        await adminApi.updateInventory(editor.item.id, payload);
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

  const submitRestock = async (event) => {
    event.preventDefault();
    if (!restockForm.quantity || Number(restockForm.quantity) <= 0) return;
    setSaving(true);
    try {
      await adminApi.restock(restockTarget.id, {
        quantity: Number(restockForm.quantity),
        reason: restockForm.reason.trim() || "Stock received",
        expirationDate: restockForm.expirationDate || null,
        supplierId: restockForm.supplierId === "" ? null : Number(restockForm.supplierId),
      });
      toast.success(`${restockTarget.name} restocked.`);
      setRestockTarget(null);
      await load(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const submitAdjust = async (event) => {
    event.preventDefault();
    if (!adjustForm.quantity || Number(adjustForm.quantity) === 0) return;
    setSaving(true);
    try {
      await adminApi.adjust(adjustTarget.id, {
        quantity: Number(adjustForm.quantity),
        reason: adjustForm.reason.trim() || "Manual adjustment",
      });
      toast.success(`${adjustTarget.name} adjusted.`);
      setAdjustTarget(null);
      await load(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const removeItem = async () => {
    await adminApi.deleteInventory(deleteTarget.id);
    toast.success(`${deleteTarget.name} deactivated.`);
    await load(true);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Stock room</span>
          <h1>Inventory</h1>
          <p>
            Every order deducts its recipe ingredients automatically. Restock here to resolve low and
            out-of-stock alerts.
          </p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--outline btn--sm" onClick={() => load(true)} disabled={refreshing}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button type="button" className="btn btn--primary btn--sm" onClick={openCreate}>
            <Plus size={15} /> New ingredient
          </button>
        </div>
      </div>

      {error && (
        <div className="alert-strip alert-strip--danger">
          <span>{error}</span>
        </div>
      )}

      <div className="toolbar">
        <div className="tabs">
          {TABS.map((entry) => (
            <button
              key={entry.key}
              type="button"
              className={`tab${tab === entry.key ? " is-active" : ""}`}
              onClick={() => setTab(entry.key)}
            >
              {entry.label}
              {entry.key === "ALERTS" && alerts.filter((alert) => !alert.resolved).length > 0 && (
                <span style={{ marginLeft: 6, opacity: 0.75 }}>
                  {alerts.filter((alert) => !alert.resolved).length}
                </span>
              )}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          {tab === "ALERTS" && (
            <label className="help" style={{ display: "flex", gap: 7, alignItems: "center" }}>
              <input type="checkbox" checked={onlyOpen} onChange={(event) => setOnlyOpen(event.target.checked)} />
              Open only
            </label>
          )}
          {tab === "ITEMS" && (
            <label className="help" style={{ display: "flex", gap: 7, alignItems: "center" }}>
              <input type="checkbox" checked={onlyLow} onChange={(event) => setOnlyLow(event.target.checked)} />
              Low / out only
            </label>
          )}
          <div className="search-box">
            <Search size={16} />
            <input
              className="input"
              placeholder="Search inventory..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search inventory"
            />
          </div>
        </div>
      </div>

      <div className="card card--flush">
        {loading ? (
          <div className="loading-screen">
            <div>
              <Spinner large />
              <span>Counting the stock room...</span>
            </div>
          </div>
        ) : tab === "ITEMS" ? (
          filteredItems.length === 0 ? (
            <EmptyState
              icon={Boxes}
              title="No ingredients found"
              message="Add the ingredients you track, then connect them to products through recipes."
              action={
                <button type="button" className="btn btn--primary" onClick={openCreate}>
                  <Plus size={16} /> New ingredient
                </button>
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Ingredient</th>
                    <th>Category</th>
                    <th>On hand</th>
                    <th>Minimum</th>
                    <th>Unit cost</th>
                    <th>Stock value</th>
                    <th>Expires</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="table-main">{item.name}</div>
                        <div className="table-sub">Updated {dateTime(item.updatedAt)}</div>
                        {item.supplierName && (
                          <div className="table-sub">Supplier: {item.supplierName}</div>
                        )}
                      </td>
                      <td>{item.category}</td>
                      <td>
                        <strong>
                          {number(item.currentStock, 2)} {item.unit}
                        </strong>
                      </td>
                      <td>
                        {number(item.minimumStock, 2)} {item.unit}
                      </td>
                      <td>{money(item.unitCost)}</td>
                      <td>{money(item.stockValue)}</td>
                      <td>{item.expirationDate ? dateOnly(item.expirationDate) : "—"}</td>
                      <td>
                        {item.outOfStock ? (
                          <span className="badge badge--danger">Out of stock</span>
                        ) : item.lowStock ? (
                          <span className="badge badge--warning">Low stock</span>
                        ) : (
                          <span className="badge badge--success">Healthy</span>
                        )}
                        {!item.active && <div className="table-sub">Deactivated</div>}
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn btn--success-soft btn--sm"
                            onClick={() => {
                              setRestockForm({
                                quantity: "",
                                reason: "Stock delivery",
                                expirationDate: "",
                                supplierId: item.supplierId ? String(item.supplierId) : "",
                              });
                              setRestockTarget(item);
                            }}
                          >
                            <PackagePlus size={14} /> Restock
                          </button>
                          <button
                            type="button"
                            className="btn btn--outline btn--sm"
                            onClick={() => {
                              setAdjustForm({ quantity: "", reason: "" });
                              setAdjustTarget(item);
                            }}
                          >
                            <MinusCircle size={14} /> Adjust
                          </button>
                          <button type="button" className="btn btn--ghost btn--sm" onClick={() => openEdit(item)}>
                            <Pencil size={14} /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn--danger-soft btn--sm"
                            onClick={() => setDeleteTarget(item)}
                          >
                            <Trash2 size={14} /> Off
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : tab === "ALERTS" ? (
          filteredAlerts.length === 0 ? (
            <EmptyState
              icon={AlertTriangle}
              title="No stock alerts"
              message="Alerts are raised automatically when stock reaches the minimum or runs out."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Type</th>
                    <th>Stock</th>
                    <th>Minimum</th>
                    <th>Message</th>
                    <th>Raised</th>
                    <th>State</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAlerts.map((alert) => (
                    <tr key={alert.id}>
                      <td className="table-main">{alert.itemName}</td>
                      <td>
                        <StatusBadge
                          status={alert.alertType}
                          label={alert.alertType === "OUT_OF_STOCK" ? "Out of stock" : "Low stock"}
                        />
                      </td>
                      <td>
                        {number(alert.currentStock)} {alert.unit}
                      </td>
                      <td>
                        {number(alert.minimumStock)} {alert.unit}
                      </td>
                      <td style={{ maxWidth: 320 }}>{alert.message}</td>
                      <td>{dateTime(alert.createdAt)}</td>
                      <td>
                        <span className={`badge badge--${alert.resolved ? "success" : "warning"}`}>
                          {alert.resolved ? "Resolved" : "Open"}
                        </span>
                        {alert.resolvedAt && <div className="table-sub">{dateTime(alert.resolvedAt)}</div>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : filteredTransactions.length === 0 ? (
          <EmptyState
            icon={ArrowLeftRight}
            title="No stock movements yet"
            message="Order deductions, restocks, and corrections will appear here."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Item</th>
                  <th>Type</th>
                  <th>Change</th>
                  <th>Previous</th>
                  <th>New</th>
                  <th>Reason</th>
                  <th>Reference</th>
                  <th>By</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id}>
                    <td>{dateTime(tx.createdAt)}</td>
                    <td className="table-main">{tx.itemName}</td>
                    <td>{titleCase(tx.type)}</td>
                    <td>
                      <span
                        style={{
                          fontWeight: 700,
                          color: Number(tx.quantity) >= 0 ? "var(--success)" : "var(--danger)",
                        }}
                      >
                        {Number(tx.quantity) > 0 ? "+" : ""}
                        {number(tx.quantity, 2)} {tx.unit}
                      </span>
                    </td>
                    <td>{number(tx.previousStock, 2)}</td>
                    <td>{number(tx.newStock, 2)}</td>
                    <td style={{ maxWidth: 260 }}>{tx.reason}</td>
                    <td>{tx.reference || "—"}</td>
                    <td>{tx.performedBy || "System"}</td>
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
        title={editor?.mode === "create" ? "New ingredient" : "Edit ingredient"}
        subtitle="Changing the stock here is recorded as an adjustment in the movement log."
        size="wide"
      >
        {editor && (
          <form className="stack" onSubmit={saveItem}>
            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="inventory-name">Name</label>
                <input
                  id="inventory-name"
                  className="input"
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  maxLength={120}
                  required
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="inventory-category">Category</label>
                <input
                  id="inventory-category"
                  className="input"
                  value={form.category}
                  onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
                  maxLength={80}
                  required
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="inventory-unit">Unit</label>
                <input
                  id="inventory-unit"
                  className="input"
                  value={form.unit}
                  onChange={(event) => setForm((current) => ({ ...current, unit: event.target.value }))}
                  placeholder="g, ml, pcs, kg"
                  maxLength={20}
                  required
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="inventory-cost">Unit cost (PHP)</label>
                <input
                  id="inventory-cost"
                  type="number"
                  min="0"
                  step="0.01"
                  className="input"
                  value={form.unitCost}
                  onChange={(event) => setForm((current) => ({ ...current, unitCost: event.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="inventory-stock">Current stock</label>
                <input
                  id="inventory-stock"
                  type="number"
                  min="0"
                  step="0.01"
                  className="input"
                  value={form.currentStock}
                  onChange={(event) => setForm((current) => ({ ...current, currentStock: event.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="inventory-minimum">Minimum stock</label>
                <input
                  id="inventory-minimum"
                  type="number"
                  min="0"
                  step="0.01"
                  className="input"
                  value={form.minimumStock}
                  onChange={(event) => setForm((current) => ({ ...current, minimumStock: event.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="inventory-expiration">Expiration date</label>
                <input
                  id="inventory-expiration"
                  type="date"
                  className="input"
                  value={form.expirationDate}
                  onChange={(event) => setForm((current) => ({ ...current, expirationDate: event.target.value }))}
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="inventory-supplier">Supplier (optional)</label>
                <select
                  id="inventory-supplier"
                  className="select"
                  value={form.supplierId}
                  onChange={(event) => setForm((current) => ({ ...current, supplierId: event.target.value }))}
                >
                  <option value="">No supplier</option>
                  {suppliers.filter((supplier) => supplier.active).map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.name}
                    </option>
                  ))}
                </select>
              </div>
              <label className="help" style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 26 }}>
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(event) => setForm((current) => ({ ...current, active: event.target.checked }))}
                />
                Active ingredient
              </label>
            </div>
            {formError && <p className="error-text">{formError}</p>}
            <div className="split">
              <span className="help">Products using this ingredient stay linked by their recipes.</span>
              <div className="table-actions">
                <button type="button" className="btn btn--ghost" onClick={() => setEditor(null)} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  {saving ? <Spinner /> : null}
                  {editor.mode === "create" ? "Create ingredient" : "Save changes"}
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(restockTarget)}
        onClose={() => !saving && setRestockTarget(null)}
        title="Restock ingredient"
        subtitle={restockTarget ? `${restockTarget.name} · currently ${number(restockTarget.currentStock, 2)} ${restockTarget.unit}` : ""}
      >
        {restockTarget && (
          <form className="stack" onSubmit={submitRestock}>
            <div className="field">
              <label className="label" htmlFor="restock-quantity">
                Quantity to add ({restockTarget.unit})
              </label>
              <input
                id="restock-quantity"
                type="number"
                min="0.01"
                step="0.01"
                className="input"
                value={restockForm.quantity}
                onChange={(event) => setRestockForm((current) => ({ ...current, quantity: event.target.value }))}
                required
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="restock-reason">Reason</label>
              <input
                id="restock-reason"
                className="input"
                value={restockForm.reason}
                onChange={(event) => setRestockForm((current) => ({ ...current, reason: event.target.value }))}
                maxLength={500}
                required
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="restock-expiration">New expiration date (optional)</label>
              <input
                id="restock-expiration"
                type="date"
                className="input"
                value={restockForm.expirationDate}
                onChange={(event) =>
                  setRestockForm((current) => ({ ...current, expirationDate: event.target.value }))
                }
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="restock-supplier">Supplier (optional)</label>
              <select
                id="restock-supplier"
                className="select"
                value={restockForm.supplierId}
                onChange={(event) =>
                  setRestockForm((current) => ({ ...current, supplierId: event.target.value }))
                }
              >
                <option value="">Use item supplier</option>
                {suppliers.filter((supplier) => supplier.active).map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="table-actions" style={{ justifyContent: "flex-end" }}>
              <button type="button" className="btn btn--ghost" onClick={() => setRestockTarget(null)} disabled={saving}>
                Cancel
              </button>
              <button type="submit" className="btn btn--success" disabled={saving}>
                {saving ? <Spinner /> : <PackagePlus size={16} />} Add stock
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(adjustTarget)}
        onClose={() => !saving && setAdjustTarget(null)}
        title="Adjust stock"
        subtitle={
          adjustTarget
            ? `${adjustTarget.name} · currently ${number(adjustTarget.currentStock, 2)} ${adjustTarget.unit}`
            : ""
        }
      >
        {adjustTarget && (
          <form className="stack" onSubmit={submitAdjust}>
            <div className="field">
              <label className="label" htmlFor="adjust-quantity">
                Change ({adjustTarget.unit}) — use a negative number to deduct
              </label>
              <input
                id="adjust-quantity"
                type="number"
                step="0.01"
                className="input"
                value={adjustForm.quantity}
                onChange={(event) => setAdjustForm((current) => ({ ...current, quantity: event.target.value }))}
                placeholder="e.g. -50 for spoilage"
                required
              />
            </div>
            <div className="field">
              <label className="label" htmlFor="adjust-reason">Reason</label>
              <textarea
                id="adjust-reason"
                className="textarea"
                value={adjustForm.reason}
                onChange={(event) => setAdjustForm((current) => ({ ...current, reason: event.target.value }))}
                maxLength={500}
                placeholder="Spoilage, spillage, stock count correction..."
                required
              />
            </div>
            <div className="table-actions" style={{ justifyContent: "flex-end" }}>
              <button type="button" className="btn btn--ghost" onClick={() => setAdjustTarget(null)} disabled={saving}>
                Cancel
              </button>
              <button type="submit" className="btn btn--primary" disabled={saving}>
                {saving ? <Spinner /> : <MinusCircle size={16} />} Apply adjustment
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={removeItem}
        title="Deactivate ingredient"
        message={
          deleteTarget
            ? `${deleteTarget.name} will be hidden from stock screens. Historical movements remain visible.`
            : ""
        }
        confirmLabel="Deactivate"
        tone="danger"
      />
    </>
  );
}
