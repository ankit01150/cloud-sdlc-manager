import "dotenv/config";
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { readDb, writeDb } from "./store.js";
import { createToken, requireAuth } from "./auth.js";

const app = express();
const PORT = process.env.PORT || 5000;
const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map(origin => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by CORS."));
  }
}));
app.use(express.json());

function seed() {
  const db = readDb();
  db.users ||= [];
  db.projects ||= [];
  db.tasks ||= [];

  let user = db.users.find(
    u => u.email?.trim().toLowerCase() === "admin@cloudsdlc.demo"
  );

  if (!user) {
    user = {
      id: randomUUID(),
      name: "Project Admin",
      email: "admin@cloudsdlc.demo",
      passwordHash: bcrypt.hashSync("CloudSDLC@123", 10),
      role: "Administrator"
    };
    db.users.push(user);
  }

  if (db.projects.length === 0) {
    const p1 = {
      id: randomUUID(),
      name: "Cloud SDLC Platform",
      description: "Build the core project and task management experience.",
      status: "In Progress",
      ownerId: user.id,
      createdAt: new Date().toISOString()
    };
    const p2 = {
      id: randomUUID(),
      name: "Student Portal Revamp",
      description: "Improve the student portal user experience.",
      status: "Planning",
      ownerId: user.id,
      createdAt: new Date().toISOString()
    };

    db.projects.push(p1, p2);
    db.tasks.push(
      { id: randomUUID(), projectId: p1.id, title: "Design dashboard layout", description: "Create the main dashboard cards and navigation.", assignee: "Ankit Singh", priority: "High", status: "In Progress", dueDate: "2026-12-12", createdAt: new Date().toISOString() },
      { id: randomUUID(), projectId: p1.id, title: "Implement project CRUD", description: "Add create, edit and delete project actions.", assignee: "Ankit Kumar", priority: "High", status: "To Do", dueDate: "2026-12-16", createdAt: new Date().toISOString() },
      { id: randomUUID(), projectId: p2.id, title: "Collect user requirements", description: "Document the main portal requirements.", assignee: "Chhavi Singhal", priority: "Medium", status: "Done", dueDate: "2026-12-08", createdAt: new Date().toISOString() },
      { id: randomUUID(), projectId: p2.id, title: "Prepare wireframes", description: "Create initial page wireframes.", assignee: "Devendra Dadich", priority: "Low", status: "Review", dueDate: "2026-12-20", createdAt: new Date().toISOString() }
    );
  }

  writeDb(db);
}
seed();

app.get("/api/health", (_req, res) => res.json({ status: "ok", app: "Cloud SDLC Manager" }));

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ message: "Email and password are required." });
  const user = readDb().users.find(u => u.email?.trim().toLowerCase() === String(email).trim().toLowerCase());
  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    return res.status(401).json({ message: "Incorrect email or password." });
  }
  const token = createToken(user);
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

app.use("/api", requireAuth);

app.get("/api/auth/me", (req, res) => {
  res.json({ user: { id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role } });
});

app.get("/api/projects", (req, res) => {
  const db = readDb();
  res.json(db.projects.filter(p => p.ownerId === req.user.id));
});

app.post("/api/projects", (req, res) => {
  const { name, description = "", status = "Planning" } = req.body || {};
  if (!name?.trim()) return res.status(400).json({ message: "Project name is required." });
  const db = readDb();
  const project = { id: randomUUID(), name: name.trim(), description: description.trim(), status, ownerId: req.user.id, createdAt: new Date().toISOString() };
  db.projects.unshift(project); writeDb(db); res.status(201).json(project);
});

app.put("/api/projects/:id", (req, res) => {
  const db = readDb();
  const p = db.projects.find(x => x.id === req.params.id && x.ownerId === req.user.id);
  if (!p) return res.status(404).json({ message: "Project not found." });
  const { name, description, status } = req.body || {};
  if (name !== undefined && !name.trim()) return res.status(400).json({ message: "Project name cannot be empty." });
  if (name !== undefined) p.name = name.trim();
  if (description !== undefined) p.description = description.trim();
  if (status !== undefined) p.status = status;
  writeDb(db); res.json(p);
});

app.delete("/api/projects/:id", (req, res) => {
  const db = readDb();
  const project = db.projects.find(p => p.id === req.params.id && p.ownerId === req.user.id);
  if (!project) return res.status(404).json({ message: "Project not found." });
  db.projects = db.projects.filter(p => p.id !== project.id);
  db.tasks = db.tasks.filter(t => t.projectId !== project.id);
  writeDb(db); res.json({ message: "Project and its tasks deleted." });
});

app.get("/api/tasks", (req, res) => {
  const db = readDb();
  const projectIds = new Set(db.projects.filter(p => p.ownerId === req.user.id).map(p => p.id));
  res.json(db.tasks.filter(t => projectIds.has(t.projectId)));
});

app.post("/api/tasks", (req, res) => {
  const { projectId, title, description = "", assignee = "", priority = "Medium", status = "To Do", dueDate = "" } = req.body || {};
  const db = readDb();
  const project = db.projects.find(p => p.id === projectId && p.ownerId === req.user.id);
  if (!project) return res.status(400).json({ message: "Choose a valid project." });
  if (!title?.trim()) return res.status(400).json({ message: "Task title is required." });
  const task = { id: randomUUID(), projectId, title: title.trim(), description: description.trim(), assignee: assignee.trim(), priority, status, dueDate, createdAt: new Date().toISOString() };
  db.tasks.unshift(task); writeDb(db); res.status(201).json(task);
});

app.put("/api/tasks/:id", (req, res) => {
  const db = readDb();
  const projectIds = new Set(db.projects.filter(p => p.ownerId === req.user.id).map(p => p.id));
  const task = db.tasks.find(t => t.id === req.params.id && projectIds.has(t.projectId));
  if (!task) return res.status(404).json({ message: "Task not found." });
  const allowed = ["projectId", "title", "description", "assignee", "priority", "status", "dueDate"];
  for (const key of allowed) if (req.body[key] !== undefined) task[key] = typeof req.body[key] === "string" ? req.body[key].trim() : req.body[key];
  if (!task.title) return res.status(400).json({ message: "Task title is required." });
  if (!projectIds.has(task.projectId)) return res.status(400).json({ message: "Choose a valid project." });
  writeDb(db); res.json(task);
});

app.delete("/api/tasks/:id", (req, res) => {
  const db = readDb();
  const projectIds = new Set(db.projects.filter(p => p.ownerId === req.user.id).map(p => p.id));
  const task = db.tasks.find(t => t.id === req.params.id && projectIds.has(t.projectId));
  if (!task) return res.status(404).json({ message: "Task not found." });
  db.tasks = db.tasks.filter(t => t.id !== task.id);
  writeDb(db); res.json({ message: "Task deleted." });
});

app.listen(PORT, () => console.log(`Cloud SDLC API running at http://localhost:${PORT}`));
