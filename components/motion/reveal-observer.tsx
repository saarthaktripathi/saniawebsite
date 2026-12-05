"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Drives `[data-reveal]` blocks (globals.css): each rises, sharpens and settles once as it first
 * enters the viewport; `data-reveal="stagger"` staggers its children. Content is visible by
 * default — the hidden state only applies once `html.reveal-on` is set, which never happens under
 * reduced motion, and blocks already on screen are marked shown before the class lands, so
 * nothing flashes.
 */
export function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const html = document.documentElement;
    const blocks = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)"));
    const vh = window.innerHeight;
    for (const el of blocks) {
      if (el.getBoundingClientRect().top < vh * 0.95) el.classList.add("is-in");
    }
    html.classList.add("reveal-on");

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    blocks.filter((el) => !el.classList.contains("is-in")).forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  return null;
}
