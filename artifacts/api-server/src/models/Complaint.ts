import mongoose, { Schema, type InferSchemaType } from "mongoose";

const complaintSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    latitude: { type: Number, required: false, min: -90, max: 90 },
    longitude: { type: Number, required: false, min: -180, max: 180 },
    status: {
      type: String,
      enum: ["Submitted", "In Progress", "Resolved", "Rejected"],
      default: "Submitted",
    },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
    },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    userName: { type: String, required: true },
    userEmail: { type: String, required: true },
  },
  { timestamps: true },
);

export type ComplaintDocument = InferSchemaType<typeof complaintSchema> & {
  _id: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};

export const ComplaintModel =
  mongoose.models.Complaint || mongoose.model("Complaint", complaintSchema);