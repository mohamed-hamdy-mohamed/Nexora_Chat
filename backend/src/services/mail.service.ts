import { env } from "../config/env.js";

type Email = { to: string; subject: string; html: string; text: string };

// Brevo's HTTP API: plain HTTPS works on every host (SMTP ports are often blocked on free plans).
export const sendEmail = async ({ to, subject, html, text }: Email) => {
  if (!env.BREVO_API_KEY) {
    // local development without a provider: print the email instead
    console.log(`[email to ${to}] ${subject}\n${text}`);
    return;
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": env.BREVO_API_KEY,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: "Nexora", email: env.EMAIL_FROM },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
  });

  if (!response.ok) {
    throw new Error(
      `Brevo answered ${response.status}: ${(await response.text()).slice(0, 200)}`,
    );
  }
};
