import { Check, X } from "lucide-react";
import { dateTime } from "../utils/format.js";

const STEPS = [
  { key: "PENDING", label: "Order received", hint: "Waiting for staff to accept your order." },
  { key: "ACCEPTED", label: "Accepted", hint: "The shop has confirmed your order." },
  { key: "PREPARING", label: "Preparing", hint: "Your drinks and food are being prepared." },
  { key: "READY_FOR_PICKUP", label: "Ready for pickup", hint: "Please head to the counter." },
  { key: "COMPLETED", label: "Completed", hint: "Enjoy your coffee!" },
];

export default function OrderTimeline({ order }) {
  const cancelled = order.status === "CANCELLED";
  const currentIndex = STEPS.findIndex((step) => step.key === order.status);

  if (cancelled) {
    return (
      <div className="timeline">
        <div className="timeline__item is-done">
          <span className="timeline__dot" style={{ background: "var(--danger-bg)", color: "var(--danger)" }}>
            <X size={14} />
          </span>
          <div>
            <strong>Order cancelled</strong>
            <span>{order.cancellationReason || "This order was cancelled."}</span>
            <span style={{ display: "block", marginTop: 4 }}>Updated {dateTime(order.updatedAt)}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="timeline">
      {STEPS.map((step, index) => {
        const done = index < currentIndex;
        const current = index === currentIndex;
        return (
          <div
            key={step.key}
            className={`timeline__item${done ? " is-done" : ""}${current ? " is-current" : ""}`}
          >
            <span className="timeline__dot">{done ? <Check size={13} /> : index + 1}</span>
            <div>
              <strong>{step.label}</strong>
              <span>{step.hint}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
