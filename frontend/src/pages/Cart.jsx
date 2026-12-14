import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Coffee, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "../context/CartContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { money } from "../utils/format.js";
import EmptyState from "../components/EmptyState.jsx";

export default function Cart() {
  const { items, setQuantity, setNotes, remove, subtotal, count } = useCart();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleRemove = (item) => {
    remove(item.lineId);
    toast.info(`${item.name} removed from your cart.`);
  };

  const handleCheckout = () => {
    if (!user) {
      toast.info("Please sign in to continue to checkout. Your cart will be kept.");
      navigate("/login?redirect=/checkout");
      return;
    }
    if (user.role !== "CUSTOMER") {
      toast.warning("Only customer accounts can place online orders.");
      return;
    }
    navigate("/checkout");
  };

  if (items.length === 0) {
    return (
      <div className="page container">
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          message="Add a drink or snack from the menu and it will appear here. You can build your cart as a guest."
          action={
            <Link to="/menu" className="btn btn--primary">
              Browse the menu <ArrowRight size={16} />
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        <div className="page-head">
          <div>
            <span className="eyebrow">Your order</span>
            <h1>Cart</h1>
            <p>{count} item(s) ready for pickup. You can adjust quantities or add a note for the barista.</p>
          </div>
          <Link to="/menu" className="btn btn--outline btn--sm">
            <Coffee size={15} /> Continue shopping
          </Link>
        </div>

        <div className="cart-layout">
          <div className="card">
            {items.map((item) => (
              <div key={item.lineId} className="cart-line">
                <div className="cart-line__media">
                  <Coffee size={26} />
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                  )}
                </div>
                <div>
                  <h3>{item.name}</h3>
                  <div className="cart-line__meta">
                    {item.sizeName && <span>{item.sizeName} · </span>}
                    {item.sugarLevel && <span>Sugar {item.sugarLevel} · </span>}
                    {item.addOnNames?.length > 0 && <span>{item.addOnNames.join(", ")} · </span>}
                    {money(item.price)} each
                  </div>
                  <input
                    className="input"
                    style={{ marginTop: 8, padding: "7px 10px", fontSize: 12.5 }}
                    placeholder="Add a note for this item (optional)"
                    value={item.notes || ""}
                    maxLength={500}
                    onChange={(event) => setNotes(item.lineId, event.target.value)}
                  />
                </div>
                <div className="cart-line__right">
                  <strong>{money(Number(item.price) * Number(item.quantity))}</strong>
                  <div className="qty">
                    <button
                      type="button"
                      onClick={() => setQuantity(item.lineId, item.quantity - 1)}
                      aria-label="Decrease quantity"
                    >
                      <Minus size={14} />
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity(item.lineId, item.quantity + 1)}
                      aria-label="Increase quantity"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => handleRemove(item)}>
                    <Trash2 size={14} /> Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="card summary-card">
            <h3 style={{ fontSize: 21, marginBottom: 6 }}>Order summary</h3>
            <p className="help" style={{ marginBottom: 14 }}>
              Prices are confirmed by the server at checkout.
            </p>
            <div className="summary-row">
              <span>Items</span>
              <span>{count}</span>
            </div>
            <div className="summary-row">
              <span>Subtotal</span>
              <span>{money(subtotal)}</span>
            </div>
            <div className="summary-row">
              <span>Pickup</span>
              <span>Free</span>
            </div>
            <div className="summary-row summary-row--total">
              <span>Total</span>
              <strong>{money(subtotal)}</strong>
            </div>
            <button type="button" className="btn btn--primary btn--block" style={{ marginTop: 16 }} onClick={handleCheckout}>
              Proceed to checkout <ArrowRight size={16} />
            </button>
            {!user && (
              <p className="help" style={{ marginTop: 10, textAlign: "center" }}>
                You will be asked to sign in. Your cart is saved.
              </p>
            )}
            <div className="alert-strip alert-strip--info" style={{ marginTop: 16 }}>
              <Coffee size={15} />
              <span>Orders are for store pickup. Please arrive around your chosen pickup time.</span>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
