import mongoose from "mongoose";

const ExtractedQuestionSchema = new mongoose.Schema(
  {
    questionText: {
      type: String,
      required: true,
      trim: true,
    },
    topic: {
      type: String,
      required: true,
      trim: true,
    },
    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      default: "Medium",
    },
    marksEstimate: {
      type: Number,
      min: 0,
      default: 5,
    },
  },
  { _id: false }
);

const PaperSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  subjectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Subject",
    required: true,
    index: true,
  },
  title: {
    type: String,
    required: [true, "Paper title is required"],
    trim: true,
    maxlength: 160,
  },
  rawText: {
    type: String,
    required: [true, "Past paper text is required"],
  },
  extractedQuestions: {
    type: [ExtractedQuestionSchema],
    default: [],
  },
  modelVersion: {
    type: String,
    default: "gemini-3.5-flash-lite",
  },
  feedbackAccurate: {
    type: Boolean,
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Paper = mongoose.models.Paper || mongoose.model("Paper", PaperSchema);

export default Paper;
