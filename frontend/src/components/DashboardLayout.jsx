import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  BadgePercent,
  BarChart3,
  Boxes,
  Building2,
  ClipboardList,
  CreditCard,
  DatabaseBackup,
  LayoutDashboard,
  ListPlus,
  LogOut,
  Menu,
  Package,
  ScrollText,
  Server,
  Settings,
  ShoppingBag,
  Store,
  Tags,
  UserCog,
  Users,
  X,
} from "lucide-react";
import Brand from "./Brand.jsx";
import NotificationBell from "./NotificationBell.jsx";
import { roleHome, useAuth } from "../context/AuthContext.jsx";
import { initials, roleLabel } from "../utils/format.js";

const NAVIGATION = {
  STAFF: {
    label: "Staff workspace",
    items: [
      { to: "/staff", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/staff/orders", label: "Orders", icon: ShoppingBag },
      { to: "/staff/payments", label: "Payments", icon: CreditCard },
      { to: "/staff/alerts", label: "Stock & movements", icon: AlertTriangle },
    ],
  },
  CASHIER: {
    label: "Cashier station",
    items: [
      { to: "/staff", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/staff/orders", label: "Orders", icon: ShoppingBag },
      { to: "/staff/payments", label: "Payments & GCash", icon: CreditCard },
    ],
  },
  BARISTA: {
    label: "Barista bar",
    items: [
      { to: "/staff", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/staff/orders", label: "Preparation queue", icon: ShoppingBag },
    ],
  },
  INVENTORY_STAFF: {
    label: "Inventory desk",
    items: [
      { to: "/staff", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/staff/alerts", label: "Stock & movements", icon: AlertTriangle },
    ],
  },
  ADMIN: {
    label: "Administrator",
    items: [
      { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/admin/orders", label: "Orders", icon: ShoppingBag },
      { to: "/admin/payments", label: "Payments", icon: CreditCard },
      { section: "Catalog" },
      { to: "/admin/products", label: "Products", icon: Package },
      { to: "/admin/categories", label: "Categories", icon: Tags },
      { to: "/admin/options", label: "Sizes & add-ons", icon: ListPlus },
      { to: "/admin/promotions", label: "Promotions", icon: BadgePercent },
      { to: "/admin/recipes", label: "Recipes", icon: ClipboardList },
      { section: "Stock" },
      { to: "/admin/inventory", label: "Inventory", icon: Boxes },
      { to: "/admin/suppliers", label: "Suppliers", icon: Building2 },
      { section: "People" },
      { to: "/admin/customers", label: "Customers", icon: Users },
      { to: "/admin/staff", label: "Staff accounts", icon: UserCog },
      { section: "Insights" },
      { to: "/admin/reports", label: "Reports", icon: BarChart3 },
      { to: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
  SYSTEM_ADMIN: {
    label: "System administration",
    items: [
      { to: "/sysadmin", label: "System health", icon: Server, end: true },
      { to: "/sysadmin/users", label: "All users", icon: Users },
      { to: "/sysadmin/logs", label: "Activity logs", icon: ScrollText },
      { to: "/sysadmin/backup", label: "Backup & restore", icon: DatabaseBackup },
    ],
  },
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const config = NAVIGATION[user?.role] || NAVIGATION.STAFF;
  const current = config.items.find(
    (item) => item.to && (item.end ? location.pathname === item.to : location.pathname.startsWith(item.to))
  );

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className={`dash${open ? " is-open" : ""}`}>
      <aside className="dash-sidebar">
        <div className="dash-brand">
          <Brand to={roleHome(user?.role)} />
        </div>
        <span className="dash-role">{config.label}</span>
        <nav className="dash-nav" aria-label="Dashboard navigation">
          {config.items.map((item, index) =>
            item.section ? (
              <span key={`section-${index}`} className="dash-nav__label">
                {item.section}
              </span>
            ) : (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => (isActive ? "is-active" : "")}
              >
                <item.icon size={17} />
                {item.label}
              </NavLink>
            )
          )}
          <span className="dash-nav__label">Storefront</span>
          <Link to="/">
            <Store size={17} /> View store
          </Link>
        </nav>
        <div className="dash-sidebar__footer">
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <span className="avatar avatar--sm" style={{ background: "rgba(255,255,255,.1)" }}>
              {initials(user?.fullName)}
            </span>
            <div>
              <div style={{ color: "#e6d8cc", fontWeight: 600 }}>{user?.fullName}</div>
              <div style={{ fontSize: 10 }}>{roleLabel(user?.role)}</div>
            </div>
          </div>
          <span>Dapit Coffee · v1.0.0</span>
        </div>
      </aside>

      <div className="sidebar-backdrop" onClick={() => setOpen(false)} />

      <div className="dash-main">
        <header className="dash-topbar">
          <div className="dash-topbar__left">
            <button
              type="button"
              className="btn btn--outline btn--icon sidebar-toggle"
              onClick={() => setOpen((value) => !value)}
              aria-label="Toggle sidebar"
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div>
              <span className="dash-topbar__title">Dapit Coffee / {roleLabel(user?.role)}</span>
              <div>
                <strong>{current?.label || "Dashboard"}</strong>
              </div>
            </div>
          </div>
          <div className="dash-topbar__actions">
            <Link to="/menu" className="btn btn--outline btn--sm desktop-only">
              <ShoppingBag size={15} /> Storefront
            </Link>
            <NotificationBell />
            <div className="dash-user">
              <span className="avatar">{initials(user?.fullName)}</span>
              <span className="dash-user__text">
                <strong>{user?.fullName}</strong>
                <span>{roleLabel(user?.role)}</span>
              </span>
            </div>
            <button
              type="button"
              className="btn btn--ghost btn--icon"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={17} />
            </button>
          </div>
        </header>
        <div className="dash-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
