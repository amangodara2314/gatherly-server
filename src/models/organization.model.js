import mongoose from "mongoose";

const organizationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true },
    logoUrl: String,
    description: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true },
);

export default mongoose.model("Organization", organizationSchema);
