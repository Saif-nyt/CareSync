import { AdminUsers } from "@/components/admin/admin-users";

export const metadata = {
  title: "User management",
  description: "Search accounts, change roles, suspend and reactivate users.",
};

export default function AdminUsersPage() {
  return <AdminUsers />;
}
