import { env } from "../config/env.js";

type Email = { to: string; subject: string; html: string; text: string };

// Brevo's HTTP API: plain HTTPS works on every host (SMTP ports are often blocked on free plans).
// export const sendEmail = async ({ to, subject, html, text }: Email) => {
//   if (!env.BREVO_API_KEY) {
//     // local development without a provider: print the email instead
//     console.log(`[email to ${to}] ${subject}\n${text}`);
//     return;
//   }

//   const response = await fetch("https://api.brevo.com/v3/smtp/email", {
//     method: "POST",
//     headers: {
//       "api-key": env.BREVO_API_KEY,
//       "content-type": "application/json",
//       accept: "application/json",
//     },
//     body: JSON.stringify({
//       sender: { name: "Nexora", email: env.EMAIL_FROM },
//       to: [{ email: to }],
//       subject,
//       htmlContent: html,
//       textContent: text,
//     }),
//   });

//   if (!response.ok) {
//     throw new Error(
//       `Brevo answered ${response.status}: ${(await response.text()).slice(0, 200)}`,
//     );
//   }
// };

const FROM_NAME = "Nexora";

export const sendWithMailjet = async ({ to, subject, html, text }: Email) => {
  const auth = Buffer.from(
    `${env.MAILJET_API_KEY}:${env.MAILJET_SECRET_KEY}`,
  ).toString("base64");
  const res = await fetch("https://api.mailjet.com/v3.1/send", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      Messages: [
        {
          From: { Email: env.EMAIL_FROM, Name: FROM_NAME },
          To: [{ Email: to }],
          Subject: subject,
          TextPart: text,
          HTMLPart: html,
        },
      ],
    }),
  });
  if (!res.ok)
    throw new Error(
      `Mailjet answered ${res.status}: ${(await res.text()).slice(0, 200)}`,
    );
};
