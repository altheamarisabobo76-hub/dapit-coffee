import { Clock, MapPin, Phone, Printer, ReceiptText, User } from "lucide-react";
import StatusBadge from "./StatusBadge.jsx";
import OrderTimeline from "./OrderTimeline.jsx";
import { dateTime, money, titleCase } from "../utils/format.js";

export default function OrderDetailPanel({ order, actions }) {
  if (!order) return null;
  const payment = order.payment;

  return (
    <div className="stack">
      <div className="split">
        <div>
          <div className="eyebrow">Order</div>
          <h2 style={{ fontSize: 28, marginTop: 4 }}>{order.reference}</h2>
          <span className="help">Placed {dateTime(order.createdAt)}</span>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <StatusBadge status={order.status} />
          <StatusBadge status={order.paymentStatus} label={`Payment: ${titleCase(order.paymentStatus)}`} />
          <button type="button" className="btn btn--outline btn--sm" onClick={() => window.print()}>
            <Printer size={14} /> Print
          </button>
        </div>
      </div>

      {actions && <div className="table-actions">{actions}</div>}

      <div className="grid-2">
        <div className="card">
          <div className="card__header">
            <span className="card__title">Customer & pickup</span>
          </div>
          <div className="card__body stack stack--sm">
            <div className="summary-row">
              <span><User size={14} style={{ verticalAlign: "-2px" }} /> Customer</span>
              <strong>{order.customerName}</strong>
            </div>
            <div className="summary-row">
              <span><Phone size={14} style={{ verticalAlign: "-2px" }} /> Contact</span>
              <span>{order.contactNumber}</span>
            </div>
            <div className="summary-row">
              <span><Clock size={14} style={{ verticalAlign: "-2px" }} /> Pickup time</span>
              <span>{dateTime(order.pickupTime)}</span>
            </div>
            <div className="summary-row">
              <span><MapPin size={14} style={{ verticalAlign: "-2px" }} /> Fulfilment</span>
              <span>Store pickup</span>
            </div>
            {order.specialInstructions && (
              <div className="note-box">
                <strong>Order notes: </strong>
                {order.specialInstructions}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card__header">
            <span className="card__title">Payment</span>
            <StatusBadge status={payment?.status || order.paymentStatus} />
          </div>
          <div className="card__body stack stack--sm">
            <div className="summary-row">
              <span>Method</span>
              <strong>{titleCase(order.paymentMethod)}</strong>
            </div>
            <div className="summary-row">
              <span>Order total</span>
              <strong>{money(order.total)}</strong>
            </div>
            <div className="summary-row">
              <span>Submitted amount</span>
              <span>{payment?.submittedAmount ? money(payment.submittedAmount) : "—"}</span>
            </div>
            <div className="summary-row">
              <span>GCash reference</span>
              <span>{payment?.gcashReference || "—"}</span>
            </div>
            {payment?.verifiedBy && (
              <div className="summary-row">
                <span>Verified by</span>
                <span>{payment.verifiedBy}</span>
              </div>
            )}
            {payment?.rejectionReason && (
              <div className="alert-strip alert-strip--danger">
                <ReceiptText size={15} />
                <span>Rejected: {payment.rejectionReason}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card__header">
          <span className="card__title">Items</span>
          <span className="card__subtitle">{order.items?.length || 0} line(s)</span>
        </div>
        <div className="card__body">
          {order.items?.map((item) => (
            <div key={item.id || `${item.productId}-${item.productName}`} className="order-line">
              <div>
                <strong>
                  {item.quantity} × {item.productName}
                </strong>
                <div className="help">
                  {money(item.unitPrice)} each
                  {item.sizeName ? ` · ${item.sizeName}` : ""}
                  {item.sugarLevel ? ` · Sugar ${item.sugarLevel}` : ""}
                  {item.addOnNames ? ` · ${item.addOnNames}` : ""}
                  {item.specialInstructions ? ` · ${item.specialInstructions}` : ""}
                </div>
              </div>
              <strong>{money(item.subtotal)}</strong>
            </div>
          ))}
          <div className="summary-row">
            <span>Subtotal</span>
            <span>{money(order.subtotal)}</span>
          </div>
          {Number(order.discountAmount) > 0 && (
            <div className="summary-row">
              <span>Promo {order.promoCode ? `(${order.promoCode})` : ""}</span>
              <span>−{money(order.discountAmount)}</span>
            </div>
          )}
          <div className="summary-row summary-row--total">
            <span>Total</span>
            <strong>{money(order.total)}</strong>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card__header">
          <span className="card__title">Order progress</span>
        </div>
        <div className="card__body">
          <OrderTimeline order={order} />
        </div>
      </div>
    </div>
  );
}
