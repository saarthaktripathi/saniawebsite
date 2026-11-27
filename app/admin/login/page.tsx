import { AuthCard } from "@/components/admin/auth-card";
import { LoginForm } from "@/components/admin/login-form";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthCard title="Admin sign in">
      <p className="mt-2 text-small text-ink-600">Authorized Sania staff only. All access is logged.</p>
      <LoginForm />
    </AuthCard>
  );
}
