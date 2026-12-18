import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import { getAuthSession } from "@/lib/auth";
import Subject from "@/models/Subject";
import Paper from "@/models/Paper";
import PracticeSet from "@/models/PracticeSet";

export const dynamic = "force-dynamic";

export async function GET(_request, context) {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid subject ID." }, { status: 400 });
    }

    await connectDB();

    const subject = await Subject.findById(id).lean();
    if (!subject) {
      return NextResponse.json({ error: "Subject not found." }, { status: 404 });
    }

    if (subject.userId.toString() !== session.user.id) {
      return NextResponse.json(
        { error: "Forbidden: You do not own this subject." },
        { status: 403 }
      );
    }

    const [papers, practiceSets] = await Promise.all([
      Paper.find({ subjectId: id, userId: session.user.id })
        .sort({ createdAt: -1 })
        .lean(),
      PracticeSet.find({ subjectId: id, userId: session.user.id })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    return NextResponse.json(
      {
        subject: {
          id: subject._id.toString(),
          name: subject.name,
          code: subject.code,
          createdAt: subject.createdAt,
        },
        papers: papers.map((p) => ({
          id: p._id.toString(),
          title: p.title,
          rawText: p.rawText,
          extractedQuestions: p.extractedQuestions || [],
          modelVersion: p.modelVersion,
          feedbackAccurate: p.feedbackAccurate,
          createdAt: p.createdAt,
        })),
        practiceSets: practiceSets.map((set) => ({
          id: set._id.toString(),
          targetTopics: set.targetTopics || [],
          questions: set.questions || [],
          createdAt: set.createdAt,
        })),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[GET /api/subjects/[id]] Error:", error);
    return NextResponse.json(
      { error: "Failed to load subject details." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, context) {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid subject ID." }, { status: 400 });
    }

    await connectDB();

    const subject = await Subject.findById(id);
    if (!subject) {
      return NextResponse.json({ error: "Subject not found." }, { status: 404 });
    }

    if (subject.userId.toString() !== session.user.id) {
      return NextResponse.json(
        { error: "Forbidden: You cannot delete another user's subject." },
        { status: 403 }
      );
    }

    await Promise.all([
      Paper.deleteMany({ subjectId: subject._id, userId: session.user.id }),
      PracticeSet.deleteMany({
        subjectId: subject._id,
        userId: session.user.id,
      }),
      Subject.deleteOne({ _id: subject._id, userId: session.user.id }),
    ]);

    return NextResponse.json(
      { message: "Subject deleted successfully.", id },
      { status: 200 }
    );
  } catch (error) {
    console.error("[DELETE /api/subjects/[id]] Error:", error);
    return NextResponse.json(
      { error: "Failed to delete subject." },
      { status: 500 }
    );
  }
}
