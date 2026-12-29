import { siteConfig } from "@/lib/site-config";
import { getAppUrl, getEnv } from "@/server/env";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function brevoConfigured() {
  return Boolean(getEnv("BREVO_API_KEY") && getEnv("BREVO_SENDER_EMAIL"));
}

export async function sendBrevoEmail(message: { to: string; subject: string; html: string }) {
  const apiKey = getEnv("BREVO_API_KEY");
  const senderEmail = getEnv("BREVO_SENDER_EMAIL");
  if (!apiKey || !senderEmail) throw new Error("Email is not set up.");
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify({
      sender: { email: senderEmail, name: getEnv("BREVO_SENDER_NAME") ?? siteConfig.legalName },
      to: [{ email: message.to }],
      subject: message.subject,
      htmlContent: message.html,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (response.ok) return;
  const payload: unknown = await response.json().catch(() => null);
  throw new Error(
    isRecord(payload) && typeof payload["message"] === "string"
      ? payload["message"]
      : `Brevo answered with status ${response.status}.`,
  );
}

export async function sendAdminPasswordResetEmail(email: string, resetPath: string) {
  if (!brevoConfigured()) return { sent: false as const };
  const resetUrl = `${getAppUrl()}${resetPath}`;
  await sendBrevoEmail({
    to: email,
    subject: `Reset your ${siteConfig.name} admin password`,
    html: `<p>Use this link to reset your ${siteConfig.name} admin password. It expires in 30 minutes.</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
  });
  return { sent: true as const };
}
