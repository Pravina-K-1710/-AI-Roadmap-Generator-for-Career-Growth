import { Router } from "express";
import { authMiddleware, AuthRequest } from "../middleware/auth";
import { generateProgressSummary } from "../utils/openai";
import { getProgressByUserId, upsertProgress } from "../db";

const router = Router();

router.get("/", authMiddleware, async (req: AuthRequest, res) => {
  const userId = req.userId;
  if (!userId) return res.status(401).json({ message: "Unauthorized" });

  try {
    const progress = await getProgressByUserId(userId);
    if (!progress) {
      return res.json({ completedTasks: 0, xp: 0, streak: 0, level: 1 });
    }
    return res.json(progress);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not fetch progress" });
  }
});

router.post("/update", authMiddleware, async (req: AuthRequest, res) => {
  const userId = req.userId;
  const { completedTasks, xp, streak, level } = req.body;
  if (!userId) return res.status(401).json({ message: "Unauthorized" });

  try {
    const summary = await generateProgressSummary(completedTasks ?? 0, xp ?? 0, streak ?? 0);
    await upsertProgress(userId, completedTasks ?? 0, xp ?? 0, streak ?? 0, level ?? 1);
    return res.json({ message: "Progress updated", summary });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not update progress" });
  }
});

export default router;
