import { GoogleGenAI } from "@google/genai";

export const DEFAULT_AI_MODEL = "gemini-2.5-flash";
export const FALLBACK_AI_MODEL = "gemini-2.5-flash-lite";

const MAX_RETRIES = 2;
const RETRY_BASE_DELAY_MS = 1000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getAIClient() {
  const apiKey = (process.env.AI_API_KEY || "").trim();
  if (!apiKey) {
    const error = new Error(
      "AI_API_KEY is not configured. Add your Gemini API key in .env.local or Vercel environment variables."
    );
    error.code = "AI_API_KEY_MISSING";
    throw error;
  }
  return new GoogleGenAI({ apiKey });
}

export function getAIModelName() {
  return (process.env.AI_MODEL || "").trim() || DEFAULT_AI_MODEL;
}

function extractErrorDetails(error) {
  const rawMessage = String(error?.message || "");
  let parsed = null;

  const trimmed = rawMessage.trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      parsed = null;
    }
  } else {
    const jsonMatch = rawMessage.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        parsed = JSON.parse(jsonMatch[0]);
      } catch {
        parsed = null;
      }
    }
  }

  const rawCode = error?.status ?? error?.statusCode ?? parsed?.error?.code;
  const statusCode = Number.isFinite(Number(rawCode)) ? Number(rawCode) : null;
  const apiStatus = String(
    parsed?.error?.status || (typeof error?.code === "string" ? error.code : "")
  ).toUpperCase();
  const apiMessage = String(parsed?.error?.message || rawMessage || "").trim();

  return { statusCode, apiStatus, apiMessage, rawMessage };
}

export function isHighDemandError(error) {
  const { statusCode, apiStatus, apiMessage, rawMessage } =
    extractErrorDetails(error);

  if (statusCode === 503 || apiStatus === "UNAVAILABLE") {
    return true;
  }

  const combined = `${apiMessage} ${rawMessage}`;
  return /\b(503|unavailable|overloaded|high demand|temporarily unavailable|service unavailable|currently experiencing high demand)\b/i.test(
    combined
  );
}

export function isInvalidApiKeyError(error) {
  const { statusCode, apiStatus, apiMessage, rawMessage } =
    extractErrorDetails(error);
  const combined = `${apiMessage} ${rawMessage} ${apiStatus}`;

  if (error?.code === "AI_API_KEY_MISSING") {
    return false;
  }

  if (
    /\b(API_KEY_INVALID|API_KEY_EXPIRED|API_KEY_SERVICE_BLOCKED|api key not valid|invalid api key|invalid_api_key)\b/i.test(
      combined
    )
  ) {
    return true;
  }

  if (statusCode === 401 || apiStatus === "UNAUTHENTICATED") {
    return true;
  }

  if (
    (statusCode === 400 || statusCode === 403) &&
    /\b(api[_\s-]?key|permission[_\s-]?denied|credentials|unauthorized)\b/i.test(
      combined
    )
  ) {
    return true;
  }

  return false;
}

export function formatAIErrorResponse(error, actionLabel = "complete request") {
  const { statusCode, apiStatus, apiMessage } = extractErrorDetails(error);

  if (error?.code === "AI_API_KEY_MISSING") {
    return {
      status: 500,
      code: "AI_API_KEY_MISSING",
      message:
        "AI_API_KEY is not configured. Add your Gemini API key in .env.local or Vercel environment variables.",
    };
  }

  if (isHighDemandError(error)) {
    return {
      status: 503,
      code: "AI_SERVICE_UNAVAILABLE",
      message:
        "Gemini is temporarily busy due to high demand (503). Please wait a few seconds and try again — your API key is fine.",
    };
  }

  if (isInvalidApiKeyError(error)) {
    return {
      status: 500,
      code: "AI_API_KEY_INVALID",
      message:
        "The configured Gemini API key is invalid, expired, or lacks permission. Please verify AI_API_KEY in .env.local or Vercel environment variables.",
    };
  }

  if (
    statusCode === 429 ||
    apiStatus === "RESOURCE_EXHAUSTED" ||
    /\b(rate limit|quota exceeded|too many requests|resource_exhausted)\b/i.test(
      apiMessage
    )
  ) {
    return {
      status: 429,
      code: "AI_RATE_LIMITED",
      message:
        "Gemini API rate limit or quota has been reached. Please wait a moment and try again, or check your Google AI usage quota.",
    };
  }

  if (
    statusCode === 404 ||
    apiStatus === "NOT_FOUND" ||
    /\b(no longer available|not found|not supported for generateContent)\b/i.test(
      apiMessage
    )
  ) {
    return {
      status: 502,
      code: "AI_MODEL_UNAVAILABLE",
      message: apiMessage
        ? `The configured Gemini model is unavailable: ${apiMessage}`
        : "The configured Gemini model is unavailable. Please update AI_MODEL in your environment variables.",
    };
  }

  if (error?.code === "AI_INVALID_RESPONSE" || error instanceof SyntaxError) {
    return {
      status: 502,
      code: "AI_INVALID_RESPONSE",
      message:
        "Gemini returned an unexpected response format. Please try again.",
    };
  }

  return {
    status: 500,
    code: "AI_REQUEST_FAILED",
    message: `Failed to ${actionLabel}. Please try again shortly.`,
  };
}

async function generateWithResilience(ai, { contents, config }) {
  const primaryModel = getAIModelName();
  let lastError = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model: primaryModel,
        contents,
        config,
      });
      return { response, modelVersion: primaryModel };
    } catch (error) {
      lastError = error;

      if (!isHighDemandError(error)) {
        throw error;
      }

      if (attempt < MAX_RETRIES) {
        const delayMs = RETRY_BASE_DELAY_MS * (attempt + 1);
        console.warn(
          `[lib/ai] ${primaryModel} returned 503/high-demand (attempt ${attempt + 1}/${MAX_RETRIES + 1}). Retrying in ${delayMs}ms...`
        );
        await sleep(delayMs);
      }
    }
  }

  if (primaryModel !== FALLBACK_AI_MODEL) {
    console.warn(
      `[lib/ai] ${primaryModel} is still busy after ${MAX_RETRIES + 1} attempts. Falling back to ${FALLBACK_AI_MODEL}...`
    );
    const response = await ai.models.generateContent({
      model: FALLBACK_AI_MODEL,
      contents,
      config,
    });
    return { response, modelVersion: FALLBACK_AI_MODEL };
  }

  throw lastError;
}

function parseJsonResponse(raw) {
  const cleaned = String(raw || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch (error) {
    error.code = "AI_INVALID_RESPONSE";
    throw error;
  }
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

  const { response, modelVersion } = await generateWithResilience(ai, {
    contents: prompt,
    config: {
      temperature: 0.2,
      responseMimeType: "application/json",
    },
  });

  const parsed = parseJsonResponse(response.text);
  if (!Array.isArray(parsed)) {
    const error = new Error(
      "AI response was not a valid list of extracted questions."
    );
    error.code = "AI_INVALID_RESPONSE";
    throw error;
  }

  const extractedQuestions = parsed
    .filter(
      (item) =>
        item && typeof item.questionText === "string" && item.questionText.trim()
    )
    .map((item) => ({
      questionText: item.questionText.trim(),
      topic:
        typeof item.topic === "string" && item.topic.trim()
          ? item.topic.trim()
          : "General",
      difficulty: normalizeDifficulty(item.difficulty),
      marksEstimate:
        Number.isFinite(Number(item.marksEstimate)) &&
        Number(item.marksEstimate) >= 0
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

  const sampleContext =
    sampleQuestions.length > 0
      ? `\nReference style from previously analyzed past papers (create original study questions, do NOT claim to predict exams):\n${sampleQuestions
          .slice(0, 8)
          .map(
            (q, idx) =>
              `${idx + 1}. [${q.topic}] (${q.difficulty}) ${q.questionText}`
          )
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

  const { response, modelVersion } = await generateWithResilience(ai, {
    contents: prompt,
    config: {
      temperature: 0.5,
      responseMimeType: "application/json",
    },
  });

  const parsed = parseJsonResponse(response.text);
  if (!Array.isArray(parsed)) {
    const error = new Error(
      "AI response was not a valid list of practice questions."
    );
    error.code = "AI_INVALID_RESPONSE";
    throw error;
  }

  const questions = parsed
    .filter(
      (item) => item && typeof item.question === "string" && item.question.trim()
    )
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
