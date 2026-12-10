import { randomInt } from "node:crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const REGISTRATION_ID_REGEX = /^EVT-[A-HJ-NP-Z2-9]{6}$/;

export function generateRegistrationId() {
  let code = "";
  for (let i = 0; i < 6; i += 1) code += ALPHABET[randomInt(ALPHABET.length)];
  return `EVT-${code}`;
}
