import { AdminMessages } from "@/components/admin/admin-messages";

export const metadata = {
  title: "Support inbox",
  description: "Read and resolve messages submitted through the contact form.",
};

export default function AdminMessagesPage() {
  return <AdminMessages />;
}
