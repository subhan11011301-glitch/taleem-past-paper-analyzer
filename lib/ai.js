import { GoogleGenAI } from "@google/genai";

function getAIClient() {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "AI_API_KEY is not configured. Add your Gemini API key in .env.local or Vercel environment variables."
    );
  }
  return new GoogleGenAI({ apiKey });
}

export function getAIModelName() {
  return process.env.AI_MODEL || "gemini-3.5-flash-lite";
}

function parseJsonResponse(raw) {
  const cleaned = String(raw || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(cleaned);
}

function normalizeDifficulty(value) {
  const normalized = String(value || "").toLowerCase();
  if (normalized === "easy") return "Easy";
  if (normalized === "hard") return "Hard";
  return "Medium";
}

/**
 * Extracts structured questions, topics, difficulty, and marks estimates
 * from raw university past-paper text using Gemini.
 */
export async function extractQuestionsFromPaper({
  subjectName,
  subjectCode,
  paperTitle,
  rawText,
}) {
  const ai = getAIClient();
  const modelVersion = getAIModelName();

  const prompt = `You are Taleem, an academic study-prep assistant for university students.
Analyze the following university past-paper text strictly for study organization (do not predict future exams).
Subject: ${subjectName} (${subjectCode})
Paper Title: ${paperTitle}

Extract each distinct exam question (or meaningful sub-question) and return ONLY a valid JSON array (no markdown fences, no commentary) where each item has:
- "questionText": string (clean question wording)
- "topic": string (concise canonical syllabus topic, 2-5 words, consistent across similar questions)
- "difficulty": "Easy" | "Medium" | "Hard"
- "marksEstimate": integer (use explicit marks from the paper if shown, otherwise a sensible university exam estimate between 2 and 20)

Past-paper text:
"""
${rawText}
"""`;

  const response = await ai.models.generateContent({
    model: modelVersion,
    contents: prompt,
    config: {
      temperature: 0.2,
      responseMimeType: "application/json",
    },
  });

  const parsed = parseJsonResponse(response.text);
  if (!Array.isArray(parsed)) {
    throw new Error("AI response was not a valid list of extracted questions.");
  }

  const extractedQuestions = parsed
    .filter((item) => item && typeof item.questionText === "string" && item.questionText.trim())
    .map((item) => ({
      questionText: item.questionText.trim(),
      topic:
        typeof item.topic === "string" && item.topic.trim()
          ? item.topic.trim()
          : "General",
      difficulty: normalizeDifficulty(item.difficulty),
      marksEstimate:
        Number.isFinite(Number(item.marksEstimate)) && Number(item.marksEstimate) >= 0
          ? Math.round(Number(item.marksEstimate))
          : 5,
    }));

  return { extractedQuestions, modelVersion };
}

/**
 * Generates an original study practice set with marking guides targeting selected syllabus topics.
 */
export async function generatePracticeQuestions({
  subjectName,
  subjectCode,
  targetTopics,
  sampleQuestions = [],
  questionCount = 5,
}) {
  const ai = getAIClient();
  const modelVersion = getAIModelName();

  const sampleContext =
    sampleQuestions.length > 0
      ? `\nReference style from previously analyzed past papers (create original study questions, do NOT claim to predict exams):\n${sampleQuestions
          .slice(0, 8)
          .map((q, idx) => `${idx + 1}. [${q.topic}] (${q.difficulty}) ${q.questionText}`)
          .join("\n")}`
      : "";

  const prompt = `You are Taleem, an academic study-prep tutor for university students.
Create ${questionCount} original, university-level practice questions to help a student revise the following topics for ${subjectName} (${subjectCode}):
Target Topics: ${targetTopics.join(", ")}
${sampleContext}

Return ONLY a valid JSON array (no markdown fences, no commentary) of ${questionCount} objects with:
- "question": string (clear, exam-style practice question)
- "topic": string (one of the target topics)
- "difficulty": "Easy" | "Medium" | "Hard"
- "markingGuide": array of 3 to 5 concise bullet strings describing key points an examiner awards marks for.`;

  const response = await ai.models.generateContent({
    model: modelVersion,
    contents: prompt,
    config: {
      temperature: 0.5,
      responseMimeType: "application/json",
    },
  });

  const parsed = parseJsonResponse(response.text);
  if (!Array.isArray(parsed)) {
    throw new Error("AI response was not a valid list of practice questions.");
  }

  const questions = parsed
    .filter((item) => item && typeof item.question === "string" && item.question.trim())
    .map((item) => ({
      question: item.question.trim(),
      topic:
        typeof item.topic === "string" && item.topic.trim()
          ? item.topic.trim()
          : targetTopics[0],
      difficulty: normalizeDifficulty(item.difficulty),
      markingGuide: Array.isArray(item.markingGuide)
        ? item.markingGuide
            .map((point) => String(point || "").trim())
            .filter(Boolean)
        : [],
    }));

  return { questions, modelVersion };
}
