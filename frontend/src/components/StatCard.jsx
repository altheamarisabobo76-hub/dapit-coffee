import { money } from "../utils/format.js";

export default function StatCard({ label, value, hint, icon: Icon, dark = false, tone }) {
  return (
    <article className={`stat-card${dark ? " stat-card--dark" : ""}`}>
      <div className="stat-card__top">
        <span className="stat-card__label">{label}</span>
        {Icon && (
          <span className="stat-card__icon" style={tone ? { color: tone } : undefined}>
            <Icon size={18} />
          </span>
        )}
      </div>
      <span className="stat-card__value">{value}</span>
      {hint && <span className="stat-card__hint">{typeof hint === "number" ? money(hint) : hint}</span>}
    </article>
  );
}
