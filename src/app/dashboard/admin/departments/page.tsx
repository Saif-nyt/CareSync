import { AdminDepartments } from "@/components/admin/admin-departments";

export const metadata = {
  title: "Departments",
  description: "Create and edit clinical departments and their conditions.",
};

export default function AdminDepartmentsPage() {
  return <AdminDepartments />;
}
