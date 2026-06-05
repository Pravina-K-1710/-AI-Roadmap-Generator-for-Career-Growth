import { Router } from "express";
import { randomUUID } from "crypto";
import { authMiddleware, AuthRequest } from "../middleware/auth";
import { generatePersonalizedRoadmap, generateProgressSummary } from "../utils/openai";
import {
  getUserById,
  saveRoadmap,
  deleteWeeklyTasksForUser,
  addWeeklyTask,
  deleteProjectsForUser,
  addProject,
  getWeeklyTasksByUserId,
  getProjectsByUserId,
  getProgressByUserId,
  getRoadmapByUserId
} from "../db";

const router = Router();

const buildDefaultTasks = (goal: string, skillLevel: string, timePerWeek: number) => {
  const base = [
    {
      title: "Learn AI fundamentals",
      description: `Review core topics for ${goal} such as Python, probability, model evaluation, and prompt engineering.`,
      xp: 25
    },
    {
      title: "Complete a guided mini-project",
      description: `Build a small project that matches your current level and helps you apply concepts in a real setting.`,
      xp: 35
    },
    {
      title: "Practice with datasets",
      description: `Explore a relevant dataset, prepare data, and practice feature engineering and model validation.`,
      xp: 25
    }
  ];

  if (skillLevel.toLowerCase().includes("beginner")) {
    base.unshift({
      title: "Start prompt engineering basics",
      description: "Learn prompt structure, experiments, and using AI models for the first time.",
      xp: 20
    });
  }

  return base.map((task, index) => ({
    ...task,
    dueDate: new Date(Date.now() + index * 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    status: "pending"
  }));
};

const buildProjectRecommendations = (goal: string, skillLevel: string) => [
  {
    title: `${goal} portfolio capsule`,
    description: `Create a project that demonstrates your journey from ${skillLevel} competency to practical AI delivery.`,
    status: "planned",
    recommendedByAi: true
  },
  {
    title: "Prompt engineering challenge",
    description: "Design a guided prompt library, evaluate outputs, and optimize for context and detail.",
    status: "planned",
    recommendedByAi: true
  },
  {
    title: "Adaptive learning dashboard",
    description: "Build a mini dashboard that tracks progress, XP, and learning streaks like an RPG system.",
    status: "planned",
    recommendedByAi: true
  }
];

router.post("/public-generate", async (req, res) => {
  const { goal, skillLevel, timePerWeek } = req.body;

  if (!goal || !skillLevel || !timePerWeek) {
    return res.status(400).json({ message: "Goal, skillLevel, and timePerWeek are required." });
  }

  try {
    const progressSummary = await generateProgressSummary(0, 0, 0);
    const roadmapText = await generatePersonalizedRoadmap(goal, skillLevel, timePerWeek, progressSummary);
    const taskList = buildDefaultTasks(goal, skillLevel, timePerWeek);
    const projectList = buildProjectRecommendations(goal, skillLevel);

    return res.json({ roadmap: roadmapText, summary: progressSummary, tasks: taskList, projects: projectList });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not generate public roadmap" });
  }
});

router.post("/generate", authMiddleware, async (req: AuthRequest, res) => {
  const userId = req.userId;
  if (!userId) return res.status(401).json({ message: "Unauthorized" });

  try {
    const user = await getUserById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const progress = (await getProgressByUserId(userId)) || { completedTasks: 0, xp: 0, streak: 0, level: 1, id: "", lastUpdated: "" };
    const progressSummary = await generateProgressSummary(progress.completedTasks, progress.xp, progress.streak);

    const roadmapText = await generatePersonalizedRoadmap(user.goal, user.skillLevel, user.timePerWeek, progressSummary);
    const taskList = buildDefaultTasks(user.goal, user.skillLevel, user.timePerWeek);
    const projectList = buildProjectRecommendations(user.goal, user.skillLevel);

    await saveRoadmap(userId, roadmapText, progressSummary);
    await deleteWeeklyTasksForUser(userId);

    for (const task of taskList) {
      await addWeeklyTask({
        id: randomUUID(),
        userId,
        title: task.title,
        description: task.description,
        dueDate: task.dueDate,
        status: task.status,
        xp: task.xp
      });
    }

    await deleteProjectsForUser(userId);
    for (const project of projectList) {
      await addProject({
        id: randomUUID(),
        userId,
        title: project.title,
        description: project.description,
        recommendedByAi: project.recommendedByAi,
        status: project.status
      });
    }

    return res.json({ roadmap: roadmapText, summary: progressSummary, tasks: taskList, projects: projectList });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not generate roadmap" });
  }
});

router.get("/current", authMiddleware, async (req: AuthRequest, res) => {
  const userId = req.userId;
  if (!userId) return res.status(401).json({ message: "Unauthorized" });

  try {
    const roadmap = await getRoadmapByUserId(userId);
    const tasks = await getWeeklyTasksByUserId(userId);
    const projects = await getProjectsByUserId(userId);
    const progress = (await getProgressByUserId(userId)) || { completedTasks: 0, xp: 0, streak: 0, level: 1, id: "", lastUpdated: "" };

    return res.json({
      roadmap: roadmap || null,
      tasks,
      projects,
      progress
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not fetch roadmap data" });
  }
});

export default router;
