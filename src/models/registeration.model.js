import mongoose from "mongoose";

const registrationSchema = new mongoose.Schema(
  {
    registrationId: { type: String, required: true, unique: true },
    eventId: { type: mongoose.Schema.ObjectId, ref: "Event", required: true },

    orgId: {
      type: mongoose.Schema.ObjectId,
      ref: "Organization",
      required: true,
    },

    ticketCategoryId: { type: mongoose.Schema.ObjectId, required: true },
    ticketCategoryName: { type: String, required: true },

    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },

    answers: { type: mongoose.Schema.Types.Mixed, default: {} },

    emailStatus: {
      type: String,
      enum: ["pending", "sent", "failed"],
      default: "pending",
    },
  },
  { timestamps: true, minimize: false },
);

registrationSchema.index({ eventId: 1, email: 1 }, { unique: true });
registrationSchema.index({ eventId: 1, createdAt: -1 });
registrationSchema.index({ orgId: 1, createdAt: -1 });

export default mongoose.model("Registration", registrationSchema);
