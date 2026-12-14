import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import PublicLayout from "./components/PublicLayout.jsx";
import DashboardLayout from "./components/DashboardLayout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";

import Home from "./pages/Home.jsx";
import Menu from "./pages/Menu.jsx";
import ProductDetail from "./pages/ProductDetail.jsx";
import Cart from "./pages/Cart.jsx";
import Checkout from "./pages/Checkout.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import MyOrders from "./pages/MyOrders.jsx";
import OrderDetail from "./pages/OrderDetail.jsx";
import Profile from "./pages/Profile.jsx";
import NotFound from "./pages/NotFound.jsx";

import StaffDashboard from "./pages/staff/StaffDashboard.jsx";
import StaffOrders from "./pages/staff/StaffOrders.jsx";
import StaffPayments from "./pages/staff/StaffPayments.jsx";
import StaffAlerts from "./pages/staff/StaffAlerts.jsx";

import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import AdminOrders from "./pages/admin/AdminOrders.jsx";
import AdminPayments from "./pages/admin/AdminPayments.jsx";
import AdminProducts from "./pages/admin/AdminProducts.jsx";
import AdminCategories from "./pages/admin/AdminCategories.jsx";
import AdminOptions from "./pages/admin/AdminOptions.jsx";
import AdminPromotions from "./pages/admin/AdminPromotions.jsx";
import AdminSuppliers from "./pages/admin/AdminSuppliers.jsx";
import AdminRecipes from "./pages/admin/AdminRecipes.jsx";
import AdminInventory from "./pages/admin/AdminInventory.jsx";
import AdminCustomers from "./pages/admin/AdminCustomers.jsx";
import AdminStaff from "./pages/admin/AdminStaff.jsx";
import AdminReports from "./pages/admin/AdminReports.jsx";
import AdminSettings from "./pages/admin/AdminSettings.jsx";

import SystemHealth from "./pages/sysadmin/SystemHealth.jsx";
import SystemUsers from "./pages/sysadmin/SystemUsers.jsx";
import SystemLogs from "./pages/sysadmin/SystemLogs.jsx";
import SystemBackup from "./pages/sysadmin/SystemBackup.jsx";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  }, [pathname]);
  return null;
}

const STAFF_ROLES = ["STAFF", "CASHIER", "BARISTA", "INVENTORY_STAFF", "ADMIN", "SYSTEM_ADMIN"];
const ADMIN_ROLES = ["ADMIN", "SYSTEM_ADMIN"];
const SYSADMIN_ROLES = ["SYSTEM_ADMIN"];

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="menu" element={<Menu />} />
          <Route path="menu/:id" element={<ProductDetail />} />
          <Route path="cart" element={<Cart />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route
            path="checkout"
            element={
              <ProtectedRoute>
                <Checkout />
              </ProtectedRoute>
            }
          />
          <Route
            path="my-orders"
            element={
              <ProtectedRoute>
                <MyOrders />
              </ProtectedRoute>
            }
          />
          <Route
            path="my-orders/:id"
            element={
              <ProtectedRoute>
                <OrderDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route
          path="staff"
          element={
            <ProtectedRoute roles={STAFF_ROLES}>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<StaffDashboard />} />
          <Route path="orders" element={<StaffOrders />} />
          <Route path="payments" element={<StaffPayments />} />
          <Route path="alerts" element={<StaffAlerts />} />
        </Route>

        <Route
          path="admin"
          element={
            <ProtectedRoute roles={ADMIN_ROLES}>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="options" element={<AdminOptions />} />
          <Route path="promotions" element={<AdminPromotions />} />
          <Route path="suppliers" element={<AdminSuppliers />} />
          <Route path="recipes" element={<AdminRecipes />} />
          <Route path="inventory" element={<AdminInventory />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="staff" element={<AdminStaff />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>

        <Route
          path="sysadmin"
          element={
            <ProtectedRoute roles={SYSADMIN_ROLES}>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<SystemHealth />} />
          <Route path="users" element={<SystemUsers />} />
          <Route path="logs" element={<SystemLogs />} />
          <Route path="backup" element={<SystemBackup />} />
          <Route path="*" element={<Navigate to="/sysadmin" replace />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
