import { Coffee } from "lucide-react";

export default function EmptyState({ icon: Icon = Coffee, title, message, action }) {
  return (
    <div className="empty-state">
      <span className="empty-state__icon">
        <Icon size={26} />
      </span>
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}
