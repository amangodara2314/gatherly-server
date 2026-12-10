export function getSeatsRemaining(event) {
  const categories = event.ticketCategories ?? [];

  const eventLeft =
    event.maxRegistrations != null
      ? Math.max(event.maxRegistrations - (event.registeredCount ?? 0), 0)
      : Infinity;

  const perCategory = categories.map((category) => ({
    id: category._id,
    remaining: Math.max(
      Math.min(category.quantity - category.registered, eventLeft),
      0,
    ),
  }));

  const categoriesLeft = categories.reduce(
    (sum, category) =>
      sum + Math.max(category.quantity - category.registered, 0),
    0,
  );

  return { perCategory, total: Math.min(eventLeft, categoriesLeft) };
}

export function getRegistrationState(event, now = new Date()) {
  if (
    event.takedown?.isTakenDown ||
    event.status === "draft" ||
    event.status === "cancelled"
  ) {
    return { open: false, reason: "unavailable" };
  }
  if (event.status === "closed") return { open: false, reason: "closed" };

  if (event.registrationStart && now < new Date(event.registrationStart)) {
    return { open: false, reason: "not_started" };
  }
  if (event.registrationEnd && now > new Date(event.registrationEnd)) {
    return { open: false, reason: "ended" };
  }

  const hasCategories = (event.ticketCategories ?? []).length > 0;
  if (hasCategories && getSeatsRemaining(event).total <= 0) {
    return { open: false, reason: "sold_out" };
  }

  return { open: true, reason: null };
}
