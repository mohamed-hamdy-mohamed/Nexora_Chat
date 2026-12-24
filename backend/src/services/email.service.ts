import { env } from "../config/env.js";
// import { sendEmail } from "./mail.service.js";
import { renderEmail, verifyEmailTemplate } from "./email-template.js";
import { sendWithMailjet } from "./mail.service.js";

type Recipient = { email: string; username: string };

export const sendPasswordResetEmail = (user: Recipient, link: string) => {
  const { html, text } = renderEmail({
    preheader: "Use this link to choose a new password.",
    title: "Reset your password",
    paragraphs: [
      `Hi ${user.username}, we received a request to reset the password of your Nexora account.`,
      "This link works for 30 minutes and can be used only once.",
    ],
    button: { label: "Reset password", url: link },
    footnote:
      "If you did not ask for this, you can ignore this email. Your password stays the same.",
  });
  return sendWithMailjet({
    to: user.email,
    subject: "Reset your Nexora password",
    html,
    text,
  });
};

export const sendWelcomeEmail = (user: Recipient) => {
  const { html, text } = renderEmail({
    preheader: "Your account is ready.",
    title: `Welcome to Nexora, ${user.username}`,
    paragraphs: [
      "Your account is ready. Find your friends by username, start a chat, send voice notes and photos, and make calls.",
    ],
    button: { label: "Open Nexora", url: env.CLIENT_URL },
    footnote:
      "You get this email because an account was created with this address.",
  });
  return sendWithMailjet({
    to: user.email,
    subject: "Welcome to Nexora",
    html,
    text,
  });
};

export const sendPasswordChangedEmail = (user: Recipient) => {
  const { html, text } = renderEmail({
    preheader: "Your password was just changed.",
    title: "Your password was changed",
    paragraphs: [
      `Hi ${user.username}, the password of your Nexora account was just changed and you were signed out of your other devices.`,
      "If this was you, there is nothing else to do.",
    ],
    button: {
      label: "It wasn't me, reset my password",
      url: `${env.CLIENT_URL}/forgot-password`,
    },
  });
  return sendWithMailjet({
    to: user.email,
    subject: "Your Nexora password was changed",
    html,
    text,
  });
};
("../utils/email-template.js"); // عدّل المسار حسب مكان الملف عندك

export const sendVerificationEmail = async ({
  to,
  username,
  token,
}: {
  to: string;
  username: string;
  token: string;
}) => {
  const link = `${env.CLIENT_URL}/verify-email?token=${token}`;
  const { html, text } = verifyEmailTemplate({ username, link });
  await sendWithMailjet({ to, subject: "Verify your email", html, text });
};
