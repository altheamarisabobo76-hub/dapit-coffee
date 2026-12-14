import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Clock, Coffee, Minus, Plus, ShoppingBag, Sparkles } from "lucide-react";
import { menuApi } from "../api/endpoints.js";
import { getErrorMessage } from "../api/client.js";
import { useCart } from "../context/CartContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { money } from "../utils/format.js";
import ProductCard from "../components/ProductCard.jsx";
import { LoadingScreen } from "../components/Spinner.jsx";
import EmptyState from "../components/EmptyState.jsx";

const SUGAR_LEVELS = ["0%", "25%", "50%", "75%", "100%"];

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { add } = useCart();
  const toast = useToast();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [sizeId, setSizeId] = useState(null);
  const [selectedAddOnIds, setSelectedAddOnIds] = useState([]);
  const [sugarLevel, setSugarLevel] = useState("100%");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    menuApi
      .product(id)
      .then(async (data) => {
        if (!active) return;
        setProduct(data);
        const firstSize = (data.sizes || []).find((size) => size.active);
        setSizeId(firstSize ? firstSize.id : null);
        setSelectedAddOnIds([]);
        setSugarLevel("100%");
        setQuantity(1);
        setNotes("");
        try {
          const menu = await menuApi.menu({ categoryId: data.categoryId, includeUnavailable: true });
          if (active) setRelated(menu.filter((item) => item.id !== data.id).slice(0, 4));
        } catch {
          /* related items are optional */
        }
      })
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [id]);

  const sizes = useMemo(() => (product?.sizes || []).filter((size) => size.active), [product]);
  const addOns = useMemo(() => (product?.addOns || []).filter((addOn) => addOn.active), [product]);
  const selectedSize = useMemo(
    () => sizes.find((size) => size.id === sizeId) || null,
    [sizes, sizeId]
  );
  const selectedAddOns = useMemo(
    () => addOns.filter((addOn) => selectedAddOnIds.includes(addOn.id)),
    [addOns, selectedAddOnIds]
  );
  const unitPrice = useMemo(() => {
    if (!product) return 0;
    return (
      Number(product.price) +
      Number(selectedSize?.priceAdjustment || 0) +
      selectedAddOns.reduce((sum, addOn) => sum + Number(addOn.price || 0), 0)
    );
  }, [product, selectedSize, selectedAddOns]);
  const lineTotal = useMemo(() => unitPrice * quantity, [unitPrice, quantity]);

  const toggleAddOn = (addOnId) => {
    setSelectedAddOnIds((current) =>
      current.includes(addOnId)
        ? current.filter((value) => value !== addOnId)
        : [...current, addOnId]
    );
  };

  if (loading) return <LoadingScreen label="Fetching your drink..." />;

  if (error || !product) {
    return (
      <div className="page container">
        <EmptyState
          title="We could not find that item"
          message={error || "It may have been removed from the menu."}
          action={
            <Link to="/menu" className="btn btn--primary">
              Back to menu
            </Link>
          }
        />
      </div>
    );
  }

  const handleAdd = (goToCart = false) => {
    if (!product.available) return;
    add(product, quantity, notes.trim(), {
      size: selectedSize,
      addOns: selectedAddOns,
      sugarLevel: product.drink ? sugarLevel : null,
    });
    toast.success(`${quantity} × ${product.name} added to your cart.`);
    if (goToCart) navigate("/cart");
  };

  return (
    <div className="page">
      <div className="container">
        <Link to="/menu" className="btn btn--ghost btn--sm" style={{ marginBottom: 20, paddingLeft: 0 }}>
          <ArrowLeft size={15} /> Back to menu
        </Link>

        <div className="product-detail">
          <div className="product-detail__media">
            <Coffee size={64} strokeWidth={1.1} />
            {product.imageUrl && (
              <img
                src={product.imageUrl}
                alt={product.name}
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            )}
          </div>

          <div className="product-detail__info">
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <span className="badge badge--accent">{product.category}</span>
              {product.bestSeller && <span className="badge badge--warning">Best seller</span>}
              {product.featured && <span className="badge badge--info">Featured</span>}
              <span className={`badge badge--${product.available ? "success" : "danger"}`}>
                {product.available ? "Available" : "Unavailable"}
              </span>
            </div>
            <h1>{product.name}</h1>
            <p className="product-detail__desc">{product.description}</p>

            <div className="split" style={{ justifyContent: "flex-start", gap: 26 }}>
              <div>
                <div className="help">Price</div>
                <div className="price" style={{ fontSize: 32 }}>
                  {money(unitPrice)}
                </div>
                {selectedSize && (
                  <div className="help" style={{ marginTop: 2 }}>
                    {selectedSize.name}
                    {Number(selectedSize.priceAdjustment) !== 0
                      ? ` (+${money(selectedSize.priceAdjustment)})`
                      : ""}
                  </div>
                )}
              </div>
              <div>
                <div className="help">Preparation</div>
                <div style={{ fontWeight: 600, display: "flex", gap: 6, alignItems: "center", marginTop: 4 }}>
                  <Clock size={15} /> 15–20 minutes
                </div>
              </div>
            </div>

            {sizes.length > 0 && (
              <div className="field">
                <label className="label">Choose a size</label>
                <div className="option-pills">
                  {sizes.map((size) => (
                    <button
                      key={size.id}
                      type="button"
                      className={`option-pill${size.id === sizeId ? " is-active" : ""}`}
                      onClick={() => setSizeId(size.id)}
                    >
                      <span>{size.name}</span>
                      <span className="help">
                        {Number(size.priceAdjustment) === 0
                          ? "Included"
                          : `+${money(size.priceAdjustment)}`}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {product.drink && (
              <div className="field">
                <label className="label">Sugar level</label>
                <div className="option-pills">
                  {SUGAR_LEVELS.map((level) => (
                    <button
                      key={level}
                      type="button"
                      className={`option-pill${level === sugarLevel ? " is-active" : ""}`}
                      onClick={() => setSugarLevel(level)}
                      aria-pressed={level === sugarLevel}
                    >
                      <span>{level}</span>
                      <span className="help">
                        {level === "100%"
                          ? "Regular"
                          : level === "0%"
                          ? "No sugar"
                          : "Less sweet"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {addOns.length > 0 && (
              <div className="field">
                <label className="label">Add-ons (optional)</label>
                <div className="option-pills">
                  {addOns.map((addOn) => {
                    const checked = selectedAddOnIds.includes(addOn.id);
                    return (
                      <button
                        key={addOn.id}
                        type="button"
                        className={`option-pill${checked ? " is-active" : ""}`}
                        onClick={() => toggleAddOn(addOn.id)}
                        aria-pressed={checked}
                      >
                        <span>
                          {checked ? "✓ " : "+ "}
                          {addOn.name}
                        </span>
                        <span className="help">
                          {Number(addOn.price) === 0 ? "Free" : `+${money(addOn.price)}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {!product.available && (
              <div className="alert-strip alert-strip--warning">
                <Clock size={16} />
                <span>
                  This item is temporarily unavailable because an ingredient is out of stock. Please check
                  back soon.
                </span>
              </div>
            )}

            <div className="field">
              <label className="label" htmlFor="product-notes">
                Special instructions (optional)
              </label>
              <textarea
                id="product-notes"
                className="textarea"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                maxLength={500}
                placeholder="Less sugar, extra shot, oat milk if available..."
              />
            </div>

            <div className="buy-row">
              <div className="qty" aria-label="Quantity">
                <button
                  type="button"
                  onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                  aria-label="Decrease quantity"
                >
                  <Minus size={15} />
                </button>
                <span>{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((value) => Math.min(50, value + 1))}
                  aria-label="Increase quantity"
                >
                  <Plus size={15} />
                </button>
              </div>
              <button
                type="button"
                className="btn btn--primary btn--lg"
                disabled={!product.available}
                onClick={() => handleAdd(false)}
              >
                <ShoppingBag size={17} /> Add · {money(lineTotal)}
              </button>
              <button
                type="button"
                className="btn btn--accent btn--lg"
                disabled={!product.available}
                onClick={() => handleAdd(true)}
              >
                Buy now
              </button>
            </div>

            <div className="note-box">
              <Sparkles size={14} style={{ verticalAlign: "-2px", marginRight: 5 }} />
              Every order is made to order. If your order requires a recipe item that runs out, our staff will
              contact you before preparation.
            </div>

            <div className="grid-2" style={{ gap: 12 }}>
              <div style={{ display: "flex", gap: 8, fontSize: 12.5 }}>
                <CheckCircle2 size={16} color="var(--success)" /> Freshly prepared after you order
              </div>
              <div style={{ display: "flex", gap: 8, fontSize: 12.5 }}>
                <CheckCircle2 size={16} color="var(--success)" /> GCash or cash payment
              </div>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section style={{ marginTop: 52 }}>
            <div className="section-head">
              <div>
                <span className="eyebrow">You may also like</span>
                <h2 style={{ fontSize: 28 }}>More from {product.category}</h2>
              </div>
              <Link to={`/menu?category=${product.categoryId}`} className="btn btn--outline btn--sm">
                View category
              </Link>
            </div>
            <div className="product-grid">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
