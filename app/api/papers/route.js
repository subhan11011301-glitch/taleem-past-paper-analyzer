import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import { getAuthSession } from "@/lib/auth";
import Subject from "@/models/Subject";
import Paper from "@/models/Paper";
import { analyzePaperSchema } from "@/lib/validators";
import { extractQuestionsFromPaper } from "@/lib/ai";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { error: "Invalid JSON payload." },
        { status: 400 }
      );
    }

    const parsed = analyzePaperSchema.safeParse(body);
    if (!parsed.success) {
      const firstError =
        parsed.error.issues[0]?.message || "Invalid past-paper input.";
      return NextResponse.json(
        { error: firstError, details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { subjectId, title, rawText } = parsed.data;
    if (!mongoose.Types.ObjectId.isValid(subjectId)) {
      return NextResponse.json({ error: "Invalid subject ID." }, { status: 400 });
    }

    await connectDB();

    const subject = await Subject.findById(subjectId).lean();
    if (!subject) {
      return NextResponse.json({ error: "Subject not found." }, { status: 404 });
    }

    if (subject.userId.toString() !== session.user.id) {
      return NextResponse.json(
        { error: "Forbidden: You do not own this subject." },
        { status: 403 }
      );
    }

    const { extractedQuestions, modelVersion } = await extractQuestionsFromPaper(
      {
        subjectName: subject.name,
        subjectCode: subject.code,
        paperTitle: title,
        rawText,
      }
    );

    const paper = await Paper.create({
      userId: session.user.id,
      subjectId: subject._id,
      title,
      rawText,
      extractedQuestions,
      modelVersion,
      feedbackAccurate: null,
    });

    return NextResponse.json(
      {
        paper: {
          id: paper._id.toString(),
          subjectId: paper.subjectId.toString(),
          title: paper.title,
          rawText: paper.rawText,
          extractedQuestions: paper.extractedQuestions,
          modelVersion: paper.modelVersion,
          feedbackAccurate: paper.feedbackAccurate,
          createdAt: paper.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/papers] Error:", error);
    const message =
      error?.message?.includes("AI_API_KEY")
        ? error.message
        : "Failed to analyze past paper. Check your AI API key and try again.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
