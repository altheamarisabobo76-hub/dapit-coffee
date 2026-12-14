import { Link } from "react-router-dom";
import { Coffee, Home } from "lucide-react";
import Brand from "../components/Brand.jsx";

export default function NotFound() {
  return (
    <div className="page container" style={{ minHeight: "70vh", display: "grid", placeItems: "center" }}>
      <div style={{ textAlign: "center", maxWidth: 460 }}>
        <Brand to="/" compact />
        <h1 style={{ fontSize: 84, margin: "22px 0 6px", color: "var(--caramel)" }}>404</h1>
        <h2 style={{ fontSize: 28 }}>This cup is not on the menu.</h2>
        <p className="muted" style={{ margin: "10px 0 26px" }}>
          The page you are looking for may have moved, or the link is a little under-extracted.
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          <Link to="/" className="btn btn--primary">
            <Home size={16} /> Back home
          </Link>
          <Link to="/menu" className="btn btn--outline">
            <Coffee size={16} /> Browse the menu
          </Link>
        </div>
      </div>
    </div>
  );
}
