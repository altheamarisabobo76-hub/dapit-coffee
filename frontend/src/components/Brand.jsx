import { Link } from "react-router-dom";

export default function Brand({ to = "/", compact = false }) {
  return (
    <Link to={to} className="brand" aria-label="Dapit Coffee home">
      <span className={`brand__mark${compact ? " brand__mark--sm" : ""}`}>
        <img src="/logo.jpg" alt="Dapit Coffee logo" className="brand__logo" />
      </span>
      <span className="brand__text">
        <span className="brand__name">Dapit Coffee</span>
        {!compact && <span className="brand__tag">Brewed with care</span>}
      </span>
    </Link>
  );
}
