import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import { getAuthSession } from "@/lib/auth";
import Subject from "@/models/Subject";
import Paper from "@/models/Paper";
import PracticeSet from "@/models/PracticeSet";
import { practiceSetSchema } from "@/lib/validators";
import { generatePracticeQuestions } from "@/lib/ai";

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

    const parsed = practiceSetSchema.safeParse(body);
    if (!parsed.success) {
      const firstError =
        parsed.error.issues[0]?.message || "Invalid practice set options.";
      return NextResponse.json(
        { error: firstError, details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { subjectId, targetTopics, questionCount } = parsed.data;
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

    const recentPapers = await Paper.find({
      subjectId: subject._id,
      userId: session.user.id,
    })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    const sampleQuestions = recentPapers.flatMap(
      (paper) => paper.extractedQuestions || []
    );

    const { questions } = await generatePracticeQuestions({
      subjectName: subject.name,
      subjectCode: subject.code,
      targetTopics,
      sampleQuestions,
      questionCount,
    });

    const practiceSet = await PracticeSet.create({
      userId: session.user.id,
      subjectId: subject._id,
      targetTopics,
      questions,
    });

    return NextResponse.json(
      {
        practiceSet: {
          id: practiceSet._id.toString(),
          subjectId: practiceSet.subjectId.toString(),
          targetTopics: practiceSet.targetTopics,
          questions: practiceSet.questions,
          createdAt: practiceSet.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/practice-sets] Error:", error);
    const message =
      error?.message?.includes("AI_API_KEY")
        ? error.message
        : "Failed to generate practice set. Check your AI API key and try again.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
