export const KEY_REGEX = /^[a-z][a-z0-9_]{0,39}$/;

export function toFieldKey(label = "", taken = new Set()) {
  let base = String(label)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 36)
    .replace(/_+$/g, "");

  if (!base) {
    base = "field";
  } else if (!/^[a-z]/.test(base)) {
    base = `field_${base}`.slice(0, 36).replace(/_+$/g, "");
  }

  let key = base;
  for (let n = 2; taken.has(key); n += 1) key = `${base}_${n}`;

  taken.add(key);
  return key;
}
