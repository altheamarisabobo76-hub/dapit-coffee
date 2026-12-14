import { api } from "./client.js";

const unwrap = (promise) => promise.then((response) => response.data);

export const authApi = {
  login: (payload) => unwrap(api.post("/auth/login", payload)),
  register: (payload) => unwrap(api.post("/auth/register", payload)),
  me: () => unwrap(api.get("/auth/me")),
  updateProfile: (payload) => unwrap(api.put("/auth/profile", payload)),
  changePassword: (payload) => unwrap(api.put("/auth/change-password", payload)),
};

export const menuApi = {
  menu: (params) => unwrap(api.get("/menu", { params })),
  product: (id) => unwrap(api.get(`/menu/${id}`)),
  categories: () => unwrap(api.get("/categories")),
  publicSettings: () => unwrap(api.get("/public/settings")),
  promotions: () => unwrap(api.get("/public/promotions")),
  addOns: () => unwrap(api.get("/public/add-ons")),
  validatePromo: (code, subtotal) =>
    unwrap(api.get("/public/promotions/validate", { params: { code, subtotal } })),
};

export const orderApi = {
  create: (payload) => unwrap(api.post("/orders", payload)),
  myOrders: () => unwrap(api.get("/orders/my-orders")),
  get: (id) => unwrap(api.get(`/orders/${id}`)),
  cancel: (id, payload) => unwrap(api.put(`/orders/${id}/cancel`, payload || {})),
};

export const paymentApi = {
  submitGcash: (payload) => unwrap(api.post("/payments/gcash/submit", payload)),
  recordCash: (payload) => unwrap(api.post("/payments/cash", payload)),
  myPayments: () => unwrap(api.get("/payments/my-payments")),
  uploadProof: (id, file) => {
    const data = new FormData();
    data.append("file", file);
    return unwrap(
      api.post(`/payments/${id}/proof`, data, { headers: { "Content-Type": "multipart/form-data" } })
    );
  },
  proofBlob: (id) => api.get(`/payments/${id}/proof`, { responseType: "blob" }),
};

export const notificationApi = {
  list: () => unwrap(api.get("/notifications")),
  unreadCount: () => unwrap(api.get("/notifications/unread-count")),
  markRead: (id) => unwrap(api.put(`/notifications/${id}/read`)),
  markAllRead: () => unwrap(api.put("/notifications/read-all")),
};

export const staffApi = {
  dashboard: () => unwrap(api.get("/staff/dashboard")),
  orders: (status) => unwrap(api.get("/staff/orders", { params: status ? { status } : {} })),
  order: (id) => unwrap(api.get(`/staff/orders/${id}`)),
  updateStatus: (id, payload) => unwrap(api.put(`/staff/orders/${id}/status`, payload)),
  pendingPayments: () => unwrap(api.get("/staff/payments/pending")),
  cashPayments: () => unwrap(api.get("/staff/payments/cash")),
  gcashPayments: () => unwrap(api.get("/staff/payments/gcash")),
  verifyPayment: (id, payload) => unwrap(api.put(`/staff/payments/${id}/verify`, payload || {})),
  rejectPayment: (id, payload) => unwrap(api.put(`/staff/payments/${id}/reject`, payload)),
  refundPayment: (id, payload) => unwrap(api.put(`/staff/payments/${id}/refund`, payload || {})),
  verifications: () => unwrap(api.get("/staff/payments/verifications")),
  alerts: (onlyOpen = false) => unwrap(api.get("/staff/inventory/alerts", { params: { onlyOpen } })),
  transactions: () => unwrap(api.get("/staff/inventory/transactions")),
};

export const adminApi = {
  dashboard: () => unwrap(api.get("/admin/dashboard")),

  products: () => unwrap(api.get("/admin/products")),
  createProduct: (payload) => unwrap(api.post("/admin/products", payload)),
  updateProduct: (id, payload) => unwrap(api.put(`/admin/products/${id}`, payload)),
  deleteProduct: (id) => unwrap(api.delete(`/admin/products/${id}`)),

  categories: () => unwrap(api.get("/admin/categories")),
  createCategory: (payload) => unwrap(api.post("/admin/categories", payload)),
  updateCategory: (id, payload) => unwrap(api.put(`/admin/categories/${id}`, payload)),
  deleteCategory: (id) => unwrap(api.delete(`/admin/categories/${id}`)),

  createSize: (productId, payload) => unwrap(api.post(`/admin/products/${productId}/sizes`, payload)),
  updateSize: (sizeId, payload) => unwrap(api.put(`/admin/sizes/${sizeId}`, payload)),
  deleteSize: (sizeId) => unwrap(api.delete(`/admin/sizes/${sizeId}`)),

  addOns: (activeOnly = false) => unwrap(api.get("/admin/add-ons", { params: { activeOnly } })),
  createAddOn: (payload) => unwrap(api.post("/admin/add-ons", payload)),
  updateAddOn: (id, payload) => unwrap(api.put(`/admin/add-ons/${id}`, payload)),
  deleteAddOn: (id) => unwrap(api.delete(`/admin/add-ons/${id}`)),

  promotions: () => unwrap(api.get("/admin/promotions")),
  createPromotion: (payload) => unwrap(api.post("/admin/promotions", payload)),
  updatePromotion: (id, payload) => unwrap(api.put(`/admin/promotions/${id}`, payload)),
  deletePromotion: (id) => unwrap(api.delete(`/admin/promotions/${id}`)),

  suppliers: (activeOnly = false) => unwrap(api.get("/admin/suppliers", { params: { activeOnly } })),
  createSupplier: (payload) => unwrap(api.post("/admin/suppliers", payload)),
  updateSupplier: (id, payload) => unwrap(api.put(`/admin/suppliers/${id}`, payload)),
  deleteSupplier: (id) => unwrap(api.delete(`/admin/suppliers/${id}`)),

  orders: (status) => unwrap(api.get("/admin/orders", { params: status ? { status } : {} })),
  payments: () => unwrap(api.get("/admin/payments")),
  cashPayments: () => unwrap(api.get("/admin/payments/cash")),
  gcashPayments: () => unwrap(api.get("/admin/payments/gcash")),
  pendingPayments: () => unwrap(api.get("/admin/payments/pending")),
  verifications: () => unwrap(api.get("/admin/payments/verifications")),

  inventory: () => unwrap(api.get("/admin/inventory")),
  createInventory: (payload) => unwrap(api.post("/admin/inventory", payload)),
  updateInventory: (id, payload) => unwrap(api.put(`/admin/inventory/${id}`, payload)),
  deleteInventory: (id) => unwrap(api.delete(`/admin/inventory/${id}`)),
  restock: (id, payload) => unwrap(api.post(`/admin/inventory/${id}/restock`, payload)),
  adjust: (id, payload) => unwrap(api.post(`/admin/inventory/${id}/adjust`, payload)),
  alerts: (onlyOpen = false) => unwrap(api.get("/admin/inventory/alerts", { params: { onlyOpen } })),
  transactions: (itemId) =>
    unwrap(api.get("/admin/inventory/transactions", { params: itemId ? { itemId } : {} })),

  recipes: () => unwrap(api.get("/admin/recipes")),
  createRecipe: (payload) => unwrap(api.post("/admin/recipes", payload)),
  updateRecipe: (id, payload) => unwrap(api.put(`/admin/recipes/${id}`, payload)),
  deleteRecipe: (id) => unwrap(api.delete(`/admin/recipes/${id}`)),

  customers: () => unwrap(api.get("/admin/customers")),
  staff: () => unwrap(api.get("/admin/staff")),
  createStaff: (payload) => unwrap(api.post("/admin/staff", payload)),
  updateUserStatus: (id, payload) => unwrap(api.put(`/admin/users/${id}/status`, payload)),

  salesReport: (params) => unwrap(api.get("/admin/reports/sales", { params })),
  salesExport: (params) =>
    api.get("/admin/reports/sales/export", { params, responseType: "blob" }),
  inventoryReport: () => unwrap(api.get("/admin/reports/inventory")),
  paymentsReport: () => unwrap(api.get("/admin/reports/payments")),
  ordersReport: () => unwrap(api.get("/admin/reports/orders")),

  settings: () => unwrap(api.get("/admin/settings")),
  updateSettings: (payload) => unwrap(api.put("/admin/settings", payload)),
};

export const sysadminApi = {
  health: () => unwrap(api.get("/sysadmin/health")),
  activityLogs: () => unwrap(api.get("/sysadmin/activity-logs")),
  systemLogs: () => unwrap(api.get("/sysadmin/system-logs")),
  users: () => unwrap(api.get("/sysadmin/users")),
  updateRole: (id, payload) => unwrap(api.put(`/sysadmin/users/${id}/role`, payload)),
  updateStatus: (id, payload) => unwrap(api.put(`/sysadmin/users/${id}/status`, payload)),
  backup: () => unwrap(api.get("/sysadmin/backup")),
  recordBackup: (note) => unwrap(api.post("/sysadmin/backup", null, { params: { note } })),
};
