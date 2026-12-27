import { getAppUrl, getEnv } from "@/server/env";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function brevoConfigured() {
  return Boolean(getEnv("BREVO_API_KEY") && getEnv("BREVO_SENDER_EMAIL"));
}

export async function sendAdminPasswordResetEmail(email: string, resetPath: string) {
  const apiKey = getEnv("BREVO_API_KEY");
  const senderEmail = getEnv("BREVO_SENDER_EMAIL");
  const senderName = getEnv("BREVO_SENDER_NAME") ?? "IQmath Technologies";
  if (!apiKey || !senderEmail) return { sent: false as const };

  const resetUrl = `${getAppUrl().replace(/\/$/, "")}${resetPath}`;
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify({
      sender: { email: senderEmail, name: senderName },
      to: [{ email }],
      subject: "Reset your IQmath admin password",
      htmlContent: `<p>Use this link to reset your IQmath admin password. It expires in 30 minutes.</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
    }),
  });

  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null);
    const message =
      isRecord(payload) && typeof payload["message"] === "string"
        ? payload["message"]
        : "Brevo could not send the reset email.";
    throw new Error(message);
  }
  return { sent: true as const };
}
