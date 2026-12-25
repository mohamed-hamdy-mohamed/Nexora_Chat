import { env } from "../config/env.js";

export type Email = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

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
