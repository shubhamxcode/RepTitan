import { Router, type Router as ExpressRouter } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import prisma from "../db/index.js";
import { requireAuth, signToken } from "../middleware/auth.js";

const router: ExpressRouter = Router();

const registerSchema = z.object({
	name: z.string().trim().min(1).max(100),
	email: z.string().trim().toLowerCase().email().max(255),
	password: z.string().min(8).max(128),
});
const loginSchema = z.object({
	email: z.string().trim().toLowerCase().email(),
	password: z.string().min(1).max(128),
});

const publicUser = (u: { id: number; email: string; name: string; provider: string }) => ({
	id: u.id,
	email: u.email,
	name: u.name,
	provider: u.provider,
});

// Basic in-memory brute-force guard: 10 failed logins / 15 min per ip+email.
const failures = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 10;
const keyOf = (ip: string | undefined, email: string) => `${ip}|${email}`;
const isBlocked = (key: string) => {
	const f = failures.get(key);
	if (!f) return false;
	if (f.resetAt < Date.now()) {
		failures.delete(key);
		return false;
	}
	return f.count >= MAX_FAILURES;
};
const recordFailure = (key: string) => {
	const f = failures.get(key);
	if (!f || f.resetAt < Date.now()) {
		failures.set(key, { count: 1, resetAt: Date.now() + WINDOW_MS });
	} else {
		f.count += 1;
	}
};

router.post("/register", async (req, res) => {
	const parsed = registerSchema.safeParse(req.body);
	if (!parsed.success) {
		return res
			.status(400)
			.json({ error: "Name, a valid email and a password of 8+ characters are required" });
	}
	const { name, email, password } = parsed.data;
	try {
		const existing = await prisma.user.findUnique({ where: { email } });
		if (existing) {
			return res.status(409).json({ error: "An account with this email already exists" });
		}
		const user = await prisma.user.create({
			data: { name, email, password: await bcrypt.hash(password, 12), provider: "local" },
		});
		res.status(201).json({ token: signToken(user.id), user: publicUser(user) });
	} catch (error) {
		console.error("Register error:", error);
		res.status(500).json({ error: "Failed to register" });
	}
});

router.post("/login", async (req, res) => {
	const parsed = loginSchema.safeParse(req.body);
	if (!parsed.success) {
		return res.status(400).json({ error: "Email and password are required" });
	}
	const { email, password } = parsed.data;
	const key = keyOf(req.ip, email);
	if (isBlocked(key)) {
		return res.status(429).json({ error: "Too many attempts. Try again later." });
	}
	try {
		const user = await prisma.user.findUnique({ where: { email } });
		// Same response for unknown email / no password / wrong password.
		const ok = user?.password ? await bcrypt.compare(password, user.password) : false;
		if (!user || !ok) {
			recordFailure(key);
			return res.status(401).json({ error: "Invalid email or password" });
		}
		failures.delete(key);
		res.json({ token: signToken(user.id), user: publicUser(user) });
	} catch (error) {
		console.error("Login error:", error);
		res.status(500).json({ error: "Failed to log in" });
	}
});

// Tokens are stateless; logout is handled by the client discarding the token.
router.post("/logout", (_req, res) => {
	res.json({ message: "Logged out successfully" });
});

router.get("/user", requireAuth, async (req, res) => {
	try {
		const user = await prisma.user.findUnique({ where: { id: req.userId! } });
		if (!user) return res.status(401).json({ error: "Not authenticated" });
		res.json(publicUser(user));
	} catch (error) {
		console.error("Fetch user error:", error);
		res.status(500).json({ error: "Failed to fetch user" });
	}
});

export default router;
