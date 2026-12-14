import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  Clock,
  Coffee,
  Lock,
  MapPin,
  Printer,
  ShoppingBag,
  Smartphone,
  User,
} from "lucide-react";
import { menuApi, orderApi } from "../api/endpoints.js";
import { getErrorMessage } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { money, toLocalInputValue } from "../utils/format.js";
import GcashSubmitForm from "../components/GcashSubmitForm.jsx";
import Spinner from "../components/Spinner.jsx";
import EmptyState from "../components/EmptyState.jsx";

const defaultPickup = () => {
  const date = new Date(Date.now() + 30 * 60000);
  date.setSeconds(0, 0);
  return toLocalInputValue(date);
};

export default function Checkout() {
  const { user } = useAuth();
  const { items, subtotal, count, clear } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const [settings, setSettings] = useState({});
  const [form, setForm] = useState({
    customerName: user?.fullName || "",
    contactNumber: user?.phone || "",
    pickupTime: defaultPickup(),
    paymentMethod: "GCASH",
    orderType: "TAKE_OUT",
    specialInstructions: "",
  });
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState(null);
  const [paymentSubmitted, setPaymentSubmitted] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [promoQuote, setPromoQuote] = useState(null);
  const [promoError, setPromoError] = useState("");
  const [promoBusy, setPromoBusy] = useState(false);

  const discount = promoQuote && Number(promoQuote.subtotal) === Number(subtotal)
    ? Number(promoQuote.discount)
    : 0;
  const payableTotal = Math.max(0, Number(subtotal) - discount);

  useEffect(() => {
    menuApi
      .publicSettings()
      .then((data) => setSettings(data || {}))
      .catch(() => setSettings({}));
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [order, paymentSubmitted]);

  const minPickup = useMemo(() => {
    const date = new Date(Date.now() + 10 * 60000);
    date.setSeconds(0, 0);
    return toLocalInputValue(date);
  }, []);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const applyPromo = async () => {
    setPromoError("");
    if (!promoCode.trim()) {
      setPromoError("Enter a promo code first.");
      return;
    }
    setPromoBusy(true);
    try {
      const quote = await menuApi.validatePromo(promoCode.trim(), subtotal);
      setPromoQuote(quote);
      toast.success(`Promo ${quote.code} applied — you save ${money(quote.discount)}.`);
    } catch (err) {
      setPromoQuote(null);
      setPromoError(getErrorMessage(err));
    } finally {
      setPromoBusy(false);
    }
  };

  const removePromo = () => {
    setPromoCode("");
    setPromoQuote(null);
    setPromoError("");
  };

  const placeOrder = async (event) => {
    event.preventDefault();
    setError("");
    if (!form.customerName.trim()) {
      setError("Please enter the name for this order.");
      return;
    }
    if (!form.contactNumber.trim()) {
      setError("Please enter a contact number so staff can reach you.");
      return;
    }
    if (!form.pickupTime) {
      setError("Please choose a pickup time.");
      return;
    }
    setPlacing(true);
    try {
      const created = await orderApi.create({
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          specialInstructions: item.notes || undefined,
          sizeId: item.sizeId || undefined,
          addOnIds: item.addOnIds?.length ? item.addOnIds : undefined,
          sugarLevel: item.sugarLevel || undefined,
        })),
        customerName: form.customerName.trim(),
        contactNumber: form.contactNumber.trim(),
        pickupTime: form.pickupTime.length === 16 ? `${form.pickupTime}:00` : form.pickupTime,
        specialInstructions: form.specialInstructions.trim() || undefined,
        paymentMethod: form.paymentMethod,
        orderType: form.orderType,
        promoCode: promoQuote?.code || undefined,
      });
      clear();
      setOrder(created);
      setPromoQuote(null);
      setPromoCode("");
      toast.success(`Order ${created.reference} placed successfully.`);
      if (created.paymentMethod === "CASH") {
        toast.info("Please pay at the counter when you pick up your order.");
      }
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      toast.error(message);
    } finally {
      setPlacing(false);
    }
  };

  const handlePaymentSubmitted = async (payment) => {
    setPaymentSubmitted(true);
    toast.success("GCash reference submitted for verification.");
    try {
      const fresh = await orderApi.get(order.id);
      setOrder(fresh);
    } catch {
      setOrder((current) => ({
        ...current,
        paymentStatus: payment?.status || "PENDING_VERIFICATION",
        payment,
      }));
    }
  };

  if (!order && items.length === 0) {
    return (
      <div className="page container">
        <EmptyState
          icon={ShoppingBag}
          title="There is nothing to check out"
          message="Your cart is empty. Add something from the menu first."
          action={
            <Link to="/menu" className="btn btn--primary">
              Browse the menu
            </Link>
          }
        />
      </div>
    );
  }

  const success = order && (order.paymentMethod === "CASH" || paymentSubmitted);
  const gcashStep = order && order.paymentMethod === "GCASH" && !paymentSubmitted;

  return (
    <div className="page">
      <div className="container">
        <div className="page-head">
          <div>
            <span className="eyebrow">Checkout</span>
            <h1>{success ? "Order confirmed" : gcashStep ? "Complete your GCash payment" : "Almost there"}</h1>
            <p>
              {success
                ? "We have received your order. You can track its progress from your order history."
                : gcashStep
                ? "Send the exact amount, then submit the GCash reference ID for staff verification."
                : "Confirm your details and choose how you would like to pay."}
            </p>
          </div>
          <Link to="/menu" className="btn btn--outline btn--sm">
            <Coffee size={15} /> Keep browsing
          </Link>
        </div>

        <div className="checkout-steps">
          <span className={`checkout-step ${!order ? "is-active" : "is-done"}`}>
            <b>{order ? "✓" : "1"}</b> Order details
          </span>
          <span className={`checkout-step ${gcashStep ? "is-active" : order ? "is-done" : ""}`}>
            <b>{gcashStep ? "2" : success ? "✓" : "2"}</b> Payment
          </span>
          <span className={`checkout-step ${success ? "is-active" : ""}`}>
            <b>3</b> Confirmation
          </span>
        </div>

        {error && (
          <div className="alert-strip alert-strip--danger" style={{ marginBottom: 18 }}>
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="checkout-layout">
            <div className="card">
              <div className="card__body" style={{ padding: 34, textAlign: "center" }}>
                <span
                  className="empty-state__icon"
                  style={{ background: "var(--success-bg)", color: "var(--success)", margin: "0 auto 14px" }}
                >
                  <CheckCircle2 size={30} />
                </span>
                <h2 style={{ fontSize: 30 }}>Thank you, {order.customerName.split(" ")[0]}!</h2>
                <p className="muted" style={{ marginTop: 8 }}>
                  Your order <strong>{order.reference}</strong> has been sent to our staff.
                </p>
                <div
                  style={{
                    display: "grid",
                    gap: 10,
                    textAlign: "left",
                    maxWidth: 420,
                    margin: "24px auto",
                  }}
                >
                  <div className="summary-row">
                    <span><ShoppingBag size={14} /> Order reference</span>
                    <strong>{order.reference}</strong>
                  </div>
                  <div className="summary-row">
                    <span><Clock size={14} /> Pickup time</span>
                    <span>{new Date(order.pickupTime).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })}</span>
                  </div>
                  <div className="summary-row">
                    <span><Smartphone size={14} /> Payment method</span>
                    <span>{order.paymentMethod === "GCASH" ? "GCash" : "Cash on pickup"}</span>
                  </div>
                  <div className="summary-row">
                    <span><Coffee size={14} /> Order type</span>
                    <span>{order.orderType === "DINE_IN" ? "Dine-in" : "Take-out"}</span>
                  </div>
                  <div className="summary-row">
                    <span><CheckCircle2 size={14} /> Payment status</span>
                    <strong>{order.paymentStatus.replace(/_/g, " ")}</strong>
                  </div>
                  <div className="summary-row summary-row--total">
                    <span>Total</span>
                    <strong>{money(order.total)}</strong>
                  </div>
                </div>
                {order.paymentMethod === "GCASH" && (
                  <div className="alert-strip alert-strip--info" style={{ textAlign: "left" }}>
                    <Lock size={15} />
                    <span>
                      Your GCash reference is waiting for staff verification. We will notify you once it is
                      confirmed.
                    </span>
                  </div>
                )}
                {order.paymentMethod === "CASH" && (
                  <div className="alert-strip alert-strip--warning" style={{ textAlign: "left" }}>
                    <Banknote size={15} />
                    <span>Please pay {money(order.total)} at the counter when you pick up.</span>
                  </div>
                )}
                <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 22, flexWrap: "wrap" }}>
                  <Link to={`/my-orders/${order.id}`} className="btn btn--primary">
                    Track order <ArrowRight size={16} />
                  </Link>
                  <Link to="/my-orders" className="btn btn--outline">
                    My orders
                  </Link>
                  <Link to="/menu" className="btn btn--ghost">
                    Order again
                  </Link>
                  <button type="button" className="btn btn--outline" onClick={() => window.print()}>
                    <Printer size={16} /> Print receipt
                  </button>
                </div>
              </div>
            </div>
            <OrderSummary order={order} />
          </div>
        )}

        {gcashStep && (
          <div className="checkout-layout">
            <div className="card">
              <div className="card__header">
                <div>
                  <span className="card__title">Pay with GCash</span>
                  <span className="card__subtitle">Reference submission for {order.reference}</span>
                </div>
                <span className="badge badge--warning">Awaiting payment</span>
              </div>
              <div className="card__body">
                <GcashSubmitForm order={order} onSubmitted={handlePaymentSubmitted} />
                <p className="help" style={{ marginTop: 14, textAlign: "center" }}>
                  Already paid but need to check something?{" "}
                  <Link to={`/my-orders/${order.id}`} style={{ color: "var(--caramel)", fontWeight: 700 }}>
                    View this order
                  </Link>
                </p>
              </div>
            </div>
            <OrderSummary order={order} />
          </div>
        )}

        {!order && (
          <form className="checkout-layout" onSubmit={placeOrder}>
            <div className="stack">
              <div className="card">
                <div className="card__header">
                  <span className="card__title">
                    <User size={16} style={{ verticalAlign: "-3px" }} /> Pickup details
                  </span>
                </div>
                <div className="card__body">
                  <div className="form-grid">
                    <div className="field">
                      <label className="label" htmlFor="customer-name">Name for this order</label>
                      <input
                        id="customer-name"
                        className="input"
                        value={form.customerName}
                        onChange={(event) => update("customerName", event.target.value)}
                        maxLength={120}
                        required
                      />
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="contact-number">Contact number</label>
                      <input
                        id="contact-number"
                        className="input"
                        value={form.contactNumber}
                        onChange={(event) => update("contactNumber", event.target.value)}
                        maxLength={30}
                        required
                        placeholder="09xx xxx xxxx"
                      />
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="pickup-time">Pickup time</label>
                      <input
                        id="pickup-time"
                        className="input"
                        type="datetime-local"
                        min={minPickup}
                        value={form.pickupTime}
                        onChange={(event) => update("pickupTime", event.target.value)}
                        required
                      />
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="order-type">Order type</label>
                      <select
                        id="order-type"
                        className="select"
                        value={form.orderType}
                        onChange={(event) => update("orderType", event.target.value)}
                      >
                        <option value="TAKE_OUT">Take-out</option>
                        <option value="DINE_IN">Dine-in</option>
                      </select>
                    </div>
                    <div className="field">
                      <label className="label">Pickup location</label>
                      <div className="input" style={{ background: "#f7f2ec", display: "flex", gap: 8, alignItems: "center" }}>
                        <MapPin size={15} />
                        <span style={{ fontSize: 12.5 }}>
                          {settings["shop.address"] || "123 Coffee Lane, Poblacion, Dapit"}
                        </span>
                      </div>
                    </div>
                    <div className="field field--full">
                      <label className="label" htmlFor="order-notes">Order notes (optional)</label>
                      <textarea
                        id="order-notes"
                        className="textarea"
                        value={form.specialInstructions}
                        onChange={(event) => update("specialInstructions", event.target.value)}
                        maxLength={1000}
                        placeholder="Allergies, pickup notes, or anything else the team should know."
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card__header">
                  <span className="card__title">Payment method</span>
                  <span className="badge badge--neutral">Secure</span>
                </div>
                <div className="card__body stack">
                  <div className="payment-choice">
                    <button
                      type="button"
                      className={`payment-option${form.paymentMethod === "GCASH" ? " is-active" : ""}`}
                      onClick={() => update("paymentMethod", "GCASH")}
                    >
                      <span className="payment-option__icon">
                        <Smartphone size={18} />
                      </span>
                      <span>
                        <strong>GCash</strong>
                        <span>Send now, staff verifies your reference before pickup.</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      className={`payment-option${form.paymentMethod === "CASH" ? " is-active" : ""}`}
                      onClick={() => update("paymentMethod", "CASH")}
                    >
                      <span className="payment-option__icon">
                        <Banknote size={18} />
                      </span>
                      <span>
                        <strong>Cash on pickup</strong>
                        <span>Pay at the counter. Staff records your payment on arrival.</span>
                      </span>
                    </button>
                  </div>

                  {form.paymentMethod === "GCASH" ? (
                    <div className="gcash-box">
                      <h4>
                        <Smartphone size={15} style={{ verticalAlign: "-2px" }} /> GCash details
                      </h4>
                      <div className="gcash-account">
                        <span>Account name</span>
                        <strong>{settings["gcash.account_name"] || "Dapit Coffee"}</strong>
                        <span>Number</span>
                        <strong>{settings["gcash.account_number"] || "0917 123 4567"}</strong>
                      </div>
                      <p style={{ fontSize: 12.5, color: "#3d6b92", lineHeight: 1.55 }}>
                        You will see these details again after placing the order, together with a form to submit
                        your GCash reference ID. The amount must match exactly.
                      </p>
                    </div>
                  ) : (
                    <div className="alert-strip alert-strip--warning">
                      <Banknote size={15} />
                      <span>
                        Keep your order reference handy. Cash is recorded at the counter and your order can be
                        completed once paid.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <aside className="card summary-card">
              <h3 style={{ fontSize: 21, marginBottom: 4 }}>Your order</h3>
              <p className="help" style={{ marginBottom: 14 }}>{count} item(s)</p>
              <div style={{ display: "grid", gap: 2, marginBottom: 14 }}>
                {items.map((item) => (
                  <div key={item.lineId} className="summary-row">
                    <span>
                      {item.quantity} × {item.name}
                      {(item.sizeName || item.sugarLevel || item.addOnNames?.length > 0) && (
                        <span className="help" style={{ display: "block" }}>
                          {[item.sizeName, item.sugarLevel ? `Sugar ${item.sugarLevel}` : null, ...(item.addOnNames || [])]
                            .filter(Boolean)
                            .join(", ")}
                        </span>
                      )}
                    </span>
                    <span>{money(Number(item.price) * Number(item.quantity))}</span>
                  </div>
                ))}
              </div>

              <div className="field" style={{ marginBottom: 12 }}>
                <label className="label" htmlFor="promo-code">Promo code</label>
                {promoQuote ? (
                  <div className="promo-applied">
                    <span>
                      <strong>{promoQuote.code}</strong> · {promoQuote.name}
                    </span>
                    <button type="button" className="btn btn--ghost btn--sm" onClick={removePromo}>
                      Remove
                    </button>
                  </div>
                ) : (
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      id="promo-code"
                      className="input"
                      value={promoCode}
                      onChange={(event) => {
                        setPromoCode(event.target.value.toUpperCase());
                        setPromoError("");
                      }}
                      placeholder="e.g. DAPIT10"
                      maxLength={40}
                    />
                    <button
                      type="button"
                      className="btn btn--outline"
                      onClick={applyPromo}
                      disabled={promoBusy || !promoCode.trim()}
                    >
                      {promoBusy ? <Spinner /> : "Apply"}
                    </button>
                  </div>
                )}
                {promoError && (
                  <p className="help" style={{ color: "var(--danger)", marginTop: 6 }}>{promoError}</p>
                )}
              </div>

              <div className="summary-row">
                <span>Subtotal</span>
                <span>{money(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="summary-row" style={{ color: "var(--success)" }}>
                  <span>Discount ({promoQuote?.code})</span>
                  <span>−{money(discount)}</span>
                </div>
              )}
              <div className="summary-row">
                <span>Pickup</span>
                <span>Free</span>
              </div>
              <div className="summary-row summary-row--total">
                <span>Total</span>
                <strong>{money(payableTotal)}</strong>
              </div>
              <button type="submit" className="btn btn--primary btn--block" style={{ marginTop: 16 }} disabled={placing}>
                {placing ? <Spinner /> : <Lock size={15} />}
                {placing ? "Placing order..." : `Place order · ${money(payableTotal)}`}
              </button>
              <p className="help" style={{ marginTop: 10, textAlign: "center" }}>
                Final prices and availability are validated by the server when you place the order.
              </p>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
}

function OrderSummary({ order }) {
  return (
    <aside className="card summary-card">
      <h3 style={{ fontSize: 21, marginBottom: 4 }}>{order.reference}</h3>
      <p className="help" style={{ marginBottom: 14 }}>Placed just now</p>
      <div style={{ display: "grid", gap: 2, marginBottom: 14 }}>
        {order.items?.map((item) => (
          <div key={item.id || item.productName} className="summary-row">
            <span>
              {item.quantity} × {item.productName}
              {(item.sizeName || item.sugarLevel || item.addOnNames) && (
                <span className="help" style={{ display: "block" }}>
                  {[item.sizeName, item.sugarLevel ? `Sugar ${item.sugarLevel}` : null, item.addOnNames]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              )}
            </span>
            <span>{money(item.subtotal)}</span>
          </div>
        ))}
      </div>
      <div className="summary-row">
        <span>Subtotal</span>
        <span>{money(order.subtotal)}</span>
      </div>
      {Number(order.discountAmount) > 0 && (
        <div className="summary-row" style={{ color: "var(--success)" }}>
          <span>Discount {order.promoCode ? `(${order.promoCode})` : ""}</span>
          <span>−{money(order.discountAmount)}</span>
        </div>
      )}
      <div className="summary-row">
        <span>Order type</span>
        <span>{order.orderType === "DINE_IN" ? "Dine-in" : "Take-out"}</span>
      </div>
      <div className="summary-row summary-row--total">
        <span>Total</span>
        <strong>{money(order.total)}</strong>
      </div>
      <div className="summary-row">
        <span>Pickup</span>
        <span>
          {new Date(order.pickupTime).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })}
        </span>
      </div>
      <div className="summary-row">
        <span>Contact</span>
        <span>{order.contactNumber}</span>
      </div>
      <Link to={`/my-orders/${order.id}`} className="btn btn--outline btn--block" style={{ marginTop: 14 }}>
        View order details
      </Link>
    </aside>
  );
}
