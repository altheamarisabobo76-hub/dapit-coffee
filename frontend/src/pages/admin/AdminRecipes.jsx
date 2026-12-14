import { useCallback, useEffect, useMemo, useState } from "react";
import { ClipboardList, Pencil, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { adminApi } from "../../api/endpoints.js";
import { getErrorMessage } from "../../api/client.js";
import { useToast } from "../../context/ToastContext.jsx";
import { dateOnly, money, number } from "../../utils/format.js";
import Modal from "../../components/Modal.jsx";
import Spinner from "../../components/Spinner.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ConfirmModal from "../../components/ConfirmModal.jsx";

const blankIngredient = () => ({ inventoryItemId: "", quantity: "", notes: "" });

export default function AdminRecipes() {
  const toast = useToast();
  const [recipes, setRecipes] = useState([]);
  const [products, setProducts] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState(null);
  const [form, setForm] = useState({ productId: "", name: "", instructions: "", active: true, ingredients: [blankIngredient()] });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const [recipeRows, productRows, inventoryRows] = await Promise.all([
        adminApi.recipes(),
        adminApi.products(),
        adminApi.inventory(),
      ]);
      setRecipes(Array.isArray(recipeRows) ? recipeRows : []);
      setProducts(Array.isArray(productRows) ? productRows : []);
      setInventory(Array.isArray(inventoryRows) ? inventoryRows.filter((item) => item.active) : []);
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
    if (!term) return recipes;
    return recipes.filter(
      (recipe) =>
        recipe.productName.toLowerCase().includes(term) ||
        recipe.name.toLowerCase().includes(term) ||
        (recipe.ingredients || []).some((ingredient) => ingredient.itemName.toLowerCase().includes(term))
    );
  }, [recipes, search]);

  const productsWithoutRecipe = useMemo(
    () => products.filter((product) => product.active && !product.hasRecipe),
    [products]
  );

  const openCreate = () => {
    const product = productsWithoutRecipe[0];
    setForm({
      productId: product ? String(product.id) : "",
      name: product ? `${product.name} recipe` : "",
      instructions: "",
      active: true,
      ingredients: [blankIngredient()],
    });
    setFormError("");
    setEditor({ mode: "create" });
  };

  const openEdit = (recipe) => {
    setForm({
      productId: String(recipe.productId),
      name: recipe.name,
      instructions: recipe.instructions || "",
      active: Boolean(recipe.active),
      ingredients: (recipe.ingredients || []).map((ingredient) => ({
        inventoryItemId: String(ingredient.inventoryItemId),
        quantity: String(ingredient.quantity),
        notes: ingredient.notes || "",
      })),
    });
    setFormError("");
    setEditor({ mode: "edit", recipe });
  };

  const chooseProduct = (value) => {
    const product = products.find((entry) => String(entry.id) === value);
    setForm((current) => ({
      ...current,
      productId: value,
      name: current.name || (product ? `${product.name} recipe` : ""),
    }));
  };

  const updateIngredient = (index, field, value) => {
    setForm((current) => ({
      ...current,
      ingredients: current.ingredients.map((ingredient, i) =>
        i === index ? { ...ingredient, [field]: value } : ingredient
      ),
    }));
  };

  const addIngredient = () => {
    setForm((current) => ({ ...current, ingredients: [...current.ingredients, blankIngredient()] }));
  };

  const removeIngredient = (index) => {
    setForm((current) => ({
      ...current,
      ingredients: current.ingredients.filter((_, i) => i !== index),
    }));
  };

  const save = async (event) => {
    event.preventDefault();
    setFormError("");
    if (!form.productId) return setFormError("Choose the product this recipe belongs to.");
    if (!form.name.trim()) return setFormError("Give the recipe a name.");
    const ingredients = form.ingredients
      .filter((ingredient) => ingredient.inventoryItemId && Number(ingredient.quantity) > 0)
      .map((ingredient) => ({
        inventoryItemId: Number(ingredient.inventoryItemId),
        quantity: Number(ingredient.quantity),
        notes: ingredient.notes.trim() || undefined,
      }));
    if (ingredients.length === 0) return setFormError("Add at least one ingredient with a quantity.");
    const ids = ingredients.map((ingredient) => ingredient.inventoryItemId);
    if (new Set(ids).size !== ids.length) return setFormError("Each ingredient can only appear once.");

    const payload = {
      productId: Number(form.productId),
      name: form.name.trim(),
      instructions: form.instructions.trim() || undefined,
      active: form.active,
      ingredients,
    };
    setSaving(true);
    try {
      if (editor.mode === "create") {
        await adminApi.createRecipe(payload);
        toast.success("Recipe created. Orders will now deduct its ingredients.");
      } else {
        await adminApi.updateRecipe(editor.recipe.id, payload);
        toast.success("Recipe updated.");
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
    await adminApi.deleteRecipe(deleteTarget.id);
    toast.success("Recipe removed. The product no longer tracks ingredients automatically.");
    await load(true);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Catalog</span>
          <h1>Recipes</h1>
          <p>Recipes connect products to inventory so every sale deducts ingredients automatically.</p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--outline btn--sm" onClick={() => load(true)} disabled={refreshing}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button type="button" className="btn btn--primary btn--sm" onClick={openCreate}>
            <Plus size={15} /> New recipe
          </button>
        </div>
      </div>

      <div className="toolbar">
        <span className="help">
          {recipes.length} recipe(s) · {productsWithoutRecipe.length} product(s) without a recipe
        </span>
        <div className="search-box">
          <Search size={16} />
          <input
            className="input"
            placeholder="Search recipes or ingredients..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search recipes"
          />
        </div>
      </div>

      {error && (
        <div className="alert-strip alert-strip--danger" style={{ marginBottom: 18 }}>
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="loading-screen">
          <div>
            <Spinner large />
            <span>Loading recipes...</span>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={ClipboardList}
            title="No recipes found"
            message="Create a recipe to start deducting ingredients when a product is ordered."
            action={
              <button type="button" className="btn btn--primary" onClick={openCreate}>
                <Plus size={16} /> New recipe
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid-2">
          {filtered.map((recipe) => (
            <div key={recipe.id} className="card">
              <div className="card__header">
                <div>
                  <span className="card__title">{recipe.productName}</span>
                  <span className="card__subtitle">
                    {recipe.name} · updated {dateOnly(recipe.updatedAt)}
                  </span>
                </div>
                <span className={`badge badge--${recipe.active ? "success" : "neutral"}`}>
                  {recipe.active ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="card__body stack">
                {recipe.instructions && <p className="help">{recipe.instructions}</p>}
                <div className="stack stack--sm">
                  {(recipe.ingredients || []).map((ingredient) => (
                    <div key={ingredient.id} className="summary-row">
                      <span>
                        {ingredient.itemName}
                        {ingredient.notes ? <span className="help"> · {ingredient.notes}</span> : null}
                      </span>
                      <span>
                        {number(ingredient.quantity, 2)} {ingredient.unit} · {money(ingredient.lineCost)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="summary-row summary-row--total">
                  <span>Estimated ingredient cost</span>
                  <strong>{money(recipe.estimatedCost)}</strong>
                </div>
                <div className="table-actions">
                  <button type="button" className="btn btn--outline btn--sm" onClick={() => openEdit(recipe)}>
                    <Pencil size={14} /> Edit recipe
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger-soft btn--sm"
                    onClick={() => setDeleteTarget(recipe)}
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(editor)}
        onClose={() => !saving && setEditor(null)}
        title={editor?.mode === "create" ? "New recipe" : `Edit ${editor?.recipe?.productName} recipe`}
        subtitle="Quantities are deducted from inventory for every unit ordered."
        size="xl"
      >
        {editor && (
          <form className="stack" onSubmit={save}>
            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="recipe-product">Product</label>
                <select
                  id="recipe-product"
                  className="select"
                  value={form.productId}
                  onChange={(event) => chooseProduct(event.target.value)}
                  disabled={editor.mode === "edit"}
                  required
                >
                  <option value="">Choose a product</option>
                  {editor.mode === "edit" ? (
                    <option value={form.productId}>{editor.recipe.productName}</option>
                  ) : (
                    productsWithoutRecipe.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name}
                      </option>
                    ))
                  )}
                </select>
                {editor.mode === "create" && productsWithoutRecipe.length === 0 && (
                  <span className="help">Every active product already has a recipe.</span>
                )}
              </div>
              <div className="field">
                <label className="label" htmlFor="recipe-name">Recipe name</label>
                <input
                  id="recipe-name"
                  className="input"
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  maxLength={120}
                  required
                />
              </div>
              <div className="field field--full">
                <label className="label" htmlFor="recipe-instructions">Instructions (optional)</label>
                <textarea
                  id="recipe-instructions"
                  className="textarea"
                  value={form.instructions}
                  onChange={(event) => setForm((current) => ({ ...current, instructions: event.target.value }))}
                  maxLength={1000}
                />
              </div>
            </div>

            <div>
              <div className="split" style={{ marginBottom: 10 }}>
                <span className="label" style={{ fontSize: 13 }}>Ingredients</span>
                <button type="button" className="btn btn--outline btn--sm" onClick={addIngredient}>
                  <Plus size={14} /> Add ingredient
                </button>
              </div>
              <div className="stack stack--sm">
                {form.ingredients.map((ingredient, index) => (
                  <div key={index} className="ingredient-row">
                    <select
                      className="select"
                      value={ingredient.inventoryItemId}
                      onChange={(event) => updateIngredient(index, "inventoryItemId", event.target.value)}
                      aria-label="Ingredient"
                    >
                      <option value="">Choose ingredient</option>
                      {inventory.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} ({item.unit}) — {number(item.currentStock, 2)} on hand
                        </option>
                      ))}
                    </select>
                    <input
                      className="input"
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="Quantity"
                      value={ingredient.quantity}
                      onChange={(event) => updateIngredient(index, "quantity", event.target.value)}
                      aria-label="Quantity"
                    />
                    <button
                      type="button"
                      className="btn btn--ghost btn--icon"
                      onClick={() => removeIngredient(index)}
                      disabled={form.ingredients.length === 1}
                      aria-label="Remove ingredient"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <label className="help" style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => setForm((current) => ({ ...current, active: event.target.checked }))}
              />
              Recipe is active and should be used for availability and deductions
            </label>

            {formError && <p className="error-text">{formError}</p>}

            <div className="split">
              <span className="help">Out-of-stock ingredients automatically hide the product from ordering.</span>
              <div className="table-actions">
                <button type="button" className="btn btn--ghost" onClick={() => setEditor(null)} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  {saving ? <Spinner /> : null}
                  {editor.mode === "create" ? "Create recipe" : "Save changes"}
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
        title="Delete recipe"
        message={
          deleteTarget
            ? `The recipe for ${deleteTarget.productName} will be removed. The product stays on the menu but will no longer deduct ingredients.`
            : ""
        }
        confirmLabel="Delete recipe"
        tone="danger"
      />
    </>
  );
}
