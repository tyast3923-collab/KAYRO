import type { Metadata } from "next";
import SettingsForm from "@/components/admin/SettingsForm";

export const metadata: Metadata = {
  title: "Paramètres",
  robots: { index: false, follow: false },
};

export default function AdminSettingsPage() {
  return <SettingsForm />;
}
