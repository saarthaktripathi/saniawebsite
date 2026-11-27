import Image from "next/image";
import Link from "next/link";
import { logos } from "@/config/brand";

/**
 * Official horizontal lockup (brand book p.13). Rendered from the extracted vector artwork at its
 * native aspect ratio — never recreated as text, stretched or given effects.
 */
export function Logo({ variant = "color", height = 36, link = true }: { variant?: "color" | "white"; height?: number; link?: boolean }) {
  const asset = variant === "white" ? logos.horizontalWhite : logos.horizontal;
  const width = Math.round((asset.width / asset.height) * height);
  const img = <Image src={asset.src} alt="Sania Job Bowl" width={width} height={height} priority unoptimized style={{ height, width: "auto" }} />;
  if (!link) return img;
  return (
    // Clear space around the mark is preserved by the padding (p.13).
    <Link href="/" className="inline-flex shrink-0 items-center py-1" aria-label="Sania Job Bowl — home">
      {img}
    </Link>
  );
}
