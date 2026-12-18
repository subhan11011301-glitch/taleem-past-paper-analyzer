import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import { getAuthSession } from "@/lib/auth";
import PracticeSet from "@/models/PracticeSet";

export const dynamic = "force-dynamic";

export async function DELETE(_request, context) {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid practice set ID." },
        { status: 400 }
      );
    }

    await connectDB();

    const practiceSet = await PracticeSet.findById(id);
    if (!practiceSet) {
      return NextResponse.json(
        { error: "Practice set not found." },
        { status: 404 }
      );
    }

    if (practiceSet.userId.toString() !== session.user.id) {
      return NextResponse.json(
        { error: "Forbidden: You cannot delete another user's practice set." },
        { status: 403 }
      );
    }

    await PracticeSet.deleteOne({
      _id: practiceSet._id,
      userId: session.user.id,
    });

    return NextResponse.json(
      { message: "Practice set deleted successfully.", id },
      { status: 200 }
    );
  } catch (error) {
    console.error("[DELETE /api/practice-sets/[id]] Error:", error);
    return NextResponse.json(
      { error: "Failed to delete practice set." },
      { status: 500 }
    );
  }
}
