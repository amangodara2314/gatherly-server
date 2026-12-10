export const APP_NAME = "Event Platform";

// Escape every user-controlled value before putting it in HTML.
export const esc = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// Only allow http(s) links (blocks javascript: URLs etc.). Returns null if invalid.
export const safeUrl = (url) => {
  try {
    const parsed = new URL(url);
    return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : null;
  } catch {
    return null;
  }
};

// Subjects must be one line (prevents header injection through names).
export const oneLine = (value = "") =>
  String(value)
    .replace(/[\r\n]+/g, " ")
    .trim();

// Event dates are stored as UTC midnight, so format in UTC to avoid shifting the day.
export const formatEventDate = (date) =>
  new Date(date).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

export const button = (label, href, color = "#4f46e5") =>
  `<a href="${esc(href)}" style="display:inline-block;background:${esc(color)};color:#ffffff;text-decoration:none;font-weight:600;padding:12px 24px;border-radius:8px;">${esc(label)}</a>`;

// rows: [[label, valueHtml], ...]  (valueHtml must already be escaped)
export const detailsTable = (rows) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;border-collapse:collapse;">
  ${rows
    .map(
      ([label, value]) => `
  <tr>
    <td style="padding:8px 0;color:#6b7280;font-size:14px;width:120px;vertical-align:top;">${esc(label)}</td>
    <td style="padding:8px 0;color:#111827;font-size:14px;font-weight:500;">${value}</td>
  </tr>`,
    )
    .join("")}
</table>`;

export const baseLayout = ({
  heading,
  bodyHtml,
  color = "#4f46e5",
  footer = "",
}) => `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(heading)}</title></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;">
        <tr><td style="background:${esc(color)};padding:20px 28px;color:#ffffff;font-size:18px;font-weight:700;">${esc(APP_NAME)}</td></tr>
        <tr><td style="padding:28px;color:#111827;font-size:15px;line-height:1.6;">
          <h1 style="margin:0 0 16px;font-size:22px;color:#111827;">${esc(heading)}</h1>
          ${bodyHtml}
        </td></tr>
        <tr><td style="padding:16px 28px;background:#f9fafb;color:#6b7280;font-size:12px;line-height:1.5;">${footer || `This is an automated email from ${esc(APP_NAME)}.`}</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
