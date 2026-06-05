import OpenAI from "openai";

const openAiKey = process.env.OPENAI_API_KEY;
const client = openAiKey ? new OpenAI({ apiKey: openAiKey }) : null;

const model = "gpt-4o-mini";

const fallbackRoadmap = (goal: string, skillLevel: string, timePerWeek: number) => {
  return `Goal: ${goal}\nSkill level: ${skillLevel}\nWeekly availability: ${timePerWeek} hours\n\n` +
    "Week 1: Build foundational AI knowledge with Python, statistics, and prompt engineering.\n" +
    "Week 2: Add hands-on project work, datasets, and model fine-tuning practice.\n" +
    "Week 3: Focus on applied systems, AI ethics, and portfolio projects.\n" +
    "Week 4: Review progress, polish projects, and prepare for interviews.\n";
};

export async function generatePersonalizedRoadmap(goal: string, skillLevel: string, timePerWeek: number, progressSummary = "") {
  if (!client) {
    return fallbackRoadmap(goal, skillLevel, timePerWeek);
  }

  const prompt = `You are an AI career coach for people growing in AI. Create a personalized 4-week roadmap for a user whose goal is ${goal}, current skill level is ${skillLevel}, and available time is ${timePerWeek} hours per week. ` +
    `If progress data is available, adapt the roadmap: ${progressSummary}. Provide a friendly, structured plan with weekly tasks, project recommendations, and growth goals.`;

  try {
    const completion = await client.chat.completions.create({
      model,
      messages: [
        { role: "system", content: "You generate learning roadmaps and practical tasks for AI career growth." },
        { role: "user", content: prompt }
      ],
      max_tokens: 700
    });

    const text = completion.choices?.[0]?.message?.content;
    return typeof text === "string" ? text : fallbackRoadmap(goal, skillLevel, timePerWeek);
  } catch (error) {
    console.error("OpenAI roadmap generation failed", error);
    return fallbackRoadmap(goal, skillLevel, timePerWeek);
  }
}

export async function generateProgressSummary(completedTasks: number, xp: number, streak: number) {
  if (!client) {
    return `Completed ${completedTasks} tasks, earned ${xp} XP, streak ${streak} days.`;
  }

  const prompt = `Summarize the user's current progress in a short note. Completed tasks: ${completedTasks}, XP: ${xp}, streak: ${streak}. ` +
    "Use a motivational tone and suggest how the roadmap can adapt next week.";

  try {
    const completion = await client.chat.completions.create({
      model,
      messages: [
        { role: "system", content: "You write progress summaries and adaptive coaching advice." },
        { role: "user", content: prompt }
      ],
      max_tokens: 250
    });

    const text = completion.choices?.[0]?.message?.content;
    return typeof text === "string" ? text : `Completed ${completedTasks} tasks, earned ${xp} XP, streak ${streak} days.`;
  } catch (error) {
    console.error("OpenAI progress summary failed", error);
    return `Completed ${completedTasks} tasks, earned ${xp} XP, streak ${streak} days.`;
  }
}
