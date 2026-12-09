import mongoose from "mongoose";
import {
  EVENT_STATUS,
  EVENT_MODES,
  FIELD_TYPES,
  SECTION_TYPES,
  TEMPLATES,
  FONTS,
} from "../constants/models.js";
import {
  defaultSections,
  defaultFormFields,
} from "../constants/landingPageDefaults.js";

const { Schema } = mongoose;

const ticketCategorySchema = new Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  quantity: { type: Number, required: true, min: 1 },
  registered: { type: Number, default: 0, min: 0 },
});

const formFieldSchema = new Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true, trim: true },
    type: { type: String, enum: FIELD_TYPES, required: true },
    isRequired: { type: Boolean, default: false },
    placeholder: String,
    options: [String],
    min: Number,
    max: Number,
    mapsTo: { type: String, enum: ["name", "email", "phone"] },
    locked: { type: Boolean, default: false },
  },
  { _id: false, id: false },
);

/* ---------- Landing page ---------- */
const sectionSchema = new Schema(
  {
    id: { type: String, required: true }, // stable id for React keys and edits
    type: { type: String, enum: SECTION_TYPES, required: true },
    enabled: { type: Boolean, default: true },
    data: { type: Schema.Types.Mixed, default: {} },
  },
  { _id: false, id: false },
);

const landingPageSchema = new Schema(
  {
    template: { type: String, enum: TEMPLATES, default: "classic" },
    theme: {
      primaryColor: { type: String, default: "#4f46e5" },
      backgroundColor: { type: String, default: "#ffffff" },
      textColor: { type: String, default: "#111827" },
      fontFamily: { type: String, enum: FONTS, default: "Inter" },
    },
    sections: { type: [sectionSchema], default: defaultSections },
  },
  { _id: false },
);

/* ---------- Event ---------- */
const eventSchema = new Schema(
  {
    // organization that owns this event
    orgId: {
      type: Schema.ObjectId,
      ref: "Organization",
      required: true,
    },

    // public identifier for the event, used in URLs and QR codes
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    name: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 2000 },
    category: { type: String, trim: true },
    date: { type: Date, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    mode: { type: String, enum: EVENT_MODES, required: true },
    venue: { type: String, trim: true },
    meetingLink: { type: String, trim: true },
    organizer: {
      name: { type: String, trim: true },
      email: { type: String, trim: true },
    },
    contact: {
      email: { type: String, trim: true },
      phone: { type: String, trim: true },
    },

    bannerUrl: String,
    logoUrl: String,
    galleryUrls: [String],
    promoVideoUrl: String,

    status: { type: String, enum: EVENT_STATUS, default: "draft" },
    takedown: {
      isTakenDown: { type: Boolean, default: false },
      reason: String,
      at: Date,
    },

    registrationStart: Date,
    registrationEnd: Date,
    maxRegistrations: { type: Number, min: 1 },
    registeredCount: { type: Number, default: 0, min: 0 },
    ticketCategories: [ticketCategorySchema],
    formFields: { type: [formFieldSchema], default: defaultFormFields },

    landingPage: { type: landingPageSchema, default: () => ({}) },
  },
  {
    timestamps: true,
    minimize: false,
  },
);

eventSchema.index({ orgId: 1, date: -1 });
eventSchema.index({ orgId: 1, status: 1 });

eventSchema.methods.getRegistrationState = function () {
  const now = new Date();

  if (
    this.takedown?.isTakenDown ||
    this.status === "draft" ||
    this.status === "cancelled"
  ) {
    return { open: false, reason: "unavailable" };
  }
  if (this.status === "closed") return { open: false, reason: "closed" };
  if (this.registrationStart && now < this.registrationStart) {
    return { open: false, reason: "not_started" };
  }
  if (this.registrationEnd && now > this.registrationEnd) {
    return { open: false, reason: "ended" };
  }

  const allCategoriesFull =
    this.ticketCategories.length > 0 &&
    this.ticketCategories.every((c) => c.registered >= c.quantity);
  const eventFull =
    this.maxRegistrations && this.registeredCount >= this.maxRegistrations;

  if (eventFull || allCategoriesFull)
    return { open: false, reason: "sold_out" };

  return { open: true, reason: null };
};

export default mongoose.model("Event", eventSchema);
