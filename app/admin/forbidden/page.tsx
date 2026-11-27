import Link from "next/link";
import { AuthCard } from "@/components/admin/auth-card";

export const metadata = { title: "Access denied" };

export default function ForbiddenPage() {
  return (
    <AuthCard title="You do not have access to this page">
      <p className="mt-3 text-small text-ink-600">This attempt has been logged. If you need access, ask a Super Admin to review your role.</p>
      <Link href="/admin" className="mt-6 inline-block font-bold text-royal underline">
        Back to the dashboard
      </Link>
    </AuthCard>
  );
}
