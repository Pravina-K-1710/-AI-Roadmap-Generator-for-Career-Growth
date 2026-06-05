import { Router } from "express";
import { authMiddleware, AuthRequest } from "../middleware/auth";
import { getProjectsByUserId } from "../db";

const router = Router();

router.get("/", authMiddleware, async (req: AuthRequest, res) => {
  const userId = req.userId;
  if (!userId) return res.status(401).json({ message: "Unauthorized" });

  try {
    const projects = await getProjectsByUserId(userId);
    return res.json({ projects });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not fetch projects" });
  }
});

export default router;
