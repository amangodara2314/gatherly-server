import {
  esc,
  safeUrl,
  oneLine,
  formatEventDate,
  button,
  detailsTable,
  baseLayout,
} from "./layout.js";

/**
 * Sent to the participant right after a successful registration.
 * @param {object} p
 * @param {string} p.participantName
 * @param {string} p.registrationId
 * @param {string} p.ticketCategoryName
 * @param {object} p.event
 * @param {string} p.pageUrl
 */
export const registrationConfirmationTemplate = ({
  participantName,
  registrationId,
  ticketCategoryName,
  event,
  pageUrl,
}) => {
  const color = event.landingPage?.theme?.primaryColor || "#4f46e5";
  const date = formatEventDate(event.date);
  const time = `${event.startTime} - ${event.endTime}`;

  const joinLink = event.mode === "online" ? safeUrl(event.meetingLink) : null;
  const whereHtml =
    event.mode === "online"
      ? joinLink
        ? `Online (<a href="${esc(joinLink)}" style="color:${esc(color)};">join link</a>)`
        : "Online"
      : esc(event.venue || "To be announced");
  const whereText =
    event.mode === "online"
      ? `Online${joinLink ? ` - ${joinLink}` : ""}`
      : event.venue || "To be announced";

  const bodyHtml = `
    <p>Hi ${esc(participantName)},</p>
    <p>You're registered for <strong>${esc(event.name)}</strong>. Keep this email, you may need your registration ID at the event.</p>
    <div style="margin:20px 0;padding:16px;border:2px dashed ${esc(color)};border-radius:10px;text-align:center;">
      <div style="font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:1px;">Registration ID</div>
      <div style="font-size:26px;font-weight:700;letter-spacing:2px;color:#111827;">${esc(registrationId)}</div>
    </div>
    ${detailsTable([
      ["Event", esc(event.name)],
      ["Date", esc(date)],
      ["Time", esc(time)],
      ["Where", whereHtml],
      ["Ticket", esc(ticketCategoryName)],
    ])}
    <p style="margin:24px 0;">${button("View event page", pageUrl, color)}</p>
    ${
      event.contact?.email
        ? `<p style="color:#6b7280;font-size:13px;">Questions? Contact the organizer at <a href="mailto:${esc(event.contact.email)}" style="color:${esc(color)};">${esc(event.contact.email)}</a>.</p>`
        : ""
    }`;

  const html = baseLayout({
    heading: "Your registration is confirmed",
    bodyHtml,
    color,
    footer: `You received this email because you registered for ${esc(event.name)}.`,
  });

  const text = [
    `Hi ${participantName},`,
    "",
    `You're registered for ${event.name}.`,
    "",
    `Registration ID: ${registrationId}`,
    `Date: ${date}`,
    `Time: ${time}`,
    `Where: ${whereText}`,
    `Ticket: ${ticketCategoryName}`,
    "",
    `Event page: ${pageUrl}`,
    event.contact?.email ? `Questions? Contact: ${event.contact.email}` : "",
  ]
    .filter((line, i, arr) => line !== "" || arr[i - 1] !== "")
    .join("\n");

  return {
    subject: oneLine(
      `Registration confirmed: ${event.name} (${registrationId})`,
    ),
    html,
    text,
  };
};
