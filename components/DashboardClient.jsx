"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Plus,
  BookOpen,
  FileText,
  Sparkles,
  Trash2,
  ArrowRight,
  X,
  Loader2,
  AlertCircle,
  Search,
  ShieldCheck,
  GraduationCap,
} from "lucide-react";

export default function DashboardClient({ user }) {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const loadSubjects = useCallback(async () => {
    try {
      setError("");
      setLoading(true);
      const response = await fetch("/api/subjects", { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "Failed to load subjects.");
      }
      setSubjects(data.subjects || []);
    } catch (err) {
      setError(err.message || "Failed to load subjects.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    setFormError("");

    if (name.trim().length < 2 || code.trim().length < 2) {
      setFormError("Please enter both a subject name and a course code.");
      return;
    }

    try {
      setCreating(true);
      const response = await fetch("/api/subjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          code: code.trim().toUpperCase(),
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setFormError(data.error || "Could not create subject.");
        setCreating(false);
        return;
      }

      setSubjects((prev) => [data.subject, ...prev]);
      setName("");
      setCode("");
      setModalOpen(false);
    } catch {
      setFormError("Network error while creating subject.");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteSubject = async (subject) => {
    const confirmed = window.confirm(
      `Delete "${subject.name}" (${subject.code}) along with all its analyzed papers and practice sets?`
    );
    if (!confirmed) return;

    try {
      setDeletingId(subject.id);
      setError("");
      const response = await fetch(`/api/subjects/${subject.id}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete subject.");
      }
      setSubjects((prev) => prev.filter((item) => item.id !== subject.id));
    } catch (err) {
      setError(err.message || "Failed to delete subject.");
    } finally {
      setDeletingId(null);
    }
  };

  const filteredSubjects = subjects.filter((s) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
    );
  });

  const totalPapers = subjects.reduce((sum, s) => sum + (s.papersCount || 0), 0);
  const totalQuestions = subjects.reduce(
    (sum, s) => sum + (s.questionsCount || 0),
    0
  );
  const totalPracticeSets = subjects.reduce(
    (sum, s) => sum + (s.practiceSetsCount || 0),
    0
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">
                    {user?.name || "Student"}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {user?.email}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                <span className="font-medium text-slate-600">Account Role</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold uppercase tracking-wide ${
                    user?.role === "admin"
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {user?.role || "user"}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setFormError("");
                  setModalOpen(true);
                }}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Add Subject
              </button>

              {user?.role === "admin" && (
                <Link
                  href="/admin"
                  className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Open Admin Panel
                </Link>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Study Prep Reminder
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Taleem extracts syllabus topics and generates practice questions
                for revision only. It does not predict or leak exams.
              </p>
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="min-w-0 lg:col-span-9">
          {/* Header Row */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Your Subjects
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Organize university courses, analyze past papers, and generate
                targeted practice sets.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setFormError("");
                setModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              <Plus className="h-4 w-4" />
              New Subject
            </button>
          </div>

          {/* Summary Stat Cards */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium text-slate-500">Subjects</p>
              <p className="mt-1.5 text-2xl font-bold text-slate-900">
                {subjects.length}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium text-slate-500">
                Papers Analyzed
              </p>
              <p className="mt-1.5 text-2xl font-bold text-indigo-600">
                {totalPapers}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium text-slate-500">
                Questions Tagged
              </p>
              <p className="mt-1.5 text-2xl font-bold text-slate-900">
                {totalQuestions}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium text-slate-500">
                Practice Sets
              </p>
              <p className="mt-1.5 text-2xl font-bold text-slate-900">
                {totalPracticeSets}
              </p>
            </div>
          </div>

          {/* Search bar */}
          {subjects.length > 0 && (
            <div className="mt-6 relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter subjects by name or course code..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Subjects Grid */}
          <div className="mt-6">
            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <div className="h-5 w-20 rounded bg-slate-200" />
                    <div className="mt-3 h-6 w-3/4 rounded bg-slate-200" />
                    <div className="mt-6 h-4 w-1/2 rounded bg-slate-100" />
                  </div>
                ))}
              </div>
            ) : filteredSubjects.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <BookOpen className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-base font-bold text-slate-900">
                  {subjects.length === 0
                    ? "No subjects yet"
                    : "No matching subjects"}
                </h2>
                <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-600">
                  {subjects.length === 0
                    ? "Create your first university course to start analyzing past papers and tracking recurring topics."
                    : "Try searching with a different subject name or course code."}
                </p>
                {subjects.length === 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setFormError("");
                      setModalOpen(true);
                    }}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                  >
                    <Plus className="h-4 w-4" />
                    Create Your First Subject
                  </button>
                )}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {filteredSubjects.map((subject) => (
                  <div
                    key={subject.id}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <span className="inline-flex items-center rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold tracking-wide text-indigo-700">
                          {subject.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteSubject(subject)}
                          disabled={deletingId === subject.id}
                          title="Delete subject"
                          aria-label={`Delete ${subject.name}`}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                        >
                          {deletingId === subject.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </div>

                      <h3 className="mt-3 text-lg font-bold text-slate-900">
                        {subject.name}
                      </h3>

                      <div className="mt-4 flex flex-wrap gap-3 text-xs font-medium text-slate-600">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1">
                          <FileText className="h-3.5 w-3.5 text-indigo-500" />
                          {subject.papersCount}{" "}
                          {subject.papersCount === 1 ? "Paper" : "Papers"}
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1">
                          <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                          {subject.practiceSetsCount} Practice{" "}
                          {subject.practiceSetsCount === 1 ? "Set" : "Sets"}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <Link
                        href={`/dashboard/subjects/${subject.id}`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 transition group-hover:text-indigo-700"
                      >
                        <span>Open Paper Analyzer</span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Create Subject Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-subject-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2
                id="create-subject-title"
                className="text-lg font-bold text-slate-900"
              >
                Add New Subject
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-1 text-sm text-slate-600">
              Create a course workspace to upload and analyze past papers.
            </p>

            {formError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubject} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="subject-name"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Subject Name
                </label>
                <input
                  id="subject-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Operating Systems"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="subject-code"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Course Code
                </label>
                <input
                  id="subject-code"
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="e.g., CS-301"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm uppercase text-slate-900 placeholder:normal-case placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
                >
                  {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{creating ? "Creating..." : "Create Subject"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
