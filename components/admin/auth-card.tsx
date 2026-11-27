import Image from "next/image";
import type { ReactNode } from "react";
import { logos } from "@/config/brand";

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main id="main" className="grid min-h-dvh place-items-center px-4 py-12">
      <div className="w-full max-w-md rounded-card bg-white p-8 shadow-card">
        <Image src={logos.horizontal.src} alt="Sania Job Bowl" width={160} height={37} unoptimized className="h-9 w-auto" />
        <h1 className="mt-8 text-h3 font-extrabold">{title}</h1>
        {children}
      </div>
    </main>
  );
}
