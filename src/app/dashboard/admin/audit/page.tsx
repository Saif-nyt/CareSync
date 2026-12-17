import { AdminAudit } from "@/components/admin/admin-audit";

export const metadata = {
  title: "Audit log",
  description: "Append-only log of administrative actions across CareSync.",
};

export default function AdminAuditPage() {
  return <AdminAudit />;
}
