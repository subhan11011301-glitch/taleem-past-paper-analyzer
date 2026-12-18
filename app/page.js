import Link from "next/link";
import {
  GraduationCap,
  FileText,
  BarChart3,
  Sparkles,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  BookOpen,
} from "lucide-react";

const SAMPLE_TOPICS = [
  { topic: "Graph Traversal & Shortest Paths", share: 86, count: "14 Qs" },
  { topic: "Dynamic Programming & Memoization", share: 72, count: "11 Qs" },
  { topic: "Trees, Heaps & Balancing", share: 60, count: "9 Qs" },
  { topic: "Asymptotic Complexity Analysis", share: 45, count: "7 Qs" },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight text-slate-900">
                Taleem
              </span>
              <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
                Past-Paper Analyzer
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              <span>Get started</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-indigo-50/70 via-white to-slate-50">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  Built for University Exam Preparation
                </div>

                <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.1]">
                  Turn past papers into{" "}
                  <span className="text-indigo-600">focused revision plans</span>{" "}
                  in seconds.
                </h1>

                <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                  Taleem helps university students organize courses, extract
                  questions from past exam papers with AI, visualize recurring
                  syllabus topics, and generate original practice sets with
                  marking guides.
                </p>

                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link
                    href="/register"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                  >
                    Create Free Account
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-slate-900"
                  >
                    Sign in to Workspace
                  </Link>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-indigo-600" />
                    Google &amp; Email Sign-In
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-indigo-600" />
                    Topic Frequency Analytics
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-indigo-600" />
                    Marking-Guide Practice Sets
                  </span>
                </div>
              </div>

              {/* 10-second Visual Preview */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-lg shadow-slate-200/60 sm:p-6">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <div>
                      <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                        CS-201
                      </span>
                      <h2 className="mt-1 text-base font-bold text-slate-900">
                        Data Structures &amp; Algorithms
                      </h2>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      4 Papers Analyzed
                    </span>
                  </div>

                  <div className="mt-4 space-y-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Recurring Syllabus Topics
                    </p>
                    {SAMPLE_TOPICS.map((item) => (
                      <div key={item.topic}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-700">
                            {item.topic}
                          </span>
                          <span className="font-semibold text-slate-500">
                            {item.count}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-indigo-600"
                            style={{ width: `${item.share}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-indigo-900">
                      <span>Generated Practice Question</span>
                      <span className="rounded bg-white px-2 py-0.5 text-[11px] text-indigo-700">
                        Medium · 10 Marks
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                      Compare Dijkstra&apos;s algorithm and Bellman-Ford on graphs
                      with negative edge weights, including time complexity and a
                      step-by-step trace.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How Taleem Works in 10 Seconds */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              How it works
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              From scattered past papers to structured revision in 3 steps
            </h2>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <BookOpen className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">
                1. Organize Your Subjects
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Create dedicated workspaces for each university course with its
                course code so all past papers and revision notes stay tidy.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <FileText className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">
                2. Extract &amp; Tag Questions
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Paste past-paper text and let Gemini AI break down every
                question by syllabus topic, difficulty level, and estimated
                marks.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:col-span-2 lg:col-span-1">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <BarChart3 className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">
                3. Spot Patterns &amp; Practice
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Inspect interactive topic-frequency charts and generate fresh
                practice questions paired with concise examiner marking guides.
              </p>
            </div>
          </div>
        </section>

        {/* Academic Integrity & Study-Prep Disclaimer */}
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5 sm:p-6">
            <div className="flex items-start gap-3.5">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wide text-amber-900">
                  Study Preparation Disclaimer
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-amber-900/90">
                  Taleem analyzes historical past papers{" "}
                  <strong>strictly for personal study preparation</strong>,
                  syllabus coverage tracking, and self-testing. It does{" "}
                  <strong>not</strong> predict upcoming exam questions,
                  guarantee exam coverage, or leak confidential examination
                  materials. Always follow your university&apos;s academic
                  integrity guidelines and study your complete official syllabus.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-center text-xs text-slate-500 sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <p className="font-medium text-slate-700">
            © {new Date().getFullYear()} Taleem — Past-Paper Analyzer
          </p>
          <p>
            For structured university study preparation only. Does not predict
            or leak exams.
          </p>
        </div>
      </footer>
    </div>
  );
}
