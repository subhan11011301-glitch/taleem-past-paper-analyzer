import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import { getAuthSession } from "@/lib/auth";
import Subject from "@/models/Subject";
import Paper from "@/models/Paper";
import PracticeSet from "@/models/PracticeSet";
import { subjectSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!mongoose.Types.ObjectId.isValid(session.user.id)) {
      return NextResponse.json({ error: "Invalid user session." }, { status: 401 });
    }

    await connectDB();

    const userObjectId = new mongoose.Types.ObjectId(session.user.id);

    const [subjects, paperCounts, practiceCounts] = await Promise.all([
      Subject.find({ userId: userObjectId }).sort({ createdAt: -1 }).lean(),
      Paper.aggregate([
        { $match: { userId: userObjectId } },
        {
          $group: {
            _id: "$subjectId",
            count: { $sum: 1 },
            questionCount: { $sum: { $size: "$extractedQuestions" } },
          },
        },
      ]),
      PracticeSet.aggregate([
        { $match: { userId: userObjectId } },
        { $group: { _id: "$subjectId", count: { $sum: 1 } } },
      ]),
    ]);

    const paperMap = new Map(
      paperCounts.map((row) => [
        row._id.toString(),
        { papersCount: row.count, questionsCount: row.questionCount },
      ])
    );
    const practiceMap = new Map(
      practiceCounts.map((row) => [row._id.toString(), row.count])
    );

    const formatted = subjects.map((subject) => {
      const id = subject._id.toString();
      const paperStats = paperMap.get(id) || {
        papersCount: 0,
        questionsCount: 0,
      };
      return {
        id,
        name: subject.name,
        code: subject.code,
        createdAt: subject.createdAt,
        papersCount: paperStats.papersCount,
        questionsCount: paperStats.questionsCount,
        practiceSetsCount: practiceMap.get(id) || 0,
      };
    });

    return NextResponse.json({ subjects: formatted }, { status: 200 });
  } catch (error) {
    console.error("[GET /api/subjects] Error:", error);
    return NextResponse.json(
      { error: "Failed to load subjects." },
      { status: 500 }
    );
  }
}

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

    const parsed = subjectSchema.safeParse(body);
    if (!parsed.success) {
      const firstError =
        parsed.error.issues[0]?.message || "Invalid subject details.";
      return NextResponse.json(
        { error: firstError, details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    await connectDB();

    const { name, code } = parsed.data;

    const duplicate = await Subject.findOne({
      userId: session.user.id,
      code,
    });
    if (duplicate) {
      return NextResponse.json(
        { error: `You already have a subject with course code ${code}.` },
        { status: 409 }
      );
    }

    const created = await Subject.create({
      userId: session.user.id,
      name,
      code,
    });

    return NextResponse.json(
      {
        subject: {
          id: created._id.toString(),
          name: created.name,
          code: created.code,
          createdAt: created.createdAt,
          papersCount: 0,
          questionsCount: 0,
          practiceSetsCount: 0,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/subjects] Error:", error);
    return NextResponse.json(
      { error: "Failed to create subject." },
      { status: 500 }
    );
  }
}
