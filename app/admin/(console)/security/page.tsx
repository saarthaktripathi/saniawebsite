import { requireAdmin } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { AdminPage, Panel } from "@/components/admin/ui";
import { MfaSetup, ChangePassword } from "@/components/admin/mfa-setup";

export const metadata = { title: "My security" };

type Props = { searchParams: Promise<{ mfa?: string }> };

export default async function SecurityPage({ searchParams }: Props) {
  const { actor } = await requireAdmin(undefined, { allowWithoutMfa: true });
  const { mfa } = await searchParams;
  return (
    <AdminPage title="My security" description="Two-factor authentication is required for all admin accounts in production.">
      {mfa === "required" && !actor.twoFactorEnabled && (
        <p role="alert" className="mb-6 rounded-control border-l-4 border-danger bg-danger-bg p-4 text-small font-semibold">
          Set up two-factor authentication to continue using the admin console.
        </p>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Two-factor authentication (TOTP)">
          <MfaSetup enabled={actor.twoFactorEnabled} required={env().MFA_REQUIRED} />
        </Panel>
        <Panel title="Change password">
          <ChangePassword />
        </Panel>
      </div>
    </AdminPage>
  );
}
