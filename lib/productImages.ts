import type { ImageDTO } from "./types";

export const PRODUCT_IMAGE_URLS = [
  "/img/gourde-1.webp",
  "/img/gourde-2.jpg",
  "/img/gourde-3.webp",
] as const;

export function storefrontImages(images: unknown): ImageDTO[] {
  if (!Array.isArray(images)) return [];
  const stored = new Map(
    images
      .filter((image): image is { url: string; alt?: string } =>
        typeof image === "object" && image !== null && typeof (image as { url?: unknown }).url === "string"
      )
      .map((image) => [image.url, image])
  );

  return PRODUCT_IMAGE_URLS.map((url) => stored.get(url) ?? { url, alt: "Gourde isotherme" });
}
