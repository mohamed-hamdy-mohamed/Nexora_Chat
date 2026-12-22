import { env } from "../config/env.js";

// Change the brand here only.
const BRAND = {
  name: "Nexora",
  pageBg: "#e4ebf3",
  headerFrom: "#0a1024",
  headerTo: "#2c4cb5",
  button: "#2c4cb5",
  title: "#0a1024",
  text: "#2b3a55",
  muted: "#44536c",
  border: "#d5e0ec",
  footerBg: "#f4f7fb",
};

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

export type EmailContent = {
  preheader: string; // the grey preview line next to the subject in the inbox
  title: string;
  paragraphs: string[];
  button?: { label: string; url: string };
  footnote?: string;
};

export const renderEmail = ({
  preheader,
  title,
  paragraphs,
  button,
  footnote,
}: EmailContent) => {
  const host = new URL(env.CLIENT_URL).host;
  const year = new Date().getFullYear();

  const paragraphsHtml = paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:${BRAND.text};">${escapeHtml(p)}</p>`,
    )
    .join("");

  const buttonHtml = button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 24px;">
         <tr><td style="border-radius:999px;background:${BRAND.button};">
           <a href="${button.url}" style="display:inline-block;padding:16px 34px;font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px;">${escapeHtml(button.label)}</a>
         </td></tr>
       </table>
       <p style="margin:0 0 24px;font-size:13px;line-height:1.5;color:${BRAND.muted};">Button not working? Copy this link into your browser:<br><a href="${button.url}" style="color:${BRAND.button};word-break:break-all;">${button.url}</a></p>`
    : "";

  const footnoteHtml = footnote
    ? `<p style="margin:0 0 28px;font-size:14px;line-height:1.5;color:${BRAND.muted};">${escapeHtml(footnote)}</p>`
    : "";

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:${BRAND.pageBg};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.pageBg};padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid ${BRAND.border};border-radius:24px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;">
        <tr><td align="center" style="padding:36px 24px;background-color:${BRAND.headerFrom};background-image:linear-gradient(135deg,${BRAND.headerFrom},${BRAND.headerTo});">
          <span style="font-size:34px;font-weight:700;letter-spacing:0.5px;color:#ffffff;">${BRAND.name}</span>
        </td></tr>
        <tr><td style="padding:36px 32px 8px;">
          <h1 style="margin:0 0 16px;font-size:26px;line-height:1.25;color:${BRAND.title};">${escapeHtml(title)}</h1>
          ${paragraphsHtml}
          ${buttonHtml}
          ${footnoteHtml}
        </td></tr>
        <tr><td align="center" style="padding:24px;background:${BRAND.footerBg};border-top:1px solid ${BRAND.border};">
          <p style="margin:0 0 6px;font-size:14px;font-weight:700;color:${BRAND.muted};">© ${year} ${BRAND.name}. All rights reserved.</p>
          <p style="margin:0;font-size:14px;font-weight:700;"><a href="${env.CLIENT_URL}" style="color:${BRAND.muted};text-decoration:none;">${host}</a></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const text = [
    title,
    "",
    ...paragraphs,
    ...(button ? ["", `${button.label}: ${button.url}`] : []),
    ...(footnote ? ["", footnote] : []),
    "",
    `© ${year} ${BRAND.name}`,
  ].join("\n");

  return { html, text };
};

export const verifyEmailTemplate = ({
  username,
  link,
}: {
  username: string;
  link: string;
}) =>
  renderEmail({
    preheader: "Verify your email address to activate your Nexora account.",
    title: "Verify your email",
    paragraphs: [
      `Hi ${username}, welcome to Nexora!`,
      "Please verify your email address to activate your account.",
      "This verification link can only be used once.",
    ],
    button: {
      label: "Verify email",
      url: link,
    },
    footnote:
      "If you did not create a Nexora account, you can safely ignore this email.",
  });
