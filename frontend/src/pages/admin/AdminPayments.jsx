import { adminApi } from "../../api/endpoints.js";
import PaymentsWorkspace from "../../components/PaymentsWorkspace.jsx";

export default function AdminPayments() {
  return (
    <PaymentsWorkspace
      api={adminApi}
      title="Payments & verification"
      subtitle="Review GCash submissions, verify references, refund payments, and inspect the complete audit trail."
    />
  );
}
