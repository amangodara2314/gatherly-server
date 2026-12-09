export function isDuplicateKeyError(error, field) {
  if (error?.code !== 11000) return false;
  if (!field) return true;
  return (
    Boolean(error.keyPattern?.[field]) || String(error.message).includes(field)
  );
}
