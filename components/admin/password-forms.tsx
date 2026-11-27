"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { inputCls, labelCls } from "./ui";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    await authClient.requestPasswordReset({ email, redirectTo: "/admin/reset-password" }).catch(() => null);
    setPending(false);
    // Same message whether or not the account exists (enumeration protection).
    setDone(true);
  }
  return done ? (
    <p role="status" className="mt-6 text-small">
      If an active admin account uses that address, a single-use reset link has been sent. It expires in 60 minutes.
    </p>
  ) : (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <label className="block">
        <span className={labelCls}>Email</span>
        <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
      </label>
      <Button type="submit" className="w-full" disabled={pending}>
        Send reset link
      </Button>
      <Link href="/admin/login" className="block text-center text-small font-bold text-royal underline">
        Back to sign in
      </Link>
    </form>
  );
}

export function ResetPasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 12) return setMsg({ ok: false, text: "Use at least 12 characters." });
    if (password !== confirm) return setMsg({ ok: false, text: "The passwords do not match." });
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) return setMsg({ ok: false, text: "This reset link is invalid or has expired. Request a new one." });
    setPending(true);
    const res = await authClient.resetPassword({ newPassword: password, token });
    setPending(false);
    setMsg(res.error ? { ok: false, text: "This reset link is invalid or has expired. Request a new one." } : { ok: true, text: "Your password has been set. You can now sign in." });
  }
  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <label className="block">
        <span className={labelCls}>New password (at least 12 characters)</span>
        <input type="password" autoComplete="new-password" required minLength={12} value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
      </label>
      <label className="block">
        <span className={labelCls}>Confirm new password</span>
        <input type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputCls} />
      </label>
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={`rounded-control p-3 text-small font-semibold ${msg.ok ? "bg-success-bg text-success" : "bg-danger-bg text-danger"}`}>
          {msg.text}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={pending || msg?.ok}>
        Set password
      </Button>
      <Link href="/admin/login" className="block text-center text-small font-bold text-royal underline">
        Go to sign in
      </Link>
    </form>
  );
}
