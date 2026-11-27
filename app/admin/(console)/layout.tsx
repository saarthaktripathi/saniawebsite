import { requireAdmin } from "@/lib/auth/session";
import { AdminNav } from "@/components/admin/admin-nav";
import { ADMIN_NAV } from "@/config/admin-nav";

export const dynamic = "force-dynamic";


export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  // Base check only (session + at least one role). Every page and action re-checks its permission.
  const { actor } = await requireAdmin(undefined, { allowWithoutMfa: true });
  const items = ADMIN_NAV.filter((n) => n.any.length === 0 || n.any.some((p) => actor.permissions.has(p))).map(({ label, href }) => ({ label, href }));
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[260px_1fr]">
      <AdminNav items={items} name={actor.name} roles={actor.roles} />
      <main id="main" className="min-w-0 px-4 py-8 md:px-8 lg:px-10">
        {children}
      </main>
    </div>
  );
}
