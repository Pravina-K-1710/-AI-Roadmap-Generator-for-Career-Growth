"use client";

import { useMemo, useState } from "react";

type Task = {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  status: string;
  xp: number;
};

type Project = {
  id: string;
  title: string;
  description: string;
  recommendedByAi: boolean;
  status: string;
};

type ProgressData = {
  completedTasks: number;
  xp: number;
  streak: number;
  level: number;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

const goals = ["ML Engineer", "Data Scientist", "AI Researcher", "AI Product Manager", "AI Infrastructure Engineer"];
const levels = ["Beginner", "Intermediate", "Advanced"];

export default function HomePage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [roadmap, setRoadmap] = useState<string>("");
  const [summary, setSummary] = useState<string>("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [progress, setProgress] = useState<ProgressData>({ completedTasks: 0, xp: 0, streak: 0, level: 1 });
  const [form, setForm] = useState({ goal: goals[0], skillLevel: levels[0], timePerWeek: 8 });

  const handleInputChange = (field: string, value: string | number) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleGenerate = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${apiUrl}/api/roadmap/public-generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.message || "Could not generate roadmap");
      }

      const data = await response.json();
      setRoadmap(data.roadmap);
      setSummary(data.summary);
      setTasks(data.tasks || []);
      setProjects(data.projects || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleProgressUpdate = (deltaXp: number, deltaTasks: number) => {
    setProgress(prev => ({
      completedTasks: prev.completedTasks + deltaTasks,
      xp: prev.xp + deltaXp,
      streak: Math.max(0, prev.streak + 1),
      level: Math.min(20, prev.level + Math.floor((prev.xp + deltaXp) / 100))
    }));
  };

  const progressPercent = useMemo(() => Math.min(100, progress.xp % 100), [progress.xp]);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-7xl px-6 py-8 sm:px-8 lg:px-10">
        <header className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-3 rounded-full border border-slate-200 bg-white/90 px-4 py-2 shadow-sm shadow-slate-200/50">
              <span className="h-2.5 w-2.5 rounded-full bg-brand-500" />
              <span className="text-sm font-semibold uppercase tracking-[0.35em] text-brand-600">AI roadmap</span>
            </div>
          </div>
          <nav className="flex flex-wrap items-center gap-6 text-sm text-slate-600">
            <a href="#features" className="transition hover:text-slate-950">Features</a>
            <a href="#how-it-works" className="transition hover:text-slate-950">How it works</a>
            <a href="#faq" className="transition hover:text-slate-950">FAQ</a>
          </nav>
        </header>

        <section className="mt-16 grid gap-12 lg:grid-cols-[0.95fr_0.85fr] lg:items-center">
          <div className="space-y-8">
            <div className="max-w-xl space-y-6">
              <p className="text-sm uppercase tracking-[0.35em] text-brand-600">AI that runs your learning plan</p>
              <h1 className="text-5xl font-semibold tracking-tight text-slate-950 sm:text-6xl">You’re a learner. Not a planner.</h1>
              <p className="text-lg leading-8 text-slate-600">Generate a polished AI career roadmap instantly, with weekly milestones, recommended projects, and progress insights — no sign-in required.</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-3xl bg-white p-6 shadow-lg shadow-slate-200/70">
                <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Confirmed goals</p>
                <p className="mt-4 text-3xl font-semibold text-slate-950">42</p>
              </div>
              <div className="rounded-3xl bg-white p-6 shadow-lg shadow-slate-200/70">
                <p className="text-sm uppercase tracking-[0.25em] text-slate-500">Projects planned</p>
                <p className="mt-4 text-3xl font-semibold text-slate-950">8</p>
              </div>
              <div className="rounded-3xl bg-white p-6 shadow-lg shadow-slate-200/70">
                <p className="text-sm uppercase tracking-[0.25em] text-slate-500">AI-driven</p>
                <p className="mt-4 text-3xl font-semibold text-slate-950">100%</p>
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-2xl shadow-slate-200/70">
            <div className="space-y-6">
              <div className="rounded-3xl bg-slate-950 p-6 text-slate-50">
                <p className="text-sm uppercase tracking-[0.35em] text-brand-400">Instant roadmap</p>
                <h2 className="mt-4 text-2xl font-semibold">Create your plan in seconds</h2>
                <p className="mt-3 text-slate-300">Choose your goal, skill level, and weekly capacity. Then let AI build the next 4 weeks of learning for you.</p>
              </div>

              <div className="grid gap-5">
                <label className="space-y-2 text-sm text-slate-700">
                  <span className="font-medium">Career goal</span>
                  <select value={form.goal} onChange={e => handleInputChange("goal", e.target.value)} className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-brand-400">
                    {goals.map(goal => <option key={goal}>{goal}</option>)}
                  </select>
                </label>
                <label className="space-y-2 text-sm text-slate-700">
                  <span className="font-medium">Skill level</span>
                  <select value={form.skillLevel} onChange={e => handleInputChange("skillLevel", e.target.value)} className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-brand-400">
                    {levels.map(level => <option key={level}>{level}</option>)}
                  </select>
                </label>
                <label className="space-y-2 text-sm text-slate-700">
                  <span className="font-medium">Hours per week</span>
                  <input type="number" value={form.timePerWeek} onChange={e => handleInputChange("timePerWeek", Number(e.target.value))} min={1} max={40} className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-brand-400" />
                </label>

                {error && <p className="text-sm text-rose-500">{error}</p>}

                <button onClick={handleGenerate} disabled={loading} className="inline-flex w-full items-center justify-center rounded-3xl bg-brand-600 px-6 py-4 text-sm font-semibold text-white shadow-lg shadow-brand-500/20 transition hover:bg-brand-500 disabled:cursor-not-allowed disabled:opacity-60">
                  {loading ? "Generating roadmap..." : "Get started"}
                </button>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="mt-20 space-y-10">
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/70">
              <h3 className="text-xl font-semibold text-slate-950">AI answers your questions</h3>
              <p className="mt-4 text-slate-600">Ask for claim status, weekly progress, or project guidance and get instant AI-backed insights.</p>
            </div>
            <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/70">
              <h3 className="text-xl font-semibold text-slate-950">Keeps you in the loop</h3>
              <p className="mt-4 text-slate-600">A clear weekly plan, progress tracking, and recommended projects keep your learning on track.</p>
            </div>
            <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/70">
              <h3 className="text-xl font-semibold text-slate-950">Handles your paperwork</h3>
              <p className="mt-4 text-slate-600">Auto-generated roadmap content, task lists, and project ideas reduce planning overhead so you can learn faster.</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <article className="rounded-[2rem] border border-slate-200 bg-slate-950 p-8 text-slate-50 shadow-2xl shadow-slate-200/10">
              <p className="text-sm uppercase tracking-[0.35em] text-brand-400">Autonomous workflow</p>
              <h2 className="mt-4 text-3xl font-semibold">The more you use it, the smarter it gets</h2>
              <p className="mt-4 leading-7 text-slate-300">As you generate and update roadmaps, the system learns your preferred pace and goal focus, helping future plans become more efficient.</p>
            </article>
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/70">
                <p className="text-sm uppercase tracking-[0.35em] text-slate-500">Autonomous planning</p>
                <p className="mt-4 text-3xl font-semibold text-slate-950">98%</p>
                <p className="mt-2 text-slate-600">of planning is handled automatically with one click.</p>
              </div>
              <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/70">
                <p className="text-sm uppercase tracking-[0.35em] text-slate-500">Smarter every week</p>
                <p className="mt-4 text-3xl font-semibold text-slate-950">Fewer inputs</p>
                <p className="mt-2 text-slate-600">The more you generate, the more your roadmap improves.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="mt-20 space-y-8">
          <div className="space-y-4">
            <p className="text-sm uppercase tracking-[0.35em] text-brand-600">How it works</p>
            <h2 className="text-4xl font-semibold text-slate-950">Built to simplify your AI career path</h2>
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/70">
              <h3 className="text-xl font-semibold text-slate-950">Generates weekly plans</h3>
              <p className="mt-4 text-slate-600">A personalized 4-week roadmap is created from your goal, skill level, and weekly availability.</p>
            </div>
            <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/70">
              <h3 className="text-xl font-semibold text-slate-950">Builds motivated tasks</h3>
              <p className="mt-4 text-slate-600">You get practical weekly tasks and a progress tracker to keep your learning momentum strong.</p>
            </div>
            <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/70">
              <h3 className="text-xl font-semibold text-slate-950">Recommends projects</h3>
              <p className="mt-4 text-slate-600">Receive AI-backed project ideas that fit your career goal and help you build a strong portfolio.</p>
            </div>
          </div>
        </section>

        <section id="faq" className="mt-20 space-y-8">
          <div className="space-y-4">
            <p className="text-sm uppercase tracking-[0.35em] text-brand-600">FAQ</p>
            <h2 className="text-4xl font-semibold text-slate-950">Common questions answered</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              "What can AI Roadmap help me with?",
              "How do I get started?",
              "Do I need to change existing systems?",
              "What does my team still handle?",
              "How long does onboarding take?",
              "Is it secure?"
            ].map(question => (
              <button key={question} className="w-full rounded-3xl border border-slate-200 bg-white p-6 text-left text-slate-950 shadow-sm transition hover:border-brand-400">
                <span className="text-base font-semibold">{question}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="mt-20 rounded-[2rem] bg-gradient-to-r from-brand-500 to-cyan-500 px-8 py-12 text-white shadow-2xl shadow-brand-500/20">
          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div>
              <p className="text-sm uppercase tracking-[0.35em] text-brand-100">Ready to start</p>
              <h2 className="mt-4 text-4xl font-semibold">A breath of fresh air for your career growth</h2>
              <p className="mt-4 max-w-xl text-base leading-7 text-white/85">Create your roadmap, track progress, and get projects instantly with a simple setup.</p>
            </div>
            <button onClick={handleGenerate} className="inline-flex items-center justify-center rounded-3xl bg-white px-8 py-4 text-sm font-semibold text-slate-950 shadow-lg shadow-slate-950/10 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-70">
              {loading ? "Generating roadmap..." : "Get started"}
            </button>
          </div>
        </section>

        <section className="mt-20 space-y-8">
          <div className="space-y-4">
            <p className="text-sm uppercase tracking-[0.35em] text-brand-600">Your roadmap</p>
            <h2 className="text-4xl font-semibold text-slate-950">Live output from your plan</h2>
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/70">
              <h3 className="text-xl font-semibold text-slate-950">Roadmap</h3>
              <p className="mt-4 whitespace-pre-line text-slate-600">{roadmap || "Generate a roadmap to see a complete plan here."}</p>
            </div>
            <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/70">
              <h3 className="text-xl font-semibold text-slate-950">Weekly summary</h3>
              <p className="mt-4 whitespace-pre-line text-slate-600">{summary || "A summary will appear here after generation."}</p>
            </div>
            <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/70">
              <h3 className="text-xl font-semibold text-slate-950">Progress</h3>
              <div className="mt-6 space-y-4">
                <div className="rounded-3xl bg-slate-950 p-4 text-slate-50">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm uppercase tracking-[0.35em] text-slate-400">Level</p>
                      <p className="mt-2 text-3xl font-semibold">{progress.level}</p>
                    </div>
                    <div>
                      <p className="text-sm uppercase tracking-[0.35em] text-slate-400">XP</p>
                      <p className="mt-2 text-3xl font-semibold">{progress.xp}</p>
                    </div>
                  </div>
                  <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-800">
                    <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-cyan-400" style={{ width: `${progressPercent}%` }} />
                  </div>
                  <p className="mt-3 text-sm text-slate-300">{progressPercent}% to next level • {progress.streak}-day streak</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-3xl bg-slate-100 p-4 text-slate-900">
                    <p className="text-sm uppercase tracking-[0.35em] text-slate-500">Tasks done</p>
                    <p className="mt-2 text-2xl font-semibold">{progress.completedTasks}</p>
                  </div>
                  <div className="rounded-3xl bg-slate-100 p-4 text-slate-900">
                    <p className="text-sm uppercase tracking-[0.35em] text-slate-500">Streak</p>
                    <p className="mt-2 text-2xl font-semibold">{progress.streak} days</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
