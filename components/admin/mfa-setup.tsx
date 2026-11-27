"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import QRCode from "qrcode";
import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { inputCls, labelCls } from "./ui";

export function MfaSetup({ enabled, required }: { enabled: boolean; required: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [uri, setUri] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [backup, setBackup] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  async function start(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    const res = await authClient.twoFactor.enable({ password });
    setPending(false);
    if (res.error || !res.data || !("totpURI" in res.data)) return setMsg({ ok: false, text: "Could not start setup. Check your password." });
    setUri(res.data.totpURI);
    setBackup(res.data.backupCodes);
    setQr(await QRCode.toDataURL(res.data.totpURI, { margin: 1, width: 220 }));
    setPassword("");
    setMsg(null);
  }

  async function confirm(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    const res = await authClient.twoFactor.verifyTotp({ code: code.trim() });
    setPending(false);
    if (res.error) return setMsg({ ok: false, text: "That code was not accepted. Try the current code." });
    setMsg({ ok: true, text: "Two-factor authentication is now active." });
    router.refresh();
  }

  async function disable(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    const res = await authClient.twoFactor.disable({ password });
    setPending(false);
    setMsg(res.error ? { ok: false, text: "Could not disable. Check your password." } : { ok: true, text: "Two-factor authentication disabled." });
    router.refresh();
  }

  if (enabled) {
    return (
      <div>
        <p className="text-small font-bold text-success">Enabled.</p>
        {!required && (
          <form onSubmit={disable} className="mt-4 space-y-3">
            <label className="block">
              <span className={labelCls}>Password to disable</span>
              <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
            </label>
            <Button type="submit" variant="secondary" disabled={pending}>
              Disable
            </Button>
          </form>
        )}
        {msg && <p role="status" className="mt-3 text-small">{msg.text}</p>}
      </div>
    );
  }

  return (
    <div>
      {!uri ? (
        <form onSubmit={start} className="space-y-3">
          <label className="block">
            <span className={labelCls}>Confirm your password to begin</span>
            <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
          </label>
          <Button type="submit" disabled={pending}>
            Set up authenticator app
          </Button>
        </form>
      ) : (
        <form onSubmit={confirm} className="space-y-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
          {qr && <img src={qr} alt="QR code for your authenticator app" width={220} height={220} />}
          <details className="text-caption">
            <summary className="cursor-pointer font-bold">Can&apos;t scan? Enter the key manually</summary>
            <code className="mt-2 block break-all">{new URL(uri).searchParams.get("secret")}</code>
          </details>
          <div className="rounded-control bg-athens p-3 text-caption">
            <p className="font-bold">Backup codes — store them securely now. Each works once.</p>
            <ul className="mt-2 grid grid-cols-2 gap-1 font-mono">
              {backup.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>
          <label className="block">
            <span className={labelCls}>Enter the 6-digit code to confirm</span>
            <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value)} className={inputCls} />
          </label>
          <Button type="submit" disabled={pending}>
            Confirm and activate
          </Button>
        </form>
      )}
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={`mt-3 text-small font-semibold ${msg.ok ? "text-success" : "text-danger"}`}>
          {msg.text}
        </p>
      )}
    </div>
  );
}

export function ChangePassword() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (next.length < 12) return setMsg({ ok: false, text: "Use at least 12 characters." });
    const res = await authClient.changePassword({ currentPassword: current, newPassword: next, revokeOtherSessions: true });
    setMsg(res.error ? { ok: false, text: "Password not changed. Check your current password." } : { ok: true, text: "Password changed. Other sessions were signed out." });
    setCurrent("");
    setNext("");
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block">
        <span className={labelCls}>Current password</span>
        <input type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} className={inputCls} />
      </label>
      <label className="block">
        <span className={labelCls}>New password (12+ characters)</span>
        <input type="password" autoComplete="new-password" required minLength={12} value={next} onChange={(e) => setNext(e.target.value)} className={inputCls} />
      </label>
      <Button type="submit">Change password</Button>
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={`text-small font-semibold ${msg.ok ? "text-success" : "text-danger"}`}>
          {msg.text}
        </p>
      )}
    </form>
  );
}
