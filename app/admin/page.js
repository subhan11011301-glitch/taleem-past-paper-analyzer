import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import AdminClient from "@/components/AdminClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Panel — Taleem",
};

export default async function AdminPage() {
  const session = await getAuthSession();

  if (!session?.user) {
    redirect("/login");
  }

  if (session.user.role !== "admin") {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={session.user} />
      <AdminClient />
    </div>
  );
}
