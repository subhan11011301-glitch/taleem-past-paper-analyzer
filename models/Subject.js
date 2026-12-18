import mongoose from "mongoose";

const SubjectSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  name: {
    type: String,
    required: [true, "Subject name is required"],
    trim: true,
    maxlength: 120,
  },
  code: {
    type: String,
    required: [true, "Subject code is required"],
    trim: true,
    uppercase: true,
    maxlength: 24,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

SubjectSchema.index({ userId: 1, code: 1 });

const Subject =
  mongoose.models.Subject || mongoose.model("Subject", SubjectSchema);

export default Subject;
