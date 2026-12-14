import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Clock,
  Coffee,
  Facebook,
  Instagram,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Phone,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import Brand from "./Brand.jsx";
import { useAuth, roleHome } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { initials, roleLabel } from "../utils/format.js";

const NAV = [
  { to: "/", label: "Home", end: true },
  { to: "/menu", label: "Menu" },
  { to: "/#story", label: "Our Story" },
  { to: "/#visit", label: "Visit" },
];

export default function PublicLayout() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const userRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    setUserOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (event) => {
      if (userRef.current && !userRef.current.contains(event.target)) setUserOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const handleLogout = () => {
    logout();
    setUserOpen(false);
    navigate("/");
  };

  return (
    <>
      <header className="site-header">
        <div className="container site-header__inner">
          <Brand />
          <nav className="nav-links" aria-label="Main navigation">
            {NAV.map((item) =>
              item.to.startsWith("/#") ? (
                <a key={item.to} href={item.to}>
                  {item.label}
                </a>
              ) : (
                <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => (isActive ? "is-active" : "")}>
                  {item.label}
                </NavLink>
              )
            )}
            {user?.role === "CUSTOMER" && (
              <NavLink to="/my-orders" className={({ isActive }) => (isActive ? "is-active" : "")}>
                My Orders
              </NavLink>
            )}
            {user && user.role !== "CUSTOMER" && (
              <NavLink to={roleHome(user.role)} className={({ isActive }) => (isActive ? "is-active" : "")}>
                Dashboard
              </NavLink>
            )}
          </nav>
          <div className="nav-actions">
            <Link to="/cart" className="btn btn--outline btn--icon cart-button" aria-label={`Cart with ${count} items`}>
              <ShoppingBag size={18} />
              {count > 0 && <span className="cart-count">{count > 99 ? "99+" : count}</span>}
            </Link>
            {user ? (
              <div className="user-menu" ref={userRef}>
                <button
                  type="button"
                  className="user-chip"
                  onClick={() => setUserOpen((current) => !current)}
                >
                  <span className="avatar avatar--sm">{initials(user.fullName)}</span>
                  <span className="desktop-only">{user.fullName.split(" ")[0]}</span>
                </button>
                {userOpen && (
                  <div className="dropdown">
                    <div className="dropdown__head">
                      <strong>{user.fullName}</strong>
                      <span>{roleLabel(user.role)}</span>
                    </div>
                    <Link to={roleHome(user.role)}>
                      <ArrowUpRight size={15} /> Dashboard
                    </Link>
                    {user.role === "CUSTOMER" && (
                      <Link to="/my-orders">
                        <ShoppingBag size={15} /> My orders
                      </Link>
                    )}
                    <Link to="/profile">
                      <User size={15} /> My profile
                    </Link>
                    <button type="button" className="is-danger" onClick={handleLogout}>
                      <LogOut size={15} /> Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link to="/login" className="btn btn--ghost btn--sm desktop-only">
                  Sign in
                </Link>
                <Link to="/register" className="btn btn--primary btn--sm">
                  Create account
                </Link>
              </>
            )}
            <button
              type="button"
              className="btn btn--outline btn--icon menu-toggle"
              onClick={() => setMobileOpen((current) => !current)}
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
        {mobileOpen && (
          <div className="container mobile-nav">
            {NAV.map((item) =>
              item.to.startsWith("/#") ? (
                <a key={item.to} href={item.to} onClick={() => setMobileOpen(false)}>
                  {item.label}
                </a>
              ) : (
                <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setMobileOpen(false)}>
                  {item.label}
                </NavLink>
              )
            )}
            {user?.role === "CUSTOMER" && <Link to="/my-orders">My Orders</Link>}
            {!user && <Link to="/login">Sign in</Link>}
            {user && <Link to={roleHome(user.role)}>Dashboard</Link>}
            {user && <Link to="/profile">My Profile</Link>}
          </div>
        )}
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="site-footer" id="visit">
        <div className="container">
          <div className="footer-grid">
            <div>
              <Brand />
              <p style={{ marginTop: 16, maxWidth: 330, fontSize: 13.5, color: "#bda99a" }}>
                Small-batch coffee, hearty rice meals, and a corner that feels like home. Order online, pay with
                GCash or cash, and pick up fresh from our counter.
              </p>
              <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
                <span className="btn btn--icon" style={{ background: "rgba(255,255,255,.08)" }}>
                  <Facebook size={16} />
                </span>
                <span className="btn btn--icon" style={{ background: "rgba(255,255,255,.08)" }}>
                  <Instagram size={16} />
                </span>
              </div>
            </div>
            <div>
              <h4>Explore</h4>
              <ul>
                <li><Link to="/">Home</Link></li>
                <li><Link to="/menu">Full menu</Link></li>
                <li><Link to="/cart">Your cart</Link></li>
                <li><Link to="/my-orders">Order history</Link></li>
                <li><Link to="/register">Create account</Link></li>
              </ul>
            </div>
            <div>
              <h4>Hours</h4>
              <ul>
                <li style={{ display: "flex", gap: 8 }}>
                  <Clock size={15} style={{ marginTop: 4, flex: "none" }} /> Monday – Sunday
                </li>
                <li style={{ paddingLeft: 23 }}>7:00 AM – 9:00 PM</li>
                <li style={{ display: "flex", gap: 8, marginTop: 12 }}>
                  <Coffee size={15} style={{ marginTop: 4, flex: "none" }} /> Pickup ready in 15–20 minutes
                </li>
              </ul>
            </div>
            <div>
              <h4>Visit us</h4>
              <ul>
                <li style={{ display: "flex", gap: 8 }}>
                  <MapPin size={15} style={{ marginTop: 4, flex: "none" }} /> 123 Coffee Lane, Poblacion, Dapit, Philippines
                </li>
                <li style={{ display: "flex", gap: 8 }}>
                  <Phone size={15} /> +63 917 123 4567
                </li>
                <li style={{ display: "flex", gap: 8 }}>
                  <Mail size={15} /> hello@dapitcoffee.com
                </li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} Dapit Coffee. All rights reserved.</span>
            <span>Brewed in the Philippines · React + Spring Boot + MySQL</span>
          </div>
        </div>
      </footer>
    </>
  );
}
