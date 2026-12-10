import { AppError } from "../../errors/app.error.js";
import { startOfTodayUTC } from "../../utils/queryHelpers.js";
import dashboardRepository from "./dashboard.repository.js";

const UPCOMING_LIMIT = 5;
const PAST_LIMIT = 5;
const RECENT_REGISTRATIONS_LIMIT = 10;

const toRecentRegistration = (registration) => ({
  registrationId: registration.registrationId,
  name: registration.name,
  email: registration.email,
  ticketCategory: registration.ticketCategoryName,
  registeredAt: registration.createdAt,
  event: registration.eventId
    ? {
        id: registration.eventId._id,
        name: registration.eventId.name,
        slug: registration.eventId.slug,
      }
    : null,
});

async function getDashboard(orgId) {
  if (!orgId) {
    throw new AppError("An organization account is required", 403);
  }

  const today = startOfTodayUTC();

  const [stats, totalRegistrations, upcoming, past, recentRegistrations] =
    await Promise.all([
      dashboardRepository.getEventStats(orgId, today),
      dashboardRepository.countRegistrations(orgId),
      dashboardRepository.findUpcomingEvents(orgId, today, UPCOMING_LIMIT),
      dashboardRepository.findPastEvents(orgId, today, PAST_LIMIT),
      dashboardRepository.findRecentRegistrations(
        orgId,
        RECENT_REGISTRATIONS_LIMIT,
      ),
    ]);

  return {
    stats: { ...stats, totalRegistrations },
    upcoming,
    past,
    recentRegistrations: recentRegistrations.map(toRecentRegistration),
  };
}

export default { getDashboard };
