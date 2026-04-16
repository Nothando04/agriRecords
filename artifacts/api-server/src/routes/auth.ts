import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { authLimiter } from "../middlewares/rateLimiter";

const router = Router();
const JWT_SECRET = process.env.SESSION_SECRET || "agrirecords-secret-2024";

// ── Validation schemas ────────────────────────────────────────────────────────

const usernameSchema = z
  .string()
  .min(3, "Username must be at least 3 characters")
  .max(30, "Username must be at most 30 characters")
  .regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers and underscores");

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password too long")
  .regex(/[a-zA-Z]/, "Password must contain at least one letter")
  .regex(/[0-9]/, "Password must contain at least one number");

const registerSchema = z.object({
  username: usernameSchema,
  full_name: z
    .string()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name too long")
    .regex(/^[a-zA-Z\s'-]+$/, "Full name contains invalid characters"),
  email: z.string().email("Invalid email address").max(255),
  phone: z.string().max(20).optional(),
  password: passwordSchema,
});

const loginSchema = z.object({
  username: z.string().min(1, "Username is required").max(30),
  password: z.string().min(1, "Password is required").max(128),
});

// ── Register ─────────────────────────────────────────────────────────────────

router.post("/auth/register", authLimiter as any, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.errors[0].message });
    return;
  }

  const { username, full_name, email, phone, password } = parsed.data;
  const normalizedUsername = username.toLowerCase();

  try {
    const [existingUser] = await db
      .select({ farmer_id: usersTable.farmer_id })
      .from(usersTable)
      .where(eq(usersTable.username, normalizedUsername))
      .limit(1);

    if (existingUser) {
      res.status(409).json({ error: "Username already exists" });
      return;
    }

    const [existingEmail] = await db
      .select({ farmer_id: usersTable.farmer_id })
      .from(usersTable)
      .where(eq(usersTable.email, email.toLowerCase()))
      .limit(1);

    if (existingEmail) {
      res.status(409).json({ error: "Email already registered" });
      return;
    }

    // bcrypt cost factor 12 — strong hashing
    const password_hash = await bcrypt.hash(password, 12);

    const [user] = await db
      .insert(usersTable)
      .values({
        username: normalizedUsername,
        full_name,
        email: email.toLowerCase(),
        phone: phone || null,
        password_hash,
        role: "farmer",
        is_active: 1,
      })
      .returning();

    const token = jwt.sign({ farmer_id: user.farmer_id, role: user.role }, JWT_SECRET, {
      expiresIn: "7d",
      issuer: "agrirecords",
      audience: "agrirecords-app",
    });

    const { password_hash: _, ...safeUser } = user;
    res.status(201).json({ token, user: safeUser });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Registration failed" });
  }
});

// ── Login ─────────────────────────────────────────────────────────────────────

router.post("/auth/login", authLimiter as any, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.errors[0].message });
    return;
  }

  const { username, password } = parsed.data;

  try {
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.username, username.toLowerCase()))
      .limit(1);

    // Always run bcrypt comparison even on failure to prevent timing attacks
    const dummyHash = "$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewlPfZi4WRhNJP5S";
    const hashToCompare = user ? user.password_hash : dummyHash;
    const valid = await bcrypt.compare(password, hashToCompare);

    if (!user || !valid) {
      res.status(401).json({ error: "Invalid username or password" });
      return;
    }

    if (!user.is_active) {
      res.status(403).json({ error: "Your account has been deactivated. Contact your admin." });
      return;
    }

    await db
      .update(usersTable)
      .set({ last_login: new Date() })
      .where(eq(usersTable.farmer_id, user.farmer_id));

    const token = jwt.sign({ farmer_id: user.farmer_id, role: user.role }, JWT_SECRET, {
      expiresIn: "7d",
      issuer: "agrirecords",
      audience: "agrirecords-app",
    });

    const { password_hash: _, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Login failed" });
  }
});

export default router;
