import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Bell, CheckCheck, CreditCard, ShoppingBag } from "lucide-react";
import { useNotifications } from "../context/NotificationContext.jsx";
import { dateTime } from "../utils/format.js";

const ICONS = {
  ORDER: ShoppingBag,
  PAYMENT: CreditCard,
  INVENTORY: AlertTriangle,
};

export default function NotificationBell() {
  const { items, unread, refresh, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onClick = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const handleOpen = () => {
    setOpen((current) => !current);
    if (!open) refresh();
  };

  const handleItem = async (item) => {
    try {
      if (!item.read) await markRead(item.id);
    } catch {
      /* non-blocking */
    }
    setOpen(false);
    if (item.link) navigate(item.link);
  };

  return (
    <div className="notif-wrap" ref={wrapRef}>
      <button
        type="button"
        className="btn btn--outline btn--icon notif-button"
        onClick={handleOpen}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
      >
        <Bell size={18} />
        {unread > 0 && <span className="notif-dot">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <div className="notif-menu">
          <div className="notif-menu__head">
            <strong>Notifications {unread > 0 ? `(${unread})` : ""}</strong>
            <button type="button" onClick={markAllRead} disabled={!unread}>
              <CheckCheck size={13} style={{ verticalAlign: "-2px" }} /> Mark all read
            </button>
          </div>
          <div className="notif-list">
            {items.length === 0 && <div className="notif-empty">You are all caught up. No notifications yet.</div>}
            {items.slice(0, 30).map((item) => {
              const Icon = ICONS[item.type] || Bell;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`notif-item${item.read ? "" : " is-unread"}`}
                  onClick={() => handleItem(item)}
                >
                  <span className="notif-item__icon">
                    <Icon size={16} />
                  </span>
                  <span className="notif-item__body">
                    <strong>{item.title}</strong>
                    <p>{item.message}</p>
                    <time>{dateTime(item.createdAt)}</time>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
