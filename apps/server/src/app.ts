import "./env.js"; // must stay first: loads .env before other modules read it
import cors from "cors";
import express, { type Express } from "express";
import authRouter from "./routers/auth.js";
import goalsRouter from "./routers/goals.js";
import aiRouter from "./routers/ai.js";

const app: Express = express();

console.log("Server starting...");
console.log("Environment:", process.env.NODE_ENV);

// Behind a proxy (Vercel) — needed for correct req.ip (login rate limiting).
app.set("trust proxy", 1);

// Allowed browser origins. Extend with CORS_ORIGINS="https://a.com,https://b.com".
const ALLOWED_ORIGINS = [
	"http://localhost:3001",
	"https://rep-titan-web.vercel.app",
	...(process.env.CORS_ORIGINS?.split(",").map((s) => s.trim()).filter(Boolean) ?? []),
];

app.use(
	cors({
		origin: (origin, callback) => {
			// No Origin header (curl, mobile apps) → allow.
			if (!origin || ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
			console.log("CORS blocked origin:", origin);
			callback(null, false); // omit CORS headers; do not turn it into a 500
		},
		methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
		allowedHeaders: ["Content-Type", "Authorization"],
	}),
);

app.use(express.json({ limit: "100kb" }));

// All routes live under /api so the same app runs as a Vercel serverless
// function (same origin as the frontend) and as a standalone server in dev.
app.use("/api/auth", authRouter);
app.use("/api/goals", goalsRouter);
app.use("/api/ai", aiRouter);

app.get(["/", "/api", "/api/health"], (_req, res) => {
	res.status(200).send("OK");
});

export default app;
