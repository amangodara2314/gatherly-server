import { transporter } from "../config/transporter.config.js";

export async function sendEmail(data) {
  const mail = await transporter.sendMail({
    to: data.to,
    subject: data.subject,
    html: data.html,
    text: data.text,
  });
  console.log(mail.accepted);
}
