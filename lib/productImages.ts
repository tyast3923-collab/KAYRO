import type { ImageDTO } from "./types";

export function storefrontImages(images: unknown): ImageDTO[] {
  if (!Array.isArray(images)) return [];
  return images
    .filter((image): image is { url: string; alt?: string; type?: "image" | "video" } =>
      typeof image === "object" &&
      image !== null &&
      typeof (image as { url?: unknown }).url === "string" &&
      (image as { url: string }).url.length > 0
    )
    .map((image) => ({
      url: image.url,
      alt: image.alt,
      type: image.type === "video" ? "video" : "image",
    }));
}
