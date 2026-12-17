import { ProfileSettings } from "@/components/profile/profile-settings";

export const metadata = {
  title: "Profile settings",
  description: "Manage your CareSync name, contact number, bio and profile photo.",
};

export default function SettingsPage() {
  return <ProfileSettings />;
}
