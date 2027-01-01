import Header from "@/components/storefront/Header";
import CartClient from "@/components/storefront/CartClient";
import Footer from "@/components/storefront/Footer";
import { getSettings } from "@/lib/settings";

export default async function CartPage() {
  const settings = await getSettings();
  return (
    <>
      <Header shopName={settings.shopName} logoUrl={settings.logoUrl} />
      <CartClient />
      <Footer shopName={settings.shopName} tagline={settings.tagline} whatsapp={settings.whatsapp} contactPhone={settings.contactPhone} />
    </>
  );
}
