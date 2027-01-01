// Types partagés entre composants serveur et client (DTO sérialisables).

export type ImageDTO = { url: string; alt?: string; type?: "image" | "video" };

export type VariantDTO = {
  id: string;
  name: string;
  stock: number;
  isActive: boolean;
};

export type ProductDTO = {
  id?: string;
  name: string;
  description: string;
  shortDescription?: string;
  priceFcfa: number;
  oldPriceFcfa?: number;
  isNew?: boolean;
  isPopular?: boolean;
  isFeatured?: boolean;
  category?: { id: string; name: string; slug: string } | null;
  images: ImageDTO[];
  features: string[];
  isActive: boolean;
  variants: VariantDTO[];
};

export type PublicConfigDTO = {
  product: ProductDTO | null;
  settings: {
    shopName: string;
    tagline: string;
    whatsapp: string;
    contactPhone: string;
    defaultDeliveryFee: number;
    cityFees: Record<string, number>;
    maxQuantity: number;
    testimonials: { name: string; city: string; text: string }[];
  };
};
