import mongoose from "mongoose";

const PracticeQuestionSchema = new mongoose.Schema(
  {
    question: {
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
    markingGuide: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const PracticeSetSchema = new mongoose.Schema({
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
  targetTopics: {
    type: [String],
    default: [],
  },
  questions: {
    type: [PracticeQuestionSchema],
    default: [],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const PracticeSet =
  mongoose.models.PracticeSet ||
  mongoose.model("PracticeSet", PracticeSetSchema);

export default PracticeSet;
