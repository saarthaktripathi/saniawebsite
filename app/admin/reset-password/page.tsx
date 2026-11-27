import { AuthCard } from "@/components/admin/auth-card";
import { ResetPasswordForm } from "@/components/admin/password-forms";

export const metadata = { title: "Set a new password" };

export default function ResetPasswordPage() {
  return (
    <AuthCard title="Set a new password">
      <ResetPasswordForm />
    </AuthCard>
  );
}
