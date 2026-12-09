import { randomBytes } from "node:crypto";

export function slugify(text = "") {
  const slug = String(text)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");

  return slug || "event";
}

export const randomSuffix = () => randomBytes(3).toString("hex");
