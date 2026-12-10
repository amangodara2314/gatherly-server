import { sendEmail } from "../../utils/sendEmail.js";
import { registrationConfirmationTemplate } from "../../templates/email/registrationConfirmation.js";
import registrationRepository from "./registration.repository.js";

export async function sendConfirmationEmail(registration, event) {
  let status = "failed";

  try {
    const clientUrl = (process.env.CLIENT_URL || "").replace(/\/+$/, "");
    const mail = registrationConfirmationTemplate({
      participantName: registration.name,
      registrationId: registration.registrationId,
      ticketCategoryName: registration.ticketCategoryName,
      event,
      pageUrl: `${clientUrl}/event/${event.slug}`,
    });

    await sendEmail({ to: registration.email, ...mail });
    status = "sent";
  } catch (error) {
    console.error(
      `Confirmation email failed for ${registration.registrationId}:`,
      error?.message ?? error,
    );
  }

  try {
    await registrationRepository.setEmailStatus(registration._id, status);
  } catch (error) {
    console.error("Could not save emailStatus:", error?.message ?? error);
  }

  return status;
}
