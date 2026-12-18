import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { getAuthSession } from "@/lib/auth";
import User from "@/models/User";
import Subject from "@/models/Subject";
import Paper from "@/models/Paper";
import PracticeSet from "@/models/PracticeSet";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getAuthSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (session.user.role !== "admin") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required." },
        { status: 403 }
      );
    }

    await connectDB();

    const [
      totalUsers,
      totalPapersAnalyzed,
      totalPracticeSets,
      totalSubjects,
      users,
    ] = await Promise.all([
      User.countDocuments(),
      Paper.countDocuments(),
      PracticeSet.countDocuments(),
      Subject.countDocuments(),
      User.find({})
        .select("name email role provider createdAt")
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    return NextResponse.json(
      {
        stats: {
          totalUsers,
          totalPapersAnalyzed,
          totalPracticeSets,
          totalSubjects,
        },
        users: users.map((u) => ({
          id: u._id.toString(),
          name: u.name,
          email: u.email,
          role: u.role,
          provider: u.provider,
          createdAt: u.createdAt,
        })),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[GET /api/admin/overview] Error:", error);
    return NextResponse.json(
      { error: "Failed to load admin overview." },
      { status: 500 }
    );
  }
}
