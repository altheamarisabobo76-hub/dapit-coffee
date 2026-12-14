import { adminApi } from "../../api/endpoints.js";
import OrdersWorkspace from "../../components/OrdersWorkspace.jsx";

export default function AdminOrders() {
  return (
    <OrdersWorkspace
      api={adminApi}
      title="All orders"
      subtitle="Monitor every order across the shop, update preparation status, and record cash payments."
    />
  );
}
