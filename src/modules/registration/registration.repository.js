import mongoose from "mongoose";
import Event from "../../models/event.model.js";
import Registration from "../../models/registration.model.js";

export class SeatUnavailableError extends Error {
  constructor() {
    super("No seat available");
    this.name = "SeatUnavailableError";
  }
}

const REGISTRATION_EVENT_FIELDS = [
  "orgId slug name date startTime endTime mode venue meetingLink organizer contact",
  "status takedown registrationStart registrationEnd maxRegistrations registeredCount",
  "ticketCategories formFields landingPage.theme",
].join(" ");

function findEventForRegistration(slug) {
  return Event.findOne({
    slug,
    status: { $in: ["published", "closed"] },
    "takedown.isTakenDown": { $ne: true },
  })
    .select(REGISTRATION_EVENT_FIELDS)
    .lean();
}

async function isEmailRegistered(eventId, email) {
  return Boolean(await Registration.exists({ eventId, email }));
}

function takeSeatAndCreate({ event, category, registration }) {
  const cap = event.maxRegistrations ?? null;

  const seatFilter = {
    _id: event._id,
    status: "published",
    "takedown.isTakenDown": { $ne: true },
    maxRegistrations: cap,
    ticketCategories: {
      $elemMatch: {
        _id: category._id,
        quantity: category.quantity,
        registered: { $lt: category.quantity },
      },
    },
  };
  if (cap !== null) seatFilter.registeredCount = { $lt: cap };

  return mongoose.connection.transaction(async (session) => {
    const result = await Event.updateOne(
      seatFilter,
      { $inc: { registeredCount: 1, "ticketCategories.$.registered": 1 } },
      { session },
    );
    if (result.modifiedCount !== 1) throw new SeatUnavailableError();

    const [created] = await Registration.create([registration], { session });
    return created.toObject();
  });
}

function setEmailStatus(registrationDocId, emailStatus) {
  return Registration.updateOne({ _id: registrationDocId }, { emailStatus });
}

function findForConfirmation(registrationId) {
  return Registration.findOne({ registrationId })
    .select("registrationId name ticketCategoryName createdAt eventId")
    .populate({
      path: "eventId",
      select: "name slug date startTime endTime mode venue status",
    })
    .lean();
}

export default {
  findEventForRegistration,
  isEmailRegistered,
  takeSeatAndCreate,
  setEmailStatus,
  findForConfirmation,
};
