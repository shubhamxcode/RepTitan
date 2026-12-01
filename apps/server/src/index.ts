import "./env.js"; // must stay first: loads .env before other modules read it
import cors from "cors";
import express from "express";
import authRouter from "./routers/auth.js";
import goalsRouter from "./routers/goals.js";
import aiRouter from "./routers/ai.js";
import { isProduction } from "./env.js";

const app = express();

console.log("Server starting...");
console.log("Environment:", process.env.NODE_ENV);

if (isProduction) {
	// Behind Render's proxy — needed for correct req.ip (login rate limiting).
	app.set("trust proxy", 1);
}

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

app.use("/auth", authRouter);
app.use("/goals", goalsRouter);
app.use("/ai", aiRouter);

app.get("/", (_req, res) => {
	res.status(200).send("OK");
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
	console.log(`Server is running on port ${port}`);
});
