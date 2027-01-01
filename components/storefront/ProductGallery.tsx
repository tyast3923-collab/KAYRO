"use client";

import { useState } from "react";
import type { ImageDTO } from "@/lib/types";

export default function ProductGallery({
  media,
  name,
}: {
  media: ImageDTO[];
  name: string;
}) {
  const [selected, setSelected] = useState(0);
  const current = media[selected] ?? media[0];
  const thumbnails = media.filter((_, index) => index !== selected);

  if (!current) {
    return (
      <div className="flex aspect-[4/5] items-center justify-center rounded-3xl border border-dashed border-ink/15 bg-cream text-muted">
        Médias à venir
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[31rem] lg:sticky lg:top-24 lg:self-start">
      <div className="overflow-hidden rounded-2xl border border-ink/10 bg-cream">
        {current.type === "video" ? (
          <video
            key={current.url}
            src={current.url}
            controls
            playsInline
            preload="metadata"
            className="aspect-square w-full bg-ink object-contain"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={current.url}
            src={current.url}
            alt={current.alt ?? name}
            className="aspect-square w-full object-contain"
          />
        )}
      </div>

      {thumbnails.length > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:gap-3">
          {thumbnails.map((item) => {
            const index = media.indexOf(item);
            return (
            <button
              key={`${item.url}-${index}`}
              type="button"
              onClick={() => setSelected(index)}
              className={`relative overflow-hidden rounded-xl border-2 bg-cream transition ${
                selected === index ? "border-gold shadow-md" : "border-transparent opacity-70 hover:opacity-100"
              }`}
              aria-label={`Afficher le média ${index + 1}`}
              aria-pressed={false}
            >
              {item.type === "video" ? (
                <>
                  <video src={item.url} muted playsInline preload="metadata" className="aspect-square w-full object-cover" />
                  <span className="absolute inset-0 grid place-items-center bg-ink/25 text-white">▶</span>
                </>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.url} alt="" className="aspect-square w-full object-cover" />
              )}
            </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
