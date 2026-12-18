import { z } from "zod";

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be under 100 characters"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be under 72 characters"),
});

export const subjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Subject name must be at least 2 characters")
    .max(120, "Subject name must be under 120 characters"),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "Course code must be at least 2 characters")
    .max(24, "Course code must be under 24 characters"),
});

export const analyzePaperSchema = z.object({
  subjectId: z.string().min(1, "Subject ID is required"),
  title: z
    .string()
    .trim()
    .min(2, "Paper title must be at least 2 characters")
    .max(160, "Paper title must be under 160 characters"),
  rawText: z
    .string()
    .trim()
    .min(20, "Please paste at least 20 characters of past-paper text")
    .max(30000, "Past-paper text must be under 30,000 characters"),
});

export const paperFeedbackSchema = z.object({
  feedbackAccurate: z.boolean(),
});

export const practiceSetSchema = z.object({
  subjectId: z.string().min(1, "Subject ID is required"),
  targetTopics: z
    .array(z.string().trim().min(1))
    .min(1, "Select at least one target topic")
    .max(8, "Select at most 8 topics at once"),
  questionCount: z.number().int().min(3).max(10).optional().default(5),
});
