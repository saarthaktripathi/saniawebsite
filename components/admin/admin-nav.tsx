"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { logos } from "@/config/brand";
import { ROLES, type RoleKey } from "@/config/permissions";
import { authClient } from "@/lib/auth/client";

export function AdminNav({ items, name, roles }: { items: { label: string; href: string }[]; name: string; roles: string[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const isCurrent = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`));

  async function signOut() {
    await authClient.signOut();
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <aside className="border-b border-ink-100 bg-white lg:sticky lg:top-0 lg:h-dvh lg:border-b-0 lg:border-r">
      <div className="flex h-16 items-center justify-between px-5">
        <Link href="/admin" className="flex items-center gap-2">
          <Image src={logos.horizontal.src} alt="Sania Job Bowl" width={120} height={28} unoptimized className="h-7 w-auto" />
          <span className="rounded bg-ink px-1.5 py-0.5 text-[11px] font-bold text-white">ADMIN</span>
        </Link>
        <button type="button" className="grid min-h-11 min-w-11 place-items-center lg:hidden" aria-expanded={open} aria-controls="admin-nav" onClick={() => setOpen(!open)}>
          {open ? <X aria-hidden className="size-6" /> : <Menu aria-hidden className="size-6" />}
          <span className="sr-only">{open ? "Close" : "Open"} admin menu</span>
        </button>
      </div>
      <nav id="admin-nav" aria-label="Admin" className={`${open ? "block" : "hidden"} px-3 pb-6 lg:block lg:h-[calc(100dvh-4rem)] lg:overflow-y-auto`}>
        <ul className="space-y-0.5">
          {items.map((i) => (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={isCurrent(i.href) ? "page" : undefined}
                onClick={() => setOpen(false)}
                className="block rounded-control px-3 py-2 text-small font-semibold text-ink-700 hover:bg-athens aria-[current=page]:bg-royal aria-[current=page]:text-white"
              >
                {i.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-6 border-t border-ink-100 px-3 pt-4 text-caption">
          <p className="font-bold">{name}</p>
          <p className="text-ink-600">{roles.map((r) => ROLES[r as RoleKey]?.name ?? r).join(", ")}</p>
          <button type="button" onClick={signOut} className="mt-3 font-bold text-royal underline">
            Sign out
          </button>
          <Link href="/" className="ml-4 font-bold text-ink-600 underline">
            View site
          </Link>
        </div>
      </nav>
    </aside>
  );
}
