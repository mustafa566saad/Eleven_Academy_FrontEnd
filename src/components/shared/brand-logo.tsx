import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Official Eleven Academy Logo Variants (Brand Blueprint §5.1 & §12):
 * - "lockup-dark": Full Cyber-Quills + ELEVEN wordmark for dark obsidian surfaces
 * - "wordmark-dark": Standalone wordmark for dark navbars / headers
 * - "mark-color": 3D metallic Cyber-Quill transparent mark for light or dark surfaces
 * - "mark-vector": Flat vector mark for compact badges & favicons (<32px)
 * - "banner": Hero / open-house key visual
 */
export type BrandLogoVariant =
  | "lockup-dark"
  | "wordmark-dark"
  | "mark-color"
  | "mark-vector"
  | "hero-mark"
  | "hero-lockup"
  | "banner";

const LOGO_ASSETS: Record<
  BrandLogoVariant,
  { src: string; width: number; height: number; alt: string }
> = {
  "lockup-dark": {
    src: "/logos/Logo with Name version.png",
    width: 180,
    height: 54,
    alt: "Eleven Academy — أكاديمية إليفن",
  },
  "wordmark-dark": {
    src: "/logos/Name version.png",
    width: 150,
    height: 36,
    alt: "Eleven Academy",
  },
  "mark-color": {
    src: "/logos/Logo vl4 transperant.png",
    width: 80,
    height: 80,
    alt: "Eleven Academy Cyber-Quills Emblem",
  },
  "hero-mark": {
    src: "/logos/Logo vl4 transperant.png",
    width: 300,
    height: 304,
    alt: "Eleven Academy Cyber-Quills Emblem",
  },
  "hero-lockup": {
    src: "/logos/Logo with Name version.png",
    width: 320,
    height: 360,
    alt: "Eleven Academy — أكاديمية إليفن",
  },
  "mark-vector": {
    src: "/logos/Vector logo version transparent.png",
    width: 36,
    height: 36,
    alt: "Eleven Academy Emblem",
  },
  banner: {
    src: "/logos/Banner slogan transparent.png",
    width: 640,
    height: 220,
    alt: "Eleven Academy — Level Up to Eleven",
  },
};

interface BrandLogoProps {
  variant?: BrandLogoVariant;
  className?: string;
  priority?: boolean;
}

export function BrandLogo({
  variant = "wordmark-dark",
  className,
  priority = false,
}: BrandLogoProps) {
  const asset = LOGO_ASSETS[variant];
  return (
    <Image
      src={asset.src}
      alt={asset.alt}
      width={asset.width}
      height={asset.height}
      priority={priority}
      className={cn("object-contain select-none", className)}
    />
  );
}
