"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { inputCls, labelCls } from "./ui";

export function LoginForm() {
  const router = useRouter();
  const [step, setStep] = useState<"password" | "totp">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onPassword(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setError("");
    const res = await authClient.signIn.email({ email, password });
    setPending(false);
    if (res.error) {
      // Generic message: never reveal whether the account exists (enumeration protection).
      setError(res.error.status === 429 ? "Too many attempts. Please wait a minute and try again." : "Sign-in failed. Check your email and password, or confirm your account is activated.");
      return;
    }
    if ((res.data as { twoFactorRedirect?: boolean } | null)?.twoFactorRedirect) {
      setStep("totp");
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  async function onTotp(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setError("");
    const res = await authClient.twoFactor.verifyTotp({ code: code.trim() });
    setPending(false);
    if (res.error) {
      setError(res.error.status === 429 ? "Too many attempts. Please wait a minute." : "That code was not accepted. Try the current code from your authenticator app.");
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  return step === "password" ? (
    <form onSubmit={onPassword} className="mt-6 space-y-4" noValidate>
      <label className="block">
        <span className={labelCls}>Email</span>
        <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
      </label>
      <label className="block">
        <span className={labelCls}>Password</span>
        <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
      </label>
      {error && (
        <p role="alert" className="rounded-control bg-danger-bg p-3 text-small font-semibold text-danger">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
      <Link href="/admin/forgot-password" className="block text-center text-small font-bold text-royal underline">
        Forgot password?
      </Link>
    </form>
  ) : (
    <form onSubmit={onTotp} className="mt-6 space-y-4" noValidate>
      <label className="block">
        <span className={labelCls}>6-digit code from your authenticator app</span>
        <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value)} className={inputCls} autoFocus />
      </label>
      {error && (
        <p role="alert" className="rounded-control bg-danger-bg p-3 text-small font-semibold text-danger">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Verifying…" : "Verify"}
      </Button>
    </form>
  );
}
