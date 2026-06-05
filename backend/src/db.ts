import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

const dataFile = path.join(process.cwd(), "data.json");
const connectionString = process.env.DATABASE_URL;
let pool: Pool | null = connectionString ? new Pool({ connectionString }) : null;

interface UserRecord {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  goal: string;
  skill_level: string;
  time_per_week: number;
  created_at: string;
  updated_at: string;
}

export type User = {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  goal: string;
  skillLevel: string;
  timePerWeek: number;
  createdAt: string;
  updatedAt: string;
};

export type Roadmap = {
  id: string;
  userId: string;
  roadmapText: string;
  weeklySummary: string;
  updatedAt: string;
};

export type WeeklyTask = {
  id: string;
  userId: string;
  title: string;
  description: string;
  dueDate: string;
  status: string;
  xp: number;
};

export type ProjectRow = {
  id: string;
  userId: string;
  title: string;
  description: string;
  recommendedByAi: boolean;
  status: string;
};

export type ProgressRow = {
  id: string;
  userId: string;
  completedTasks: number;
  xp: number;
  streak: number;
  level: number;
  lastUpdated: string;
};

interface Store {
  users: User[];
  roadmaps: Roadmap[];
  weeklyTasks: WeeklyTask[];
  projects: ProjectRow[];
  progress: ProgressRow[];
}

const defaultStore: Store = {
  users: [],
  roadmaps: [],
  weeklyTasks: [],
  projects: [],
  progress: []
};

async function ensureStoreFile() {
  try {
    await fs.access(dataFile);
  } catch {
    await fs.writeFile(dataFile, JSON.stringify(defaultStore, null, 2), "utf8");
  }
}

async function readStore(): Promise<Store> {
  await ensureStoreFile();
  const text = await fs.readFile(dataFile, "utf8");
  return JSON.parse(text) as Store;
}

async function writeStore(store: Store): Promise<void> {
  await fs.writeFile(dataFile, JSON.stringify(store, null, 2), "utf8");
}

function mapUserFromPg(row: UserRecord): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    password_hash: row.password_hash,
    goal: row.goal,
    skillLevel: row.skill_level,
    timePerWeek: row.time_per_week,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

async function moveToJsonStore(): Promise<void> {
  pool = null;
  await ensureStoreFile();
}

async function tryPgQuery<T>(query: string, params: unknown[] = []): Promise<T[] | null> {
  if (!pool) return null;

  try {
    const result = await pool.query(query, params);
    return result.rows as T[];
  } catch (error) {
    console.warn("Postgres unavailable, switching to local JSON store", error);
    await moveToJsonStore();
    return null;
  }
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const rows = await tryPgQuery<UserRecord>(
    "SELECT * FROM users WHERE email = $1",
    [email]
  );

  if (rows?.[0]) {
    return mapUserFromPg(rows[0]);
  }

  const store = await readStore();
  return store.users.find(user => user.email.toLowerCase() === email.toLowerCase()) || null;
}

export async function getUserById(id: string): Promise<User | null> {
  const rows = await tryPgQuery<UserRecord>(
    "SELECT * FROM users WHERE id = $1",
    [id]
  );

  if (rows?.[0]) {
    return mapUserFromPg(rows[0]);
  }

  const store = await readStore();
  return store.users.find(user => user.id === id) || null;
}

export async function createUser(data: { name: string; email: string; password_hash: string; goal: string; skillLevel: string; timePerWeek: number; }): Promise<User> {
  const id = randomUUID();
  const now = new Date().toISOString();

  if (pool) {
    const rows = await tryPgQuery<UserRecord>(
      "INSERT INTO users (id, name, email, password_hash, goal, skill_level, time_per_week, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *",
      [id, data.name, data.email, data.password_hash, data.goal, data.skillLevel, data.timePerWeek, now, now]
    );

    if (rows?.[0]) {
      return mapUserFromPg(rows[0]);
    }
  }

  const store = await readStore();
  const user: User = {
    id,
    name: data.name,
    email: data.email,
    password_hash: data.password_hash,
    goal: data.goal,
    skillLevel: data.skillLevel,
    timePerWeek: data.timePerWeek,
    createdAt: now,
    updatedAt: now
  };

  store.users.push(user);
  await writeStore(store);
  return user;
}

export async function updateUserProfile(id: string, updates: { name: string; goal: string; skillLevel: string; timePerWeek: number; }): Promise<void> {
  if (pool) {
    const rows = await tryPgQuery<UserRecord>(
      "UPDATE users SET name = $1, goal = $2, skill_level = $3, time_per_week = $4, updated_at = NOW() WHERE id = $5 RETURNING *",
      [updates.name, updates.goal, updates.skillLevel, updates.timePerWeek, id]
    );
    if (rows) return;
  }

  const store = await readStore();
  const user = store.users.find(item => item.id === id);
  if (!user) return;
  user.name = updates.name;
  user.goal = updates.goal;
  user.skillLevel = updates.skillLevel;
  user.timePerWeek = updates.timePerWeek;
  user.updatedAt = new Date().toISOString();
  await writeStore(store);
}

export async function getProgressByUserId(userId: string): Promise<ProgressRow | null> {
  const rows = await tryPgQuery<any>("SELECT * FROM progress WHERE user_id = $1", [userId]);
  if (rows?.[0]) {
    return rows[0] as ProgressRow;
  }
  const store = await readStore();
  return store.progress.find(row => row.userId === userId) || null;
}

export async function upsertProgress(userId: string, completedTasks: number, xp: number, streak: number, level: number): Promise<void> {
  if (pool) {
    const rows = await tryPgQuery<any>(
      `INSERT INTO progress (user_id, completed_tasks, xp, streak, level, last_updated)
       VALUES ($1,$2,$3,$4,$5,NOW())
       ON CONFLICT (user_id) DO UPDATE SET completed_tasks = $2, xp = $3, streak = $4, level = $5, last_updated = NOW()` ,
      [userId, completedTasks, xp, streak, level]
    );
    if (rows) return;
  }

  const store = await readStore();
  const existing = store.progress.find(item => item.userId === userId);
  if (existing) {
    existing.completedTasks = completedTasks;
    existing.xp = xp;
    existing.streak = streak;
    existing.level = level;
    existing.lastUpdated = new Date().toISOString();
  } else {
    store.progress.push({
      id: randomUUID(),
      userId,
      completedTasks,
      xp,
      streak,
      level,
      lastUpdated: new Date().toISOString()
    });
  }
  await writeStore(store);
}

export async function saveRoadmap(userId: string, roadmapText: string, weeklySummary: string): Promise<void> {
  if (pool) {
    const rows = await tryPgQuery<any>(
      `INSERT INTO roadmaps (user_id, roadmap_text, weekly_summary, updated_at)
       VALUES ($1,$2,$3,NOW())
       ON CONFLICT (user_id) DO UPDATE SET roadmap_text = $2, weekly_summary = $3, updated_at = NOW()` ,
      [userId, roadmapText, weeklySummary]
    );
    if (rows) return;
  }

  const store = await readStore();
  const existing = store.roadmaps.find(item => item.userId === userId);
  if (existing) {
    existing.roadmapText = roadmapText;
    existing.weeklySummary = weeklySummary;
    existing.updatedAt = new Date().toISOString();
  } else {
    store.roadmaps.push({
      id: randomUUID(),
      userId,
      roadmapText,
      weeklySummary,
      updatedAt: new Date().toISOString()
    });
  }
  await writeStore(store);
}

export async function getRoadmapByUserId(userId: string): Promise<Roadmap | null> {
  const rows = await tryPgQuery<any>("SELECT * FROM roadmaps WHERE user_id = $1", [userId]);
  if (rows?.[0]) {
    return rows[0] as Roadmap;
  }
  const store = await readStore();
  return store.roadmaps.find(item => item.userId === userId) || null;
}

export async function deleteWeeklyTasksForUser(userId: string): Promise<void> {
  if (pool) {
    const rows = await tryPgQuery<any>("DELETE FROM weekly_tasks WHERE user_id = $1", [userId]);
    if (rows) return;
  }
  const store = await readStore();
  store.weeklyTasks = store.weeklyTasks.filter(task => task.userId !== userId);
  await writeStore(store);
}

export async function addWeeklyTask(task: WeeklyTask): Promise<void> {
  if (pool) {
    const rows = await tryPgQuery<any>(
      "INSERT INTO weekly_tasks (id, user_id, title, description, due_date, status, xp) VALUES ($1,$2,$3,$4,$5,$6,$7)",
      [task.id, task.userId, task.title, task.description, task.dueDate, task.status, task.xp]
    );
    if (rows) return;
  }
  const store = await readStore();
  store.weeklyTasks.push(task);
  await writeStore(store);
}

export async function getWeeklyTasksByUserId(userId: string): Promise<WeeklyTask[]> {
  const rows = await tryPgQuery<any>("SELECT id, title, description, due_date AS \"dueDate\", status, xp FROM weekly_tasks WHERE user_id = $1 ORDER BY due_date", [userId]);
  if (rows) {
    return rows.map((row: any) => ({ ...row, userId }));
  }
  const store = await readStore();
  return store.weeklyTasks.filter(task => task.userId === userId);
}

export async function deleteProjectsForUser(userId: string): Promise<void> {
  if (pool) {
    const rows = await tryPgQuery<any>("DELETE FROM projects WHERE user_id = $1", [userId]);
    if (rows) return;
  }
  const store = await readStore();
  store.projects = store.projects.filter(project => project.userId !== userId);
  await writeStore(store);
}

export async function addProject(project: ProjectRow): Promise<void> {
  if (pool) {
    const rows = await tryPgQuery<any>(
      "INSERT INTO projects (id, user_id, title, description, recommended_by_ai, status) VALUES ($1,$2,$3,$4,$5,$6)",
      [project.id, project.userId, project.title, project.description, project.recommendedByAi, project.status]
    );
    if (rows) return;
  }
  const store = await readStore();
  store.projects.push(project);
  await writeStore(store);
}

export async function getProjectsByUserId(userId: string): Promise<ProjectRow[]> {
  const rows = await tryPgQuery<any>("SELECT id, title, description, recommended_by_ai AS \"recommendedByAi\", status FROM projects WHERE user_id = $1 ORDER BY title", [userId]);
  if (rows) {
    return rows.map((row: any) => ({ ...row, userId }));
  }
  const store = await readStore();
  return store.projects.filter(project => project.userId === userId);
}
