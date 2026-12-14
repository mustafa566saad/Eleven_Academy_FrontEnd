"use client";

import { RemoteImage } from "@/components/shared/remote-image";
import { buildFileUrl } from "@/lib/api/client";
import { StaggerGrid, StaggerItem } from "@/components/motion/reveal";
import { SpotlightCard } from "@/components/motion/spotlight-card";
import type { GalleryDto } from "@/types/public";

interface CampusGalleryProps {
  items: GalleryDto[];
}

export function CampusGallery({ items }: CampusGalleryProps) {
  const validItems = items
    .map((item) => ({
      id: item.id,
      src: buildFileUrl(item.url ?? item.fileKey),
    }))
    .filter((x): x is { id: string; src: string } => Boolean(x.src));

  if (validItems.length === 0) return null;

  return (
    <StaggerGrid className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {validItems.slice(0, 6).map((item, idx) => (
        <StaggerItem key={item.id}>
          <SpotlightCard className="group rounded-xl border border-eleven-teal/60 bg-eleven-obsidian hover:border-eleven-mint/60">
            <div className="relative aspect-[4/3] overflow-hidden">
              <RemoteImage
                src={item.src}
                alt={`Eleven Academy Gleem Campus studio ${idx + 1}`}
                fill
                loading="lazy"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              />
            </div>
          </SpotlightCard>
        </StaggerItem>
      ))}
    </StaggerGrid>
  );
}
