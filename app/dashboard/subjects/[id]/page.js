import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import SubjectWorkspace from "@/components/SubjectWorkspace";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Subject Analyzer — Taleem",
};

export default async function SubjectDetailPage({ params }) {
  const session = await getAuthSession();

  if (!session?.user) {
    redirect("/login");
  }

  const { id } = await params;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={session.user} />
      <SubjectWorkspace subjectId={id} />
    </div>
  );
}
