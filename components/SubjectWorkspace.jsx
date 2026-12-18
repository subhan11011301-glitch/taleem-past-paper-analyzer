"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  BarChart3,
  Sparkles,
  Loader2,
  AlertCircle,
  ThumbsUp,
  ThumbsDown,
  Trash2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Plus,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const DIFFICULTY_COLORS = {
  Easy: "#10b981",
  Medium: "#6366f1",
  Hard: "#f43f5e",
};

function DifficultyBadge({ difficulty }) {
  const styles =
    difficulty === "Easy"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : difficulty === "Hard"
        ? "bg-rose-50 text-rose-700 border-rose-200"
        : "bg-indigo-50 text-indigo-700 border-indigo-200";

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${styles}`}
    >
      {difficulty || "Medium"}
    </span>
  );
}

export default function SubjectWorkspace({ subjectId }) {
  const [subject, setSubject] = useState(null);
  const [papers, setPapers] = useState([]);
  const [practiceSets, setPracticeSets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("papers");

  // Paper analysis form
  const [paperTitle, setPaperTitle] = useState("");
  const [rawText, setRawText] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [paperError, setPaperError] = useState("");

  // Practice set generation
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [customTopic, setCustomTopic] = useState("");
  const [questionCount, setQuestionCount] = useState(5);
  const [generating, setGenerating] = useState(false);
  const [practiceError, setPracticeError] = useState("");
  const [expandedGuides, setExpandedGuides] = useState({});

  const loadWorkspace = useCallback(async () => {
    try {
      setError("");
      setLoading(true);
      const response = await fetch(`/api/subjects/${subjectId}`, {
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "Failed to load subject workspace.");
      }
      setSubject(data.subject);
      setPapers(data.papers || []);
      setPracticeSets(data.practiceSets || []);
    } catch (err) {
      setError(err.message || "Failed to load subject workspace.");
    } finally {
      setLoading(false);
    }
  }, [subjectId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  // Aggregate topic and difficulty analytics across all analyzed papers
  const analytics = useMemo(() => {
    const topicMap = new Map();
    const diffMap = { Easy: 0, Medium: 0, Hard: 0 };
    let totalQuestions = 0;

    for (const paper of papers) {
      for (const q of paper.extractedQuestions || []) {
        totalQuestions += 1;
        const topic = q.topic || "General";
        const current = topicMap.get(topic) || {
          topic,
          questions: 0,
          totalMarks: 0,
        };
        current.questions += 1;
        current.totalMarks += Number(q.marksEstimate || 0);
        topicMap.set(topic, current);

        const diff = ["Easy", "Medium", "Hard"].includes(q.difficulty)
          ? q.difficulty
          : "Medium";
        diffMap[diff] += 1;
      }
    }

    const topicData = Array.from(topicMap.values())
      .sort((a, b) => b.questions - a.questions || b.totalMarks - a.totalMarks)
      .slice(0, 10);

    const difficultyData = Object.entries(diffMap)
      .filter(([, value]) => value > 0)
      .map(([name, value]) => ({ name, value }));

    const allTopics = Array.from(topicMap.keys());

    return { topicData, difficultyData, allTopics, totalQuestions };
  }, [papers]);

  const handleAnalyzePaper = async (e) => {
    e.preventDefault();
    setPaperError("");

    if (paperTitle.trim().length < 2) {
      setPaperError("Please provide a title (e.g., Fall 2024 Final Exam).");
      return;
    }

    if (rawText.trim().length < 20) {
      setPaperError("Please paste at least 20 characters of past-paper text.");
      return;
    }

    try {
      setAnalyzing(true);
      const response = await fetch("/api/papers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId,
          title: paperTitle.trim(),
          rawText: rawText.trim(),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setPaperError(data.error || "Failed to analyze past paper.");
        setAnalyzing(false);
        return;
      }

      setPapers((prev) => [data.paper, ...prev]);
      setPaperTitle("");
      setRawText("");
    } catch {
      setPaperError("Network error while analyzing paper.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFeedback = async (paperId, feedbackAccurate) => {
    try {
      const response = await fetch(`/api/papers/${paperId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedbackAccurate }),
      });
      if (!response.ok) return;
      setPapers((prev) =>
        prev.map((p) =>
          p.id === paperId ? { ...p, feedbackAccurate } : p
        )
      );
    } catch {
      // ignore transient feedback errors
    }
  };

  const handleDeletePaper = async (paperId) => {
    if (!window.confirm("Delete this analyzed past paper?")) return;
    try {
      const response = await fetch(`/api/papers/${paperId}`, {
        method: "DELETE",
      });
      if (!response.ok) return;
      setPapers((prev) => prev.filter((p) => p.id !== paperId));
    } catch {
      // ignore
    }
  };

  const toggleTopic = (topic) => {
    setSelectedTopics((prev) =>
      prev.includes(topic)
        ? prev.filter((t) => t !== topic)
        : prev.length < 8
          ? [...prev, topic]
          : prev
    );
  };

  const handleAddCustomTopic = () => {
    const cleaned = customTopic.trim();
    if (!cleaned) return;
    if (!selectedTopics.includes(cleaned) && selectedTopics.length < 8) {
      setSelectedTopics((prev) => [...prev, cleaned]);
    }
    setCustomTopic("");
  };

  const handleGeneratePractice = async (e) => {
    e.preventDefault();
    setPracticeError("");

    if (selectedTopics.length === 0) {
      setPracticeError("Select or add at least one topic to practice.");
      return;
    }

    try {
      setGenerating(true);
      const response = await fetch("/api/practice-sets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId,
          targetTopics: selectedTopics,
          questionCount,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setPracticeError(data.error || "Failed to generate practice set.");
        setGenerating(false);
        return;
      }

      setPracticeSets((prev) => [data.practiceSet, ...prev]);
    } catch {
      setPracticeError("Network error while generating practice set.");
    } finally {
      setGenerating(false);
    }
  };

  const handleDeletePracticeSet = async (setId) => {
    if (!window.confirm("Delete this practice set?")) return;
    try {
      const response = await fetch(`/api/practice-sets/${setId}`, {
        method: "DELETE",
      });
      if (!response.ok) return;
      setPracticeSets((prev) => prev.filter((s) => s.id !== setId));
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 text-center">
        <Loader2 className="mx-auto h-7 w-7 animate-spin text-indigo-600" />
        <p className="mt-3 text-sm text-slate-500">
          Loading subject workspace...
        </p>
      </div>
    );
  }

  if (error || !subject) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <AlertCircle className="mx-auto h-7 w-7 text-red-600" />
          <p className="mt-3 text-sm font-semibold text-red-800">
            {error || "Subject not found."}
          </p>
          <Link
            href="/dashboard"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Breadcrumb + Title */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-indigo-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Subjects
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
              {subject.code}
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {subject.name}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-slate-700">
            {papers.length} Papers
          </span>
          <span className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-slate-700">
            {analytics.totalQuestions} Questions
          </span>
          <span className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-slate-700">
            {practiceSets.length} Practice Sets
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex gap-2 overflow-x-auto border-b border-slate-200 pb-px">
        {[
          { id: "papers", label: "Past Papers", icon: FileText },
          { id: "analytics", label: "Topic Analytics", icon: BarChart3 },
          { id: "practice", label: "Practice Sets", icon: Sparkles },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                active
                  ? "border-indigo-600 text-indigo-600"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Past Papers Analyzer */}
      {activeTab === "papers" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <section className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold text-slate-900">
                Analyze a Past Paper
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Paste exam questions below. Gemini AI will extract topics,
                difficulty, and estimated marks for study planning.
              </p>

              {paperError && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{paperError}</span>
                </div>
              )}

              <form onSubmit={handleAnalyzePaper} className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="paper-title"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Paper Title / Term
                  </label>
                  <input
                    id="paper-title"
                    type="text"
                    required
                    value={paperTitle}
                    onChange={(e) => setPaperTitle(e.target.value)}
                    placeholder="e.g., Fall 2024 Final Exam"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="paper-text"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Past-Paper Questions Text
                  </label>
                  <textarea
                    id="paper-text"
                    rows={8}
                    required
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    placeholder="Paste questions from a past midterm or final paper..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={analyzing}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Analyzing with Gemini...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Analyze Past Paper
                    </>
                  )}
                </button>
              </form>
            </div>
          </section>

          <section className="space-y-4 lg:col-span-7">
            {papers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <FileText className="mx-auto h-8 w-8 text-slate-400" />
                <h3 className="mt-3 text-sm font-bold text-slate-900">
                  No papers analyzed yet
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Paste your first past paper on the left to extract topics and
                  unlock analytics.
                </p>
              </div>
            ) : (
              papers.map((paper) => (
                <article
                  key={paper.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        {paper.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {paper.extractedQuestions?.length || 0} extracted
                        questions · Model: {paper.modelVersion || "gemini"}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleFeedback(paper.id, true)}
                        title="Accurate extraction"
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition ${
                          paper.feedbackAccurate === true
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-slate-200 text-slate-500 hover:bg-slate-50"
                        }`}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                        Helpful
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFeedback(paper.id, false)}
                        title="Needs improvement"
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition ${
                          paper.feedbackAccurate === false
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : "border-slate-200 text-slate-500 hover:bg-slate-50"
                        }`}
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePaper(paper.id)}
                        title="Delete paper"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3">
                    {(paper.extractedQuestions || []).map((q, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-indigo-700 shadow-sm ring-1 ring-slate-200">
                            {q.topic}
                          </span>
                          <div className="flex items-center gap-2">
                            <DifficultyBadge difficulty={q.difficulty} />
                            <span className="text-xs font-semibold text-slate-500">
                              ~{q.marksEstimate} marks
                            </span>
                          </div>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-slate-800">
                          {q.questionText}
                        </p>
                      </div>
                    ))}
                  </div>
                </article>
              ))
            )}
          </section>
        </div>
      )}

      {/* TAB 2: Recharts Analytics */}
      {activeTab === "analytics" && (
        <div className="mt-6">
          {analytics.totalQuestions === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <BarChart3 className="mx-auto h-8 w-8 text-slate-400" />
              <h3 className="mt-3 text-sm font-bold text-slate-900">
                Analyze a paper to unlock charts
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Topic frequency and difficulty distributions will automatically
                appear once you analyze at least one past paper.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8">
                <h2 className="text-base font-bold text-slate-900">
                  Top Recurring Syllabus Topics
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Number of past-paper questions tagged per topic
                </p>
                <div className="mt-4 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={analytics.topicData}
                      margin={{ top: 10, right: 16, left: -10, bottom: 24 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="topic"
                        tick={{ fontSize: 11, fill: "#475569" }}
                        interval={0}
                        angle={-15}
                        textAnchor="end"
                        height={55}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: "#475569" }}
                      />
                      <Tooltip />
                      <Bar
                        dataKey="questions"
                        name="Questions"
                        fill="#4f46e5"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4">
                <h2 className="text-base font-bold text-slate-900">
                  Difficulty Breakdown
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Estimated question difficulty across analyzed papers
                </p>
                <div className="mt-4 h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.difficultyData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={48}
                        outerRadius={80}
                        paddingAngle={4}
                      >
                        {analytics.difficultyData.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={DIFFICULTY_COLORS[entry.name] || "#6366f1"}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 flex justify-center gap-4 text-xs font-medium text-slate-600">
                  {analytics.difficultyData.map((item) => (
                    <span key={item.name} className="inline-flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor:
                            DIFFICULTY_COLORS[item.name] || "#6366f1",
                        }}
                      />
                      {item.name}: {item.value}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Practice Sets */}
      {activeTab === "practice" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <section className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold text-slate-900">
                Generate Practice Set
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Pick topics from your analyzed papers or type custom topics to
                generate fresh revision questions with marking guides.
              </p>

              {practiceError && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{practiceError}</span>
                </div>
              )}

              <form onSubmit={handleGeneratePractice} className="mt-4 space-y-4">
                {analytics.allTopics.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-semibold text-slate-700">
                      Detected Topics
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {analytics.allTopics.map((topic) => {
                        const selected = selectedTopics.includes(topic);
                        return (
                          <button
                            key={topic}
                            type="button"
                            onClick={() => toggleTopic(topic)}
                            className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                              selected
                                ? "border-indigo-600 bg-indigo-600 text-white"
                                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300"
                            }`}
                          >
                            {topic}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="custom-topic"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Add Custom Topic
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="custom-topic"
                      type="text"
                      value={customTopic}
                      onChange={(e) => setCustomTopic(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddCustomTopic();
                        }
                      }}
                      placeholder="e.g., Process Scheduling"
                      className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomTopic}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>
                </div>

                {selectedTopics.length > 0 && (
                  <div className="rounded-xl bg-indigo-50/70 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-800">
                      Selected ({selectedTopics.length}/8)
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {selectedTopics.map((topic) => (
                        <button
                          key={topic}
                          type="button"
                          onClick={() => toggleTopic(topic)}
                          className="rounded-md bg-white px-2 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-100"
                        >
                          {topic} ×
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="question-count"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Number of Questions: {questionCount}
                  </label>
                  <input
                    id="question-count"
                    type="range"
                    min={3}
                    max={10}
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={generating}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
                >
                  {generating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating Practice Set...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Generate Practice Set
                    </>
                  )}
                </button>
              </form>
            </div>
          </section>

          <section className="space-y-4 lg:col-span-7">
            {practiceSets.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <Sparkles className="mx-auto h-8 w-8 text-slate-400" />
                <h3 className="mt-3 text-sm font-bold text-slate-900">
                  No practice sets generated yet
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Choose target topics on the left to build a custom self-test
                  with marking guides.
                </p>
              </div>
            ) : (
              practiceSets.map((set) => (
                <article
                  key={set.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                    <div>
                      <div className="flex flex-wrap gap-1.5">
                        {(set.targetTopics || []).map((topic) => (
                          <span
                            key={topic}
                            className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700"
                          >
                            {topic}
                          </span>
                        ))}
                      </div>
                      <p className="mt-1.5 text-xs text-slate-500">
                        {set.questions?.length || 0} practice questions ·{" "}
                        {set.createdAt
                          ? new Date(set.createdAt).toLocaleDateString()
                          : ""}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeletePracticeSet(set.id)}
                      title="Delete practice set"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4 space-y-3">
                    {(set.questions || []).map((q, idx) => {
                      const guideKey = `${set.id}-${idx}`;
                      const isOpen = Boolean(expandedGuides[guideKey]);
                      return (
                        <div
                          key={guideKey}
                          className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-indigo-700">
                              Q{idx + 1} · {q.topic}
                            </span>
                            <DifficultyBadge difficulty={q.difficulty} />
                          </div>
                          <p className="mt-2 text-sm leading-relaxed text-slate-900">
                            {q.question}
                          </p>

                          {q.markingGuide?.length > 0 && (
                            <div className="mt-3">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedGuides((prev) => ({
                                    ...prev,
                                    [guideKey]: !prev[guideKey],
                                  }))
                                }
                                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                              >
                                {isOpen ? (
                                  <>
                                    <ChevronUp className="h-3.5 w-3.5" />
                                    Hide Marking Guide
                                  </>
                                ) : (
                                  <>
                                    <ChevronDown className="h-3.5 w-3.5" />
                                    Show Marking Guide ({q.markingGuide.length}{" "}
                                    points)
                                  </>
                                )}
                              </button>

                              {isOpen && (
                                <ul className="mt-2 space-y-1.5 rounded-lg border border-indigo-100 bg-white p-3 text-xs text-slate-700">
                                  {q.markingGuide.map((point, pIdx) => (
                                    <li
                                      key={pIdx}
                                      className="flex items-start gap-2"
                                    >
                                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                      <span>{point}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </article>
              ))
            )}
          </section>
        </div>
      )}
    </main>
  );
}
