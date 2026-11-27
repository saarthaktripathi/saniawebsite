import "server-only";
import nodemailer from "nodemailer";
import { env } from "@/lib/env";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

export type SendOutcome =
  | { status: "sent"; providerMessageId?: string }
  | { status: "skipped"; reason: string }
  | { status: "failed"; error: string; retryable: boolean };

export interface EmailProvider {
  name: string;
  send(msg: EmailMessage): Promise<SendOutcome>;
}

/** No delivery configured: messages are recorded as skipped, never silently dropped. */
const noneProvider: EmailProvider = {
  name: "none",
  async send() {
    return { status: "skipped", reason: "email_provider_not_configured" };
  },
};

/** Development: logs that a message would be sent (without its content or recipient). */
const consoleProvider: EmailProvider = {
  name: "console",
  async send(msg) {
    console.log(JSON.stringify({ level: "info", event: "email.console_delivery", subject: msg.subject, chars: msg.text.length }));
    return { status: "sent", providerMessageId: `console-${crypto.randomUUID()}` };
  },
};

function smtpProvider(): EmailProvider {
  const e = env();
  if (!e.SMTP_URL || !e.EMAIL_FROM) return noneProvider;
  const transport = nodemailer.createTransport(e.SMTP_URL);
  return {
    name: "smtp",
    async send(msg) {
      try {
        const info = await transport.sendMail({ from: e.EMAIL_FROM, to: msg.to, subject: msg.subject, text: msg.text });
        if (info.rejected?.length) return { status: "failed", error: "recipient_rejected", retryable: false };
        return { status: "sent", providerMessageId: info.messageId };
      } catch (err) {
        const code = (err as { responseCode?: number }).responseCode;
        // 5xx SMTP replies are permanent; network errors and 4xx are retried.
        return { status: "failed", error: (err as Error).message.slice(0, 300), retryable: !(code && code >= 500) };
      }
    },
  };
}

let override: EmailProvider | null = null;

/** Tests inject a provider to simulate outages (QA-016). */
export function setEmailProviderForTests(p: EmailProvider | null): void {
  override = p;
}

export function emailProvider(): EmailProvider {
  if (override) return override;
  switch (env().EMAIL_PROVIDER) {
    case "smtp":
      return smtpProvider();
    case "console":
      return consoleProvider;
    default:
      return noneProvider;
  }
}
