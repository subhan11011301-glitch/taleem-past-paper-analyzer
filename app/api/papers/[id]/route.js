import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import { getAuthSession } from "@/lib/auth";
import Paper from "@/models/Paper";
import { paperFeedbackSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function PATCH(request, context) {
  try {
    const session = await getAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid paper ID." }, { status: 400 });
    }

    const body = await request.json().catch(() => null);
    const parsed = paperFeedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "feedbackAccurate must be a boolean." },
        { status: 400 }
      );
    }

    await connectDB();

    const paper = await Paper.findById(id);
    if (!paper) {
      return NextResponse.json({ error: "Paper not found." }, { status: 404 });
    }

    if (paper.userId.toString() !== session.user.id) {
      return NextResponse.json(
        { error: "Forbidden: You do not own this paper." },
        { status: 403 }
      );
    }

    paper.feedbackAccurate = parsed.data.feedbackAccurate;
    await paper.save();

    return NextResponse.json(
      { id: paper._id.toString(), feedbackAccurate: paper.feedbackAccurate },
      { status: 200 }
    );
  } catch (error) {
    console.error("[PATCH /api/papers/[id]] Error:", error);
    return NextResponse.json(
      { error: "Failed to update feedback." },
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
      return NextResponse.json({ error: "Invalid paper ID." }, { status: 400 });
    }

    await connectDB();

    const paper = await Paper.findById(id);
    if (!paper) {
      return NextResponse.json({ error: "Paper not found." }, { status: 404 });
    }

    if (paper.userId.toString() !== session.user.id) {
      return NextResponse.json(
        { error: "Forbidden: You cannot delete another user's paper." },
        { status: 403 }
      );
    }

    await Paper.deleteOne({ _id: paper._id, userId: session.user.id });

    return NextResponse.json(
      { message: "Paper deleted successfully.", id },
      { status: 200 }
    );
  } catch (error) {
    console.error("[DELETE /api/papers/[id]] Error:", error);
    return NextResponse.json(
      { error: "Failed to delete paper." },
      { status: 500 }
    );
  }
}
