import type { Metadata } from "next";
import ProductForm from "@/components/admin/ProductForm";

export const metadata: Metadata = {
  title: "Produit",
  robots: { index: false, follow: false },
};

export default function AdminProductPage() {
  return <ProductForm />;
}
