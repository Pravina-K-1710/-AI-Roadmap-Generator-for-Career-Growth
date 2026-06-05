import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { authMiddleware, AuthRequest } from "../middleware/auth";
import { createUser, getUserByEmail, getUserById, updateUserProfile, User } from "../db";

const router = Router();
const jwtSecret = process.env.JWT_SECRET || "super-secret-key";
const saltRounds = 10;

// Test endpoint
router.get("/test", (req, res) => {
  res.json({ message: "Auth API is working", timestamp: new Date().toISOString() });
});

function formatUser(user: User) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    goal: user.goal,
    skillLevel: user.skillLevel,
    timePerWeek: user.timePerWeek
  };
}

router.post("/register", async (req, res) => {
  const { name, email, password, goal, skillLevel, timePerWeek } = req.body;
  if (!name || !email || !password || !goal || !skillLevel || !timePerWeek) {
    return res.status(400).json({ message: "All fields are required" });
  }

  try {
    console.log(`[REGISTER] Attempting registration for ${email}`);
    const existing = await getUserByEmail(email);
    if (existing) {
      console.log(`[REGISTER] Email ${email} already exists`);
      return res.status(409).json({ message: "Email already registered" });
    }

    console.log(`[REGISTER] Creating new user ${email}`);
    const passwordHash = await bcrypt.hash(password, saltRounds);
    const user = await createUser({ name, email, password_hash: passwordHash, goal, skillLevel, timePerWeek });
    console.log(`[REGISTER] User created successfully: ${user.id}`);
    
    const token = jwt.sign({ userId: user.id }, jwtSecret, { expiresIn: "30d" });
    return res.json({ token, user: formatUser(user) });
  } catch (error) {
    console.error("[REGISTER] ERROR:", error);
    return res.status(500).json({ message: "Registration failed: " + (error instanceof Error ? error.message : String(error)) });
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  try {
    const user = await getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign({ userId: user.id }, jwtSecret, { expiresIn: "30d" });
    return res.json({ token, user: formatUser(user) });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Login failed" });
  }
});

router.get("/profile", authMiddleware, async (req: AuthRequest, res) => {
  const userId = req.userId;
  if (!userId) return res.status(401).json({ message: "Missing user ID" });

  try {
    const user = await getUserById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.json({ user: formatUser(user) });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Unable to fetch profile" });
  }
});

router.put("/profile", authMiddleware, async (req: AuthRequest, res) => {
  const userId = req.userId;
  const { name, goal, skillLevel, timePerWeek } = req.body;
  if (!userId) return res.status(401).json({ message: "Missing user ID" });

  try {
    await updateUserProfile(userId, { name, goal, skillLevel, timePerWeek });
    return res.json({ message: "Profile updated" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not update profile" });
  }
});

export default router;
